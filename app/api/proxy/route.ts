import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  CMS_CACHE_ENDPOINTS,
  API_SECTIONS,
  LOGOUT_ENDPOINTS,
  PROXY_DOWNLOAD_ENDPOINTS,
  PROXY_UPLOAD_ENDPOINTS,
  PROXY_UPLOAD_MAX_BYTES,
  REFRESH_ENDPOINTS,
  TOKEN_ISSUING_ENDPOINTS,
} from "@/constants/apiConstants";
import { revalidateTag } from "next/cache";
import { I18N_CACHE_TAG, LANG_COOKIE, LANG_HEADER, isLangCode } from "@/i18n/config";
import type { ApiResponse, Portal } from "@/types/api";
import { COOKIE_NAMES, REFRESH_COOKIE_MAX_AGE_SECONDS, sessionCookieOptions } from "@/utils/cookieConstants";

/**
 * Same-origin gateway to the Scentub API.
 *  - Only forwards to /storefront/* and /cms/* on SCENTORA_API_URL (never to arbitrary URLs).
 *  - Attaches the portal's access token from an httpOnly cookie.
 *  - On 401, refreshes once (shared between concurrent requests) and retries.
 *  - Login/register responses: tokens go into cookies and are stripped from the JSON.
 *  - Logout: cookies are cleared.
 *  - File uploads: POST multipart/form-data to /api/proxy?path=<one of PROXY_UPLOAD_ENDPOINTS>; the body is passed
 *    through byte for byte with its content-type (boundary), capped at PROXY_UPLOAD_MAX_BYTES.
 *  - File downloads: GET /api/proxy?path=<one of PROXY_DOWNLOAD_ENDPOINTS>; the bytes, content-type and
 *    content-disposition are passed through (API errors stay JSON envelopes).
 */

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;
type Method = (typeof METHODS)[number];

interface ProxyRequestBody {
  path: string;
  method: Method;
  params?: Record<string, string>;
  body?: unknown;
}

interface TokenPayload {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
}

const SAFE_PATH = /^\/(storefront|cms)\/[A-Za-z0-9\-_/.%]*$/;
/** A refresh result is reused for this long, so requests that still carry the old cookie don't refresh again. */
const REFRESH_REUSE_MS = 15_000;
const SESSION_EXPIRED = "Your session has expired. Please sign in again.";

const inflightRefresh = new Map<string, Promise<TokenPayload | null>>();

function apiBaseUrl() {
  const url = process.env.SCENTORA_API_URL?.trim();
  return url ? url.replace(/\/+$/, "") : null;
}

/** The visitor's language (language dropdown cookie), forwarded to the API as X-Lang. */
async function langHeader(): Promise<Record<string, string>> {
  const code = (await cookies()).get(LANG_COOKIE)?.value;
  return isLangCode(code) ? { [LANG_HEADER]: code } : {};
}

function portalOf(path: string): Portal {
  return path.startsWith(API_SECTIONS.CMS) ? "cms" : "storefront";
}

function envelope(statusCode: number, message: string, extra: Record<string, unknown> = {}) {
  return NextResponse.json(
    { success: false, statusCode, message, data: null, meta: null, errors: null, path: "", timestamp: new Date().toISOString(), ...extra },
    { status: statusCode },
  );
}

function parseRequest(input: unknown): ProxyRequestBody | null {
  if (!input || typeof input !== "object") return null;
  const { path, method, params, body } = input as Record<string, unknown>;
  if (typeof path !== "string" || !SAFE_PATH.test(path) || path.includes("..") || path.includes("//")) return null;
  if (typeof method !== "string" || !METHODS.includes(method as Method)) return null;
  if (Object.values(REFRESH_ENDPOINTS).includes(path as never)) return null; // refresh is handled here, not by clients
  if (params !== undefined && (typeof params !== "object" || params === null)) return null;
  return { path, method: method as Method, params: params as Record<string, string> | undefined, body };
}

async function callApi(base: string, req: ProxyRequestBody, accessToken?: string) {
  const url = new URL(`${base}${req.path}`);
  for (const [key, value] of Object.entries(req.params ?? {})) {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
  }
  const hasBody = req.method !== "GET" && req.body !== undefined;
  const response = await fetch(url, {
    method: req.method,
    headers: {
      Accept: "application/json",
      ...(await langHeader()),
      ...(hasBody ? { "Content-Type": "application/json" } : {}),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: hasBody ? JSON.stringify(req.body) : undefined,
    cache: "no-store",
  });
  const json = (await response.json().catch(() => null)) as ApiResponse<unknown> | null;
  return { status: response.status, json };
}

/** One refresh per refresh token at a time; the API rotates the token and revokes reused ones. */
function refreshOnce(base: string, portal: Portal, refreshToken: string) {
  const existing = inflightRefresh.get(refreshToken);
  if (existing) return existing;
  const promise = (async () => {
    const { status, json } = await callApi(base, {
      path: REFRESH_ENDPOINTS[portal],
      method: "POST",
      body: { refresh_token: refreshToken },
    });
    return status < 300 && json?.success ? (json.data as TokenPayload) : null;
  })().catch(() => null);
  inflightRefresh.set(refreshToken, promise);
  setTimeout(() => inflightRefresh.delete(refreshToken), REFRESH_REUSE_MS);
  return promise;
}

type CookieStore = Awaited<ReturnType<typeof cookies>>;

function storeTokens(store: CookieStore, portal: Portal, tokens: TokenPayload) {
  const names = COOKIE_NAMES[portal];
  if (tokens.access_token) store.set(names.ACCESS_TOKEN, tokens.access_token, sessionCookieOptions(tokens.expires_in ?? 900));
  if (tokens.refresh_token) store.set(names.REFRESH_TOKEN, tokens.refresh_token, sessionCookieOptions(REFRESH_COOKIE_MAX_AGE_SECONDS));
}

function clearTokens(store: CookieStore, portal: Portal) {
  store.delete(COOKIE_NAMES[portal].ACCESS_TOKEN);
  store.delete(COOKIE_NAMES[portal].REFRESH_TOKEN);
}

/** Removes token fields so they never reach browser JavaScript. */
function withoutTokens(json: ApiResponse<unknown>) {
  if (!json.data || typeof json.data !== "object") return json;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { access_token, refresh_token, token_type, expires_in, ...rest } = json.data as Record<string, unknown>;
  return { ...json, data: rest };
}

const MULTIPART = "multipart/form-data";
const PASS_THROUGH_HEADERS = ["content-type", "content-disposition", "content-length"] as const;

/** `?path=` for upload / download requests: must be on the allow-list (exact match). */
function rawPath(request: NextRequest, allowed: readonly string[]) {
  const path = request.nextUrl.searchParams.get("path");
  return path && SAFE_PATH.test(path) && allowed.includes(path) ? path : null;
}

/** Reads at most `limit` bytes of the body; null when it is larger. */
async function readCapped(request: NextRequest, limit: number) {
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > limit) return null;
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

/**
 * Calls the API with the portal's access token, refreshing once on a missing / rejected token
 * (same rules as the JSON proxy). Returns the raw Response, or null when the session can't be renewed.
 */
async function withSession(base: string, portal: Portal, call: (accessToken?: string) => Promise<Response>) {
  const store = await cookies();
  const names = COOKIE_NAMES[portal];
  let accessToken = store.get(names.ACCESS_TOKEN)?.value;
  const refreshToken = store.get(names.REFRESH_TOKEN)?.value;
  if (!accessToken && refreshToken) {
    const tokens = await refreshOnce(base, portal, refreshToken);
    if (tokens?.access_token) {
      storeTokens(store, portal, tokens);
      accessToken = tokens.access_token;
    } else clearTokens(store, portal);
  }
  let response = await call(accessToken);
  if (response.status === 401 && refreshToken && accessToken) {
    const tokens = await refreshOnce(base, portal, refreshToken);
    if (!tokens?.access_token) {
      clearTokens(store, portal);
      return null;
    }
    storeTokens(store, portal, tokens);
    response = await call(tokens.access_token);
  }
  return response;
}

/** Copies status and the file headers; the body streams through untouched. */
function passThrough(response: Response) {
  const headers = new Headers({ "Cache-Control": "no-store" });
  for (const name of PASS_THROUGH_HEADERS) {
    const value = response.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new NextResponse(response.body, { status: response.status, headers });
}

/** multipart/form-data upload (bulk upload validate / import). */
async function forwardUpload(request: NextRequest, base: string) {
  const path = rawPath(request, PROXY_UPLOAD_ENDPOINTS);
  if (!path) return envelope(400, "Invalid proxy request");
  const contentType = request.headers.get("content-type") ?? "";
  const body = await readCapped(request, PROXY_UPLOAD_MAX_BYTES);
  if (!body) return envelope(413, "The file is too large");
  const portal = portalOf(path);
  try {
    const response = await withSession(base, portal, async (token) =>
      fetch(`${base}${path}`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": contentType, ...(await langHeader()), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body,
        cache: "no-store",
      }),
    );
    if (!response) return envelope(401, SESSION_EXPIRED, { sessionExpired: true, portal });
    return passThrough(response);
  } catch {
    return envelope(503, "The Scentub API is unreachable. Please try again.");
  }
}

/** File download (bulk upload template / catalogue export). */
export async function GET(request: NextRequest) {
  const base = apiBaseUrl();
  if (!base) return envelope(500, "SCENTORA_API_URL is not configured on the web server");
  const path = rawPath(request, PROXY_DOWNLOAD_ENDPOINTS);
  if (!path) return envelope(400, "Invalid proxy request");
  const portal = portalOf(path);
  // Export filters (e.g. ?stock_status=) go to the API as its own query string; "path" stays here.
  const query = new URLSearchParams(request.nextUrl.searchParams);
  query.delete("path");
  const target = `${base}${path}${query.size ? `?${query}` : ""}`;
  try {
    const response = await withSession(base, portal, async (token) =>
      fetch(target, { headers: { ...(await langHeader()), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, cache: "no-store" }),
    );
    if (!response) return envelope(401, SESSION_EXPIRED, { sessionExpired: true, portal });
    return passThrough(response);
  } catch {
    return envelope(503, "The Scentub API is unreachable. Please try again.");
  }
}

export async function POST(request: NextRequest) {
  const base = apiBaseUrl();
  if (!base) return envelope(500, "SCENTORA_API_URL is not configured on the web server");
  if ((request.headers.get("content-type") ?? "").toLowerCase().startsWith(MULTIPART)) return forwardUpload(request, base);

  const req = parseRequest(await request.json().catch(() => null));
  if (!req) return envelope(400, "Invalid proxy request");

  const portal = portalOf(req.path);
  const store = await cookies();
  const names = COOKIE_NAMES[portal];
  let accessToken = store.get(names.ACCESS_TOKEN)?.value;
  const refreshToken = store.get(names.REFRESH_TOKEN)?.value;

  try {
    // Access cookie expired but the session is still alive: refresh before calling.
    if (!accessToken && refreshToken) {
      const tokens = await refreshOnce(base, portal, refreshToken);
      if (tokens?.access_token) {
        storeTokens(store, portal, tokens);
        accessToken = tokens.access_token;
      } else {
        clearTokens(store, portal);
      }
    }

    let { status, json } = await callApi(base, req, accessToken);

    if (status === 401 && refreshToken && accessToken) {
      const tokens = await refreshOnce(base, portal, refreshToken);
      if (tokens?.access_token) {
        storeTokens(store, portal, tokens);
        ({ status, json } = await callApi(base, req, tokens.access_token));
      } else {
        clearTokens(store, portal);
        return envelope(401, SESSION_EXPIRED, { sessionExpired: true, portal });
      }
    }

    if (!json) return envelope(502, "The API returned an unreadable response");

    if (LOGOUT_ENDPOINTS.includes(req.path)) clearTokens(store, portal);

    // "Clear cache" in the admin: once the API (which checks the staff permission) has emptied its cache,
    // expire this web server's cached API data too (translation bundles) so the next page load is fresh.
    if (req.path === CMS_CACHE_ENDPOINTS.CLEAR && json.success) revalidateTag(I18N_CACHE_TAG, { expire: 0 });

    if (TOKEN_ISSUING_ENDPOINTS.includes(req.path) && json.success) {
      clearTokens(store, portal);
      storeTokens(store, portal, json.data as TokenPayload);
      return NextResponse.json(withoutTokens(json), { status });
    }

    return NextResponse.json(json, { status });
  } catch {
    return envelope(503, "The Scentub API is unreachable. Please try again.");
  }
}

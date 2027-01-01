import { PROXY_ROUTE } from "@/constants/apiConstants";
import type { ApiResponse, Portal, QueryParams } from "@/types/api";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** Fired when a session can't be refreshed, so the UI can send the user to sign in. */
export const SESSION_EXPIRED_EVENT = "scentub:session-expired";

/** Drops undefined/null/empty values and stringifies the rest for the query string. */
function toParams(query?: QueryParams) {
  if (!query) return undefined;
  const params: Record<string, string> = {};
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params[key] = String(value);
  }
  return params;
}

/**
 * Browser-side client. Every call goes through /api/proxy, which holds the tokens in httpOnly cookies.
 * Always resolves with the API envelope (errors included) so thunks can read `message`;
 * only a network failure rejects.
 */
class ProxyService {
  async request<T>(method: Method, path: string, options: { params?: QueryParams; body?: unknown } = {}): Promise<ApiResponse<T>> {
    const response = await fetch(PROXY_ROUTE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path, method, params: toParams(options.params), body: options.body }),
      cache: "no-store",
    });
    const json = (await response.json()) as ApiResponse<T> & { sessionExpired?: boolean; portal?: Portal };
    if (json.sessionExpired && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT, { detail: { portal: json.portal } }));
    }
    return json;
  }

  get<T>(path: string, params?: QueryParams) {
    return this.request<T>("GET", path, { params });
  }

  post<T>(path: string, body?: unknown) {
    return this.request<T>("POST", path, { body });
  }

  put<T>(path: string, body?: unknown) {
    return this.request<T>("PUT", path, { body });
  }

  patch<T>(path: string, body?: unknown) {
    return this.request<T>("PATCH", path, { body });
  }

  delete<T>(path: string, params?: QueryParams) {
    return this.request<T>("DELETE", path, { params });
  }

  /** multipart/form-data POST (file uploads); the path must be in PROXY_UPLOAD_ENDPOINTS. */
  async upload<T>(path: string, form: FormData): Promise<ApiResponse<T>> {
    const response = await fetch(`${PROXY_ROUTE}?path=${encodeURIComponent(path)}`, { method: "POST", body: form, cache: "no-store" });
    return this.readEnvelope<T>(response);
  }

  /**
   * GET a file (path in PROXY_DOWNLOAD_ENDPOINTS). Resolves with the blob and its filename,
   * or with the API's error envelope.
   */
  async download(path: string, params?: QueryParams): Promise<{ blob: Blob; filename: string | null } | ApiResponse<null>> {
    const query = new URLSearchParams({ path, ...toParams(params) });
    const response = await fetch(`${PROXY_ROUTE}?${query}`, { cache: "no-store" });
    if ((response.headers.get("content-type") ?? "").includes("application/json")) return this.readEnvelope<null>(response);
    const disposition = response.headers.get("content-disposition") ?? "";
    const filename = /filename="?([^";]+)"?/i.exec(disposition)?.[1] ?? null;
    return { blob: await response.blob(), filename };
  }

  private async readEnvelope<T>(response: Response) {
    const json = (await response.json()) as ApiResponse<T> & { sessionExpired?: boolean; portal?: Portal };
    if (json.sessionExpired && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT, { detail: { portal: json.portal } }));
    }
    return json;
  }
}

export const proxyService = new ProxyService();
export default proxyService;

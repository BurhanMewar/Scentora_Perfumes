import type { Portal } from "@/types/api";

/**
 * Session cookies (httpOnly, set only by /api/proxy). Shoppers and staff have separate sessions,
 * so signing in to the CMS never signs a customer in or out of the shop.
 */
export const COOKIE_NAMES: Record<Portal, { ACCESS_TOKEN: string; REFRESH_TOKEN: string }> = {
  storefront: { ACCESS_TOKEN: "sc_access_token", REFRESH_TOKEN: "sc_refresh_token" },
  cms: { ACCESS_TOKEN: "sc_cms_access_token", REFRESH_TOKEN: "sc_cms_refresh_token" },
};

/** Refresh tokens live as long as the API's session (REFRESH_TOKEN_EXPIRY_DAYS on the server). */
export const REFRESH_COOKIE_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

export const sessionCookieOptions = (maxAgeSeconds: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: maxAgeSeconds,
});

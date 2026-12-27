import { clerkMiddleware } from "@clerk/nextjs/server";

/**
 * Clerk's middleware only (legacy pages still use it).
 * The old "first visit → /home-2" redirect was removed: that page no longer exists and sent new visitors to a 404.
 */
export const proxy = clerkMiddleware();

export const config = {
  matcher: [
    // Clerk proxy endpoints (must be reachable).
    "/__clerk/(.*)",
    // Everything else except static files and Next internals.
    "/((?!admin|_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
};

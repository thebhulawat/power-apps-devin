import type { NextRequest } from "next/server";
import { authkit, handleAuthkitHeaders } from "@workos-inc/authkit-nextjs";
import { publicUrl } from "./urls";

/**
 * Every app's middleware.ts is exactly `export default platformMiddleware()`.
 * No page, API route or server action is reachable without a WorkOS session.
 * `tokenAuthenticated` is for the platform's own machine-to-machine API, which
 * checks a bearer token instead; apps may not use it (the policy check enforces this).
 */
export function platformMiddleware(opts: { tokenAuthenticated?: string[] } = {}) {
  const open = ["/callback", "/api/health", ...(opts.tokenAuthenticated ?? [])];
  return async function middleware(request: NextRequest) {
    const { session, headers, authorizationUrl } = await authkit(request, {
      redirectUri: `${publicUrl()}/callback`,
    });
    const { pathname } = request.nextUrl;
    const isOpen = open.some((p) => pathname === p || pathname.startsWith(`${p}/`));
    if (!session.user && !isOpen) {
      if (!authorizationUrl) return new Response("Sign-in is not configured.", { status: 503 });
      return handleAuthkitHeaders(request, headers, { redirect: authorizationUrl });
    }
    return handleAuthkitHeaders(request, headers);
  };
}

export const middlewareConfig = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};

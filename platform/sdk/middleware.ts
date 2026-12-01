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
  const open = ["/sign-in", "/callback", "/api/health", ...(opts.tokenAuthenticated ?? [])];
  return async function middleware(request: NextRequest) {
    const { session, headers } = await authkit(request, {
      redirectUri: `${publicUrl()}/callback`,
    });
    const { pathname } = request.nextUrl;
    const isOpen = open.some((p) => pathname === p || pathname.startsWith(`${p}/`));
    if (!session.user && !isOpen) {
      // Our own page, not the generic WorkOS one: it only offers the company's SSO.
      const signIn = new URL("/sign-in", publicUrl());
      if (pathname !== "/") signIn.searchParams.set("returnTo", pathname + request.nextUrl.search);
      return handleAuthkitHeaders(request, headers, { redirect: signIn.toString() });
    }
    return handleAuthkitHeaders(request, headers);
  };
}

export const middlewareConfig = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};

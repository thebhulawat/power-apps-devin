import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { authkit, getWorkOS, handleAuthkitHeaders } from "@workos-inc/authkit-nextjs";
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
    // Arriving from the launcher or another app: "hint" names who is signed in there.
    // Same person: straight in. Someone else's session left here: end it. Then company SSO, no form.
    // Only honoured when the link was followed from the launcher or one of its apps,
    // so an outside site cannot end someone's session by linking here.
    const hint =
      pathname === "/sign-in" && fromPlatform(request.headers.get("referer"))
        ? request.nextUrl.searchParams.get("hint")
        : null;
    if (hint) {
      if (session.user?.email === hint) return NextResponse.redirect(new URL("/", publicUrl()));
      if (session.user) await getWorkOS().userManagement.revokeSession({ sessionId: session.sessionId });
      const res = NextResponse.redirect(
        getWorkOS().userManagement.getAuthorizationUrl({
          provider: "authkit",
          clientId: process.env.WORKOS_CLIENT_ID!,
          organizationId: process.env.WORKOS_ORGANIZATION_ID!,
          loginHint: hint,
          redirectUri: `${publicUrl()}/callback`,
        })
      );
      res.cookies.delete(process.env.WORKOS_COOKIE_NAME ?? "wos-session");
      return res;
    }
    if (!session.user && !isOpen) {
      // Our own page, not the generic WorkOS one: it only offers the company's SSO.
      const signIn = new URL("/sign-in", publicUrl());
      if (pathname !== "/") signIn.searchParams.set("returnTo", pathname + request.nextUrl.search);
      return handleAuthkitHeaders(request, headers, { redirect: signIn.toString() });
    }
    return handleAuthkitHeaders(request, headers);
  };
}

function fromPlatform(referer: string | null) {
  if (!referer) return false;
  const known = [process.env.PLATFORM_URL, ...Object.values(JSON.parse(process.env.APP_URLS ?? "{}") as Record<string, string>)];
  try {
    const origin = new URL(referer).origin;
    return known.some((u) => u && new URL(u).origin === origin);
  } catch {
    return false;
  }
}

export const middlewareConfig = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};

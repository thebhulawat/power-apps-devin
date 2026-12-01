import { refreshSession, signOut, withAuth } from "@workos-inc/authkit-nextjs";
import { publicUrl } from "./urls";
import type { CurrentUser } from "./types";

/**
 * The only place apps read the session. Sign-in is WorkOS AuthKit (company SSO);
 * the role and permission list are claims in the WorkOS access token.
 * middleware.ts has already refused any request without a session.
 */
type Claims = { user: { id: string; email: string; firstName?: string | null; lastName?: string | null }; role?: string; permissions?: string[]; organizationId?: string };
function toUser({ user, role, permissions, organizationId }: Claims): CurrentUser {
  return {
    id: user.id,
    name: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
    email: user.email,
    role: role ?? "none",
    permissions: permissions ?? [],
    organizationId,
  };
}

export async function getCurrentUser(): Promise<CurrentUser> {
  return toUser(await withAuth({ ensureSignedIn: true }));
}

/** Null when nobody is signed in; only the sign-in page and the header need this. */
export async function getOptionalUser(): Promise<CurrentUser | null> {
  const { user } = await withAuth();
  return user ? getCurrentUser() : null;
}

/**
 * For server actions that change or reveal data. Pages trust the access token until it
 * expires (minutes); a change first re-checks the session with WorkOS, so it is refused
 * once the person has signed out anywhere or been removed, and it uses their current role.
 */
export async function getUserForChange(): Promise<CurrentUser> {
  // Claims come from the refreshed token, not the one the request arrived with.
  const fresh = await refreshSession({ ensureSignedIn: true }).catch(() => null);
  if (!fresh?.user) {
    await signOut({ returnTo: `${publicUrl()}/sign-in` });
    throw new Error("Signed out.");
  }
  return toUser(fresh);
}

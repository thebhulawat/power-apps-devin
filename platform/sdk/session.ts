import { withAuth } from "@workos-inc/authkit-nextjs";
import type { CurrentUser } from "./types";

/**
 * The only place apps read the session. Sign-in is WorkOS AuthKit (company SSO);
 * the role and permission list are claims in the WorkOS access token.
 * middleware.ts has already refused any request without a session.
 */
export async function getCurrentUser(): Promise<CurrentUser> {
  const { user, role, permissions, organizationId } = await withAuth({ ensureSignedIn: true });
  return {
    id: user.id,
    name: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
    email: user.email,
    role: role ?? "none",
    permissions: permissions ?? [],
    organizationId,
  };
}

/** Null when nobody is signed in; only the sign-in page and the header need this. */
export async function getOptionalUser(): Promise<CurrentUser | null> {
  const { user } = await withAuth();
  return user ? getCurrentUser() : null;
}

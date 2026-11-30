import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { userForSession } from "./auth";
import type { CurrentUser } from "./types";

/**
 * The only place the platform reads the session cookie. To move to company SSO,
 * replace auth.ts and these two functions; nothing else changes.
 */
export const SESSION_COOKIE = "session";

export async function getOptionalUser(): Promise<CurrentUser | null> {
  return userForSession((await cookies()).get(SESSION_COOKIE)?.value);
}

/** Current user, or a redirect to the sign-in page. */
export async function getCurrentUser(): Promise<CurrentUser> {
  const user = await getOptionalUser();
  if (!user) redirect("/login");
  return user;
}

import { cookies } from "next/headers";
import { getUser, SEED_USERS } from "./users";
import type { CurrentUser } from "./types";

/**
 * STUB FOR COMPANY SSO.
 * The current user comes from a cookie set by the header switcher. Replace this
 * one function with the SSO session lookup; nothing else in the platform reads
 * the cookie.
 */
export const USER_COOKIE = "demo_user";

export async function getCurrentUser(): Promise<CurrentUser> {
  const id = (await cookies()).get(USER_COOKIE)?.value ?? SEED_USERS[0].id;
  const user = (await getUser(id)) ?? (await getUser(SEED_USERS[0].id));
  if (!user) throw new Error("No users seeded. Run: npm run setup");
  return user;
}

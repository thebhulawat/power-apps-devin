"use server";

import { redirect } from "next/navigation";
import { getSignInUrl, getWorkOS, signOut, withAuth } from "@workos-inc/authkit-nextjs";
import { publicUrl } from "./urls";

export async function signOutAction() {
  // Each app holds its own session; signing out of one ends them all.
  const { user } = await withAuth();
  if (user) {
    const um = getWorkOS().userManagement;
    const sessions = await um.listSessions(user.id, { limit: 100 });
    await Promise.all(sessions.data.map((x) => um.revokeSession({ sessionId: x.id }).catch(() => {})));
  }
  await signOut({ returnTo: `${publicUrl()}/sign-in` });
}

/** Sends the person to the company's SSO connection; no passwords or social logins. */
export async function signInAction(returnTo: string, form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  const organizationId = process.env.WORKOS_ORGANIZATION_ID;
  if (!organizationId) throw new Error("WORKOS_ORGANIZATION_ID is not set.");
  redirect(
    await getSignInUrl({
      organizationId,
      loginHint: email,
      redirectUri: `${publicUrl()}/callback`,
      returnTo: returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/",
    })
  );
}

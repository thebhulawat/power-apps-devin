"use server";

import { redirect } from "next/navigation";
import { getSignInUrl, signOut } from "@workos-inc/authkit-nextjs";
import { publicUrl } from "./urls";

export async function signOutAction() {
  await signOut({ returnTo: process.env.PLATFORM_URL ?? publicUrl() });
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

"use server";

import { signOut } from "@workos-inc/authkit-nextjs";
import { publicUrl } from "./urls";

export async function signOutAction() {
  await signOut({ returnTo: process.env.PLATFORM_URL ?? publicUrl() });
}

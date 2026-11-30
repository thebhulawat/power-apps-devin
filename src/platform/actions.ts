"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import "@/apps";
import { AuthError, signIn, signOut } from "./auth";
import { getApp } from "./registry";
import { revealField } from "./sensitive";
import { getCurrentUser, SESSION_COOKIE } from "./session";

export type ActionResult<T = undefined> = { ok: true; value?: T } | { ok: false; error: string };

export async function signInAction(_prev: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  try {
    const { token, expiresAt } = await signIn(email, password);
    (await cookies()).set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      expires: expiresAt,
    });
  } catch (e) {
    if (e instanceof AuthError) return { error: e.message };
    throw e;
  }
  redirect("/");
}

export async function signOutAction() {
  const jar = await cookies();
  await signOut(jar.get(SESSION_COOKIE)?.value);
  jar.delete(SESSION_COOKIE);
  redirect("/login");
}

export async function revealSensitive(appId: string, recordId: string, field: string): Promise<ActionResult<string>> {
  const user = await getCurrentUser();
  try {
    const app = getApp(appId);
    const def = app?.sensitiveFields[field];
    if (!app || !def) return { ok: false, error: "Unknown field." };
    const value = await revealField({
      user,
      app: appId,
      recordType: def.recordType,
      recordId,
      field,
      load: () => def.load(recordId),
    });
    revalidatePath(`/apps/${appId}/${recordId}`);
    return { ok: true, value };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed." };
  }
}

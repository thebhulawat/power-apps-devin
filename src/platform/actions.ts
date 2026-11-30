"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import "@/apps";
import { getApp } from "./registry";
import { revealField } from "./sensitive";
import { getCurrentUser, USER_COOKIE } from "./session";
import { getUser } from "./users";

export type ActionResult<T = undefined> = { ok: true; value?: T } | { ok: false; error: string };

/** STUB FOR COMPANY SSO: picks the current user. */
export async function switchUser(userId: string) {
  if (!(await getUser(userId))) return;
  (await cookies()).set(USER_COOKIE, userId, { path: "/" });
  revalidatePath("/", "layout");
}

export async function revealSensitive(appId: string, recordId: string, field: string): Promise<ActionResult<string>> {
  try {
    const app = getApp(appId);
    const def = app?.sensitiveFields[field];
    if (!app || !def) return { ok: false, error: "Unknown field." };
    const user = await getCurrentUser();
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

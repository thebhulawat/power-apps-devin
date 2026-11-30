"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/platform/actions";
import { getCurrentUser } from "@/platform/session";
import { ACTIONS, APP_ID, type RefundAction } from "./service";

export async function runRefundAction(refundId: string, actionId: string, note: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  const fn = ACTIONS[actionId as RefundAction];
  if (!fn) return { ok: false, error: "Unknown action." };
  try {
    await fn(user, refundId, note);
    revalidatePath(`/apps/${APP_ID}`, "layout");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Action failed." };
  }
}

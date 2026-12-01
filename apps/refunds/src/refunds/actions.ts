"use server";

import { revalidatePath } from "next/cache";
import { revealField } from "@platform/sdk/sensitive";
import { getUserForChange } from "@platform/sdk/session";
import type { ActionResult } from "@platform/sdk/types";
import { db } from "@/lib/db";
import { ACTIONS, APP_ID, RECORD_TYPE, type RefundAction } from "./service";

export async function runRefundAction(refundId: string, actionId: string, note: string): Promise<ActionResult> {
  const user = await getUserForChange();
  const fn = ACTIONS[actionId as RefundAction];
  if (!fn) return { ok: false, error: "Unknown action." };
  try {
    await fn(user, refundId, note);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Action failed." };
  }
}

/** Shows the clear customer email. Permission-checked and audited by the platform SDK. */
export async function revealCustomerEmail(refundId: string): Promise<ActionResult<string>> {
  const user = await getUserForChange();
  try {
    const value = await revealField({
      user,
      app: APP_ID,
      recordType: RECORD_TYPE,
      recordId: refundId,
      field: "customerEmail",
      load: async () => (await db.refund.findUnique({ where: { id: refundId } }))?.customerEmail ?? null,
    });
    revalidatePath("/", "layout");
    return { ok: true, value };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not reveal the field." };
  }
}

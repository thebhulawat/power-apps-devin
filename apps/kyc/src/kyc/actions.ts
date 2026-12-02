"use server";

import { revalidatePath } from "next/cache";
import { revealField } from "@platform/sdk/sensitive";
import { getUserForChange } from "@platform/sdk/session";
import type { ActionResult } from "@platform/sdk/types";
import { db } from "@/lib/db";
import { ACTIONS, APP_ID, RECORD_TYPE, type KycAction } from "./service";

export async function runCaseAction(caseId: string, actionId: string, note: string): Promise<ActionResult> {
  const user = await getUserForChange();
  const fn = Object.hasOwn(ACTIONS, actionId) ? ACTIONS[actionId as KycAction] : undefined;
  if (!fn) return { ok: false, error: "Unknown action." };
  try {
    await fn(user, caseId, note);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Action failed." };
  }
}

async function reveal(caseId: string, field: string, load: () => Promise<string | null>): Promise<ActionResult<string>> {
  const user = await getUserForChange();
  try {
    const value = await revealField({ user, app: APP_ID, recordType: RECORD_TYPE, recordId: caseId, field, load });
    revalidatePath("/", "layout");
    return { ok: true, value };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not reveal the field." };
  }
}

// The policy check allows a sensitive column to be read only on a `load:` line; these run inside revealField().
const CLEAR = {
  idNumber: { load: async (id: string) => (await db.kycCase.findUnique({ where: { id } }))?.governmentId ?? null },
  birthDate: { load: async (id: string) => (await db.kycCase.findUnique({ where: { id } }))?.dateOfBirth ?? null },
};

/** Shows the clear government ID number. Permission-checked and audited by the platform SDK. */
export async function revealGovernmentId(caseId: string) {
  return reveal(caseId, "governmentId", () => CLEAR.idNumber.load(caseId));
}

/** Shows the clear date of birth. Permission-checked and audited by the platform SDK. */
export async function revealDateOfBirth(caseId: string) {
  return reveal(caseId, "dateOfBirth", () => CLEAR.birthDate.load(caseId));
}

import { auditSink } from "./audit";
import { assertCan, can } from "./permissions";
import type { CurrentUser } from "./types";

/** Masked by default. Only the masked value is ever sent to the browser. */
export function mask(value: string, kind: "email" | "text" = "text"): string {
  if (kind === "email" && value.includes("@")) {
    const [local, domain] = value.split("@");
    return `${local.slice(0, 1)}${"•".repeat(5)}@${domain}`;
  }
  return "•".repeat(8);
}

export function canReveal(user: CurrentUser, app: string) {
  return can(user, `${app}:reveal`);
}

/** Returns the clear value for allowed roles. The reveal is logged first; no log, no value. */
export async function revealField(p: {
  user: CurrentUser;
  app: string;
  recordType: string;
  recordId: string;
  field: string;
  load: () => Promise<string | null>;
  at?: Date;
}): Promise<string> {
  assertCan(p.user, `${p.app}:reveal`);
  const value = await p.load();
  if (value == null) throw new Error("Record not found.");
  await auditSink().write({
    actor: p.user,
    app: p.app,
    action: "reveal",
    recordType: p.recordType,
    recordId: p.recordId,
    note: `Revealed field "${p.field}"`,
    at: p.at,
  });
  return value;
}

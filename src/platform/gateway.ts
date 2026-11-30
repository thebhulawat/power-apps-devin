import { db, type Tx } from "./db";
import { writeAudit } from "./audit";
import { assertCan } from "./permissions";
import type { CurrentUser } from "./types";

export interface ActionContext {
  user: CurrentUser;
  /** Permission checked before anything runs, e.g. "refunds:approve". */
  permission: string;
  app: string;
  /** Action name stored in the audit log, e.g. "approve". */
  action: string;
  recordType: string;
  recordId: string;
  note?: string | null;
  /** Seed only: backdated audit timestamp. */
  at?: Date;
}

/**
 * The action gateway. Every mutation in every app goes through here:
 *   1. permission check against the permission map (server-side)
 *   2. the change itself
 *   3. the audit row
 * Steps 2 and 3 share one transaction, so a change without an audit row
 * (or an audit row without a change) cannot exist.
 */
export async function runAction<T>(
  ctx: ActionContext,
  change: (tx: Tx) => Promise<{ before?: unknown; after?: unknown; result: T }>
): Promise<T> {
  assertCan(ctx.user.role, ctx.permission);
  return db.$transaction(async (tx) => {
    const { before, after, result } = await change(tx);
    await writeAudit(tx, {
      actor: ctx.user,
      app: ctx.app,
      action: ctx.action,
      recordType: ctx.recordType,
      recordId: ctx.recordId,
      note: ctx.note,
      at: ctx.at,
      before,
      after,
    });
    return result;
  });
}

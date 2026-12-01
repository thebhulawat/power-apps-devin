import { auditSink } from "./audit";
import { assertCan } from "./permissions";
import type { CurrentUser } from "./types";

export interface ActionContext {
  user: CurrentUser;
  /** Permission required, e.g. "refunds:approve". Must be declared in platform.yaml. */
  permission: string;
  app: string;
  action: string;
  recordType: string;
  recordId: string;
  note?: string | null;
  /** Backdated time for the demo seed only. */
  at?: Date;
}

/** The app's own database transaction, e.g. (fn) => db.$transaction(fn). */
export type Transact<Tx> = <R>(fn: (tx: Tx) => Promise<R>) => Promise<R>;

/**
 * The only way an app changes data.
 * 1. Checks the permission on the server.
 * 2. Runs the change inside the app's database transaction.
 * 3. Sends the audit event to the platform before the transaction commits.
 *    If the platform does not accept it, the change is rolled back.
 *
 * Known gap: the audit row and the change live in different databases, so this
 * is not one atomic commit. A crash between the audit call and the commit
 * leaves an audit row for a change that did not happen (never the reverse).
 */
export async function runAction<Tx, T>(
  transact: Transact<Tx>,
  ctx: ActionContext,
  change: (tx: Tx) => Promise<{ before?: unknown; after?: unknown; result: T }>
): Promise<T> {
  assertCan(ctx.user, ctx.permission);
  return transact(async (tx) => {
    const { before, after, result } = await change(tx);
    await auditSink().write({
      actor: ctx.user,
      app: ctx.app,
      action: ctx.action,
      recordType: ctx.recordType,
      recordId: ctx.recordId,
      note: ctx.note,
      before,
      after,
      at: ctx.at,
    });
    return result;
  });
}

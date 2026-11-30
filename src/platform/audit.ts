import { db, type Tx } from "./db";
import { assertCan } from "./permissions";
import type { CurrentUser } from "./types";

export interface AuditEntry {
  actor: CurrentUser;
  app: string;
  action: string;
  recordType: string;
  recordId: string;
  note?: string | null;
  before?: unknown;
  after?: unknown;
  /** Backdated timestamp. Only the seed script sets this, to create sample history. */
  at?: Date;
}

/** The only write path to AuditLog. There is deliberately no update or delete. */
export async function writeAudit(tx: Tx, e: AuditEntry) {
  return tx.auditLog.create({
    data: {
      ...(e.at ? { at: e.at } : {}),
      actorId: e.actor.id,
      actorName: e.actor.name,
      actorRole: e.actor.role,
      app: e.app,
      action: e.action,
      recordType: e.recordType,
      recordId: e.recordId,
      note: e.note ?? null,
      before: e.before === undefined ? null : JSON.stringify(e.before),
      after: e.after === undefined ? null : JSON.stringify(e.after),
    },
  });
}

/** History of one record, oldest first. Used by the detail timeline. */
export function recordHistory(app: string, recordId: string) {
  return db.auditLog.findMany({ where: { app, recordId }, orderBy: { id: "asc" } });
}

/** Admin-only browse. */
export function browseAudit(user: CurrentUser, filter: { app?: string; q?: string } = {}) {
  assertCan(user.role, "platform:audit.view");
  const q = filter.q?.trim();
  return db.auditLog.findMany({
    where: {
      ...(filter.app ? { app: filter.app } : {}),
      ...(q
        ? {
            OR: [
              { recordId: { contains: q } },
              { actorName: { contains: q } },
              { action: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: { id: "desc" },
    take: 500,
  });
}

/** Database-level guard: even a stray query cannot rewrite history. */
export async function installAuditTriggers(client: { $executeRawUnsafe: (q: string) => Promise<unknown> } = db) {
  await client.$executeRawUnsafe(
    `CREATE TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON AuditLog
     BEGIN SELECT RAISE(ABORT, 'AuditLog is append-only'); END;`
  );
  await client.$executeRawUnsafe(
    `CREATE TRIGGER IF NOT EXISTS audit_no_delete BEFORE DELETE ON AuditLog
     BEGIN SELECT RAISE(ABORT, 'AuditLog is append-only'); END;`
  );
}

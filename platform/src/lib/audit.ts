import { z } from "zod";
import { assertCan } from "@platform/sdk/permissions";
import type { CurrentUser } from "@platform/sdk/types";
import { db } from "./db";

export const auditEventSchema = z.object({
  actor: z.object({ id: z.string().min(1), name: z.string().min(1), role: z.string().min(1) }),
  app: z.string().min(1),
  action: z.string().min(1).max(64),
  recordType: z.string().min(1).max(64),
  recordId: z.string().min(1).max(128),
  note: z.string().max(2000).nullish(),
  before: z.unknown().optional(),
  after: z.unknown().optional(),
});
export type AuditEventInput = z.infer<typeof auditEventSchema>;

/** The only write path to AuditLog. There is deliberately no update or delete. */
export function writeAudit(e: AuditEventInput, at?: Date) {
  return db.auditLog.create({
    data: {
      ...(at ? { at } : {}),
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

/** History of one record, oldest first. */
export function recordHistory(app: string, recordId: string) {
  return db.auditLog.findMany({ where: { app, recordId }, orderBy: { id: "asc" } });
}

/** Admin-only browse. */
export function browseAudit(user: CurrentUser, filter: { q?: string; app?: string } = {}) {
  assertCan(user, "platform:audit.view");
  const q = filter.q?.trim();
  return db.auditLog.findMany({
    where: {
      ...(filter.app ? { app: filter.app } : {}),
      ...(q
        ? { OR: [{ recordId: { contains: q } }, { actorName: { contains: q } }, { action: { contains: q } }, { app: { contains: q } }] }
        : {}),
    },
    orderBy: { id: "desc" },
    take: 500,
  });
}

/** Database-level guard: even a stray query cannot rewrite history. */
export async function installAuditTriggers() {
  await db.$executeRawUnsafe(
    `CREATE TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON AuditLog
     BEGIN SELECT RAISE(ABORT, 'AuditLog is append-only'); END;`
  );
  await db.$executeRawUnsafe(
    `CREATE TRIGGER IF NOT EXISTS audit_no_delete BEFORE DELETE ON AuditLog
     BEGIN SELECT RAISE(ABORT, 'AuditLog is append-only'); END;`
  );
}

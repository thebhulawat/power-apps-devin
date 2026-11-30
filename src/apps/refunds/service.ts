import { db } from "@/platform/db";
import { runAction } from "@/platform/gateway";
import { decideApproval, requestApproval } from "@/platform/approvals";
import { assertCan } from "@/platform/permissions";
import { RuleError, type CurrentUser } from "@/platform/types";

export const APP_ID = "refunds";
export const RECORD_TYPE = "Refund";
export const THRESHOLD_CENTS = 500_00;

export type RefundAction = "approve" | "reject" | "propose" | "second_approve";

function requireNote(note: string) {
  const n = note?.trim();
  if (!n) throw new RuleError("A note is required.");
  return n;
}

async function load(id: string) {
  const r = await db.refund.findUnique({ where: { id } });
  if (!r) throw new RuleError("Refund not found.");
  return r;
}

function ctx(user: CurrentUser, action: RefundAction, id: string, note: string, at?: Date) {
  return { at, user, permission: `${APP_ID}:${action}`, app: APP_ID, action, recordType: RECORD_TYPE, recordId: id, note };
}

export async function listRefunds(user: CurrentUser) {
  assertCan(user.role, "refunds:view");
  return db.refund.findMany({ orderBy: { createdAt: "desc" } });
}

export async function getRefund(user: CurrentUser, id: string) {
  assertCan(user.role, "refunds:view");
  return db.refund.findUnique({ where: { id } });
}

/** Single-person approval. Only allowed at or below the threshold. */
export async function approveRefund(user: CurrentUser, id: string, note: string, at?: Date) {
  const n = requireNote(note);
  return runAction(ctx(user, "approve", id, n, at), async (tx) => {
    const r = await load(id);
    if (r.status !== "pending") throw new RuleError(`Cannot approve a refund that is ${r.status}.`);
    if (r.amountCents > THRESHOLD_CENTS) {
      throw new RuleError("Refunds over $500 need a second approver. Propose approval instead.");
    }
    const result = await tx.refund.update({ where: { id }, data: { status: "approved" } });
    return { before: { status: r.status }, after: { status: result.status }, result };
  });
}

/** Over the threshold: ask for a second approver. */
export async function proposeRefund(user: CurrentUser, id: string, note: string, at?: Date) {
  const n = requireNote(note);
  return runAction(ctx(user, "propose", id, n, at), async (tx) => {
    const r = await load(id);
    if (r.status !== "pending") throw new RuleError(`Cannot propose a refund that is ${r.status}.`);
    if (r.amountCents <= THRESHOLD_CENTS) {
      throw new RuleError("Refunds of $500 or less do not need a second approver.");
    }
    await requestApproval(tx, { app: APP_ID, recordType: RECORD_TYPE, recordId: id, requester: user, note: n });
    const result = await tx.refund.update({ where: { id }, data: { status: "pending_approval" } });
    return { before: { status: r.status }, after: { status: result.status, proposedBy: user.id }, result };
  });
}

export async function secondApproveRefund(user: CurrentUser, id: string, note: string, at?: Date) {
  const n = requireNote(note);
  return runAction(ctx(user, "second_approve", id, n, at), async (tx) => {
    const r = await load(id);
    if (r.status !== "pending_approval") throw new RuleError("This refund is not waiting for a second approver.");
    const a = await decideApproval(tx, { app: APP_ID, recordId: id, approver: user, decision: "approved", note: n });
    const result = await tx.refund.update({ where: { id }, data: { status: "approved" } });
    return {
      before: { status: r.status, proposedBy: a.requesterId },
      after: { status: result.status, proposedBy: a.requesterId, approvedBy: user.id },
      result,
    };
  });
}

export async function rejectRefund(user: CurrentUser, id: string, note: string, at?: Date) {
  const n = requireNote(note);
  return runAction(ctx(user, "reject", id, n, at), async (tx) => {
    const r = await load(id);
    if (r.status === "pending_approval") {
      await decideApproval(tx, { app: APP_ID, recordId: id, approver: user, decision: "rejected", note: n });
    } else if (r.status !== "pending") {
      throw new RuleError(`Cannot reject a refund that is ${r.status}.`);
    }
    const result = await tx.refund.update({ where: { id }, data: { status: "rejected" } });
    return { before: { status: r.status }, after: { status: result.status }, result };
  });
}

export const ACTIONS: Record<RefundAction, (u: CurrentUser, id: string, note: string) => Promise<unknown>> = {
  approve: approveRefund,
  reject: rejectRefund,
  propose: proposeRefund,
  second_approve: secondApproveRefund,
};

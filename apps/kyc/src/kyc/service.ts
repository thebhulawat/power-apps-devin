import { decideApproval, requestApproval } from "@platform/sdk/approvals";
import { runAction } from "@platform/sdk/gateway";
import { assertCan } from "@platform/sdk/permissions";
import { RuleError, type CurrentUser } from "@platform/sdk/types";
import { db, transact } from "@/lib/db";

export const APP_ID = "kyc";
export const RECORD_TYPE = "KycCase";

export type KycAction = "approve" | "reject" | "propose" | "second_approve" | "request_info";

/** Statuses in which a case is still waiting for a first decision. */
const OPEN = ["pending", "needs_info"];

function requireNote(note: string) {
  const n = note?.trim();
  if (!n) throw new RuleError("A note is required.");
  if (n.length > 2000) throw new RuleError("Keep the note under 2,000 characters.");
  return n;
}

async function load(id: string) {
  const c = await db.kycCase.findUnique({ where: { id }, select: { id: true, riskLevel: true, status: true } });
  if (!c) throw new RuleError("Case not found.");
  return c;
}

/** Permission each action requires. Every one is declared in platform.yaml. */
const PERMISSION: Record<KycAction, string> = {
  approve: "kyc:approve",
  reject: "kyc:reject",
  propose: "kyc:propose",
  second_approve: "kyc:second_approve",
  request_info: "kyc:request_info",
};

function ctx(user: CurrentUser, action: KycAction, id: string, note: string, at?: Date) {
  return { at, user, permission: PERMISSION[action], app: APP_ID, action, recordType: RECORD_TYPE, recordId: id, note };
}

export async function listCases(user: CurrentUser) {
  assertCan(user, "kyc:view");
  return db.kycCase.findMany({ orderBy: { createdAt: "desc" } });
}

export async function getCase(user: CurrentUser, id: string) {
  assertCan(user, "kyc:view");
  return db.kycCase.findUnique({ where: { id } });
}

/** Single-person approval. Only allowed for low and medium risk. */
export async function approveCase(user: CurrentUser, id: string, note: string, at?: Date) {
  const n = requireNote(note);
  return runAction(transact, ctx(user, "approve", id, n, at), async (tx) => {
    const c = await load(id);
    if (!OPEN.includes(c.status)) throw new RuleError(`Cannot approve a case that is ${c.status}.`);
    if (c.riskLevel === "high") {
      throw new RuleError("High risk cases need a second approver. Propose approval instead.");
    }
    await tx.kycCase.update({ where: { id }, data: { status: "approved" } });
    return { before: { status: c.status }, after: { status: "approved" }, result: undefined };
  });
}

/** High risk: ask for a second approver. */
export async function proposeCase(user: CurrentUser, id: string, note: string, at?: Date) {
  const n = requireNote(note);
  return runAction(transact, ctx(user, "propose", id, n, at), async (tx) => {
    const c = await load(id);
    if (!OPEN.includes(c.status)) throw new RuleError(`Cannot propose a case that is ${c.status}.`);
    if (c.riskLevel !== "high") {
      throw new RuleError("Low and medium risk cases do not need a second approver.");
    }
    await requestApproval(tx, { app: APP_ID, recordType: RECORD_TYPE, recordId: id, requester: user, note: n });
    await tx.kycCase.update({ where: { id }, data: { status: "pending_approval" } });
    return { before: { status: c.status }, after: { status: "pending_approval", proposedBy: user.id }, result: undefined };
  });
}

export async function secondApproveCase(user: CurrentUser, id: string, note: string, at?: Date) {
  const n = requireNote(note);
  return runAction(transact, ctx(user, "second_approve", id, n, at), async (tx) => {
    const c = await load(id);
    if (c.status !== "pending_approval") throw new RuleError("This case is not waiting for a second approver.");
    const a = await decideApproval(tx, { app: APP_ID, recordId: id, approver: user, decision: "approved", note: n });
    await tx.kycCase.update({ where: { id }, data: { status: "approved" } });
    return {
      before: { status: c.status, proposedBy: a.requesterId },
      after: { status: "approved", proposedBy: a.requesterId, approvedBy: user.id },
      result: undefined,
    };
  });
}

export async function rejectCase(user: CurrentUser, id: string, note: string, at?: Date) {
  const n = requireNote(note);
  return runAction(transact, ctx(user, "reject", id, n, at), async (tx) => {
    const c = await load(id);
    if (c.status === "pending_approval") {
      // Deciding someone's proposal, either way, is the second approver's job.
      assertCan(user, PERMISSION.second_approve);
      await decideApproval(tx, { app: APP_ID, recordId: id, approver: user, decision: "rejected", note: n });
    } else if (!OPEN.includes(c.status)) {
      throw new RuleError(`Cannot reject a case that is ${c.status}.`);
    } else if (c.riskLevel === "high") {
      throw new RuleError("High risk cases cannot be rejected by one person. Propose approval so an approver decides.");
    }
    await tx.kycCase.update({ where: { id }, data: { status: "rejected" } });
    return { before: { status: c.status }, after: { status: "rejected" }, result: undefined };
  });
}

/** Ask the customer for more documents. */
export async function requestInfo(user: CurrentUser, id: string, note: string, at?: Date) {
  const n = requireNote(note);
  return runAction(transact, ctx(user, "request_info", id, n, at), async (tx) => {
    const c = await load(id);
    if (c.status !== "pending") throw new RuleError(`Cannot ask for more documents on a case that is ${c.status}.`);
    await tx.kycCase.update({ where: { id }, data: { status: "needs_info" } });
    return { before: { status: c.status }, after: { status: "needs_info" }, result: undefined };
  });
}

export const ACTIONS: Record<KycAction, (u: CurrentUser, id: string, note: string) => Promise<unknown>> = {
  approve: approveCase,
  reject: rejectCase,
  propose: proposeCase,
  second_approve: secondApproveCase,
  request_info: requestInfo,
};

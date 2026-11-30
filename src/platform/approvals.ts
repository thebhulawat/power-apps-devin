import type { Tx } from "./db";
import { RuleError, type CurrentUser } from "./types";

/** Two-person approval. Call both functions inside runAction() so they are audited. */

export async function requestApproval(
  tx: Tx,
  p: { app: string; recordType: string; recordId: string; requester: CurrentUser; note: string }
) {
  const open = await tx.approvalRequest.findFirst({
    where: { app: p.app, recordId: p.recordId, status: "pending" },
  });
  if (open) throw new RuleError("An approval is already pending for this record.");
  return tx.approvalRequest.create({
    data: {
      app: p.app,
      recordType: p.recordType,
      recordId: p.recordId,
      requesterId: p.requester.id,
      requestNote: p.note,
    },
  });
}

export async function decideApproval(
  tx: Tx,
  p: { app: string; recordId: string; approver: CurrentUser; decision: "approved" | "rejected"; note: string }
) {
  const req = await tx.approvalRequest.findFirst({
    where: { app: p.app, recordId: p.recordId, status: "pending" },
  });
  if (!req) throw new RuleError("No pending approval for this record.");
  if (p.approver.role !== "approver") {
    throw new RuleError("The second approver must have the approver role.");
  }
  if (p.approver.id === req.requesterId) {
    throw new RuleError("The second approver must be a different person from the requester.");
  }
  return tx.approvalRequest.update({
    where: { id: req.id },
    data: {
      status: p.decision,
      approverId: p.approver.id,
      decisionNote: p.note,
      decidedAt: new Date(),
    },
  });
}

export function pendingApproval(tx: Tx, app: string, recordId: string) {
  return tx.approvalRequest.findFirst({ where: { app, recordId, status: "pending" } });
}

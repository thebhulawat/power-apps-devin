import { RuleError, type CurrentUser } from "./types";

/** Two-person approval. Call both functions inside runAction() so they are audited. */

export interface ApprovalRow {
  id: number;
  requesterId: string;
  status: string;
}

/** The app's ApprovalRequest table (see docs/NEW_APP.md for the model to copy). */
export interface ApprovalStore {
  approvalRequest: {
    // Prisma delegates; typed loosely so the SDK does not depend on an app's generated client.
    findFirst(args: { where: Record<string, unknown> }): Promise<ApprovalRow | null>;
    create(args: { data: Record<string, unknown> }): Promise<ApprovalRow>;
    update(args: { where: { id: number }; data: Record<string, unknown> }): Promise<ApprovalRow>;
  };
}

export async function requestApproval(
  tx: ApprovalStore,
  p: { app: string; recordType: string; recordId: string; requester: CurrentUser; note: string }
) {
  const open = await pendingApproval(tx, p.app, p.recordId);
  if (open) throw new RuleError("An approval is already pending for this record.");
  return tx.approvalRequest.create({
    data: { app: p.app, recordType: p.recordType, recordId: p.recordId, requesterId: p.requester.id, requestNote: p.note },
  });
}

export async function decideApproval(
  tx: ApprovalStore,
  p: { app: string; recordId: string; approver: CurrentUser; decision: "approved" | "rejected"; note: string }
) {
  const req = await pendingApproval(tx, p.app, p.recordId);
  if (!req) throw new RuleError("No pending approval for this record.");
  if (p.approver.id === req.requesterId) {
    throw new RuleError("The second approver must be a different person from the requester.");
  }
  return tx.approvalRequest.update({
    where: { id: req.id },
    data: { status: p.decision, approverId: p.approver.id, decisionNote: p.note, decidedAt: new Date() },
  });
}

export function pendingApproval(tx: ApprovalStore, app: string, recordId: string) {
  return tx.approvalRequest.findFirst({ where: { app, recordId, status: "pending" } });
}

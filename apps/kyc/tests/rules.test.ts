import { beforeEach, describe, expect, it } from "vitest";
import { MemoryAuditSink, setAuditSink } from "@platform/sdk/audit";
import { mask, revealField } from "@platform/sdk/sensitive";
import { PermissionError, RuleError } from "@platform/sdk/types";
import { db } from "@/lib/db";
import { SAMPLE_USERS, seedCases } from "@/kyc/seed";
import { approveCase, getCase, listCases, proposeCase, rejectCase, requestInfo, secondApproveCase } from "@/kyc/service";

const { ana, ben, priya, omar, ada } = SAMPLE_USERS;
let audit: MemoryAuditSink;

const LOW = "KYC-2001";
const HIGH = "KYC-2002";
const MEDIUM = "KYC-2003";

const status = async (id: string) => (await db.kycCase.findUniqueOrThrow({ where: { id } })).status;
const reveal = (user: typeof ana, id: string, field: "governmentId" | "dateOfBirth") =>
  revealField({
    user, app: "kyc", recordType: "KycCase", recordId: id, field,
    load: async () => (await db.kycCase.findUnique({ where: { id } }))?.[field] ?? null,
  });

beforeEach(async () => {
  setAuditSink((audit = new MemoryAuditSink()));
  await seedCases();
});

describe("KYC rules", () => {
  it("rule 1: every decision and every request for documents needs a note", async () => {
    await expect(approveCase(ana, LOW, "  ")).rejects.toThrow(/note is required/);
    await expect(rejectCase(ana, LOW, "")).rejects.toThrow(/note is required/);
    await expect(requestInfo(ana, LOW, "")).rejects.toThrow(/note is required/);
    await expect(proposeCase(ana, HIGH, " ")).rejects.toThrow(/note is required/);
    await proposeCase(ana, HIGH, "documents complete");
    await expect(secondApproveCase(omar, HIGH, "")).rejects.toThrow(/note is required/);
    expect(await status(LOW)).toBe("pending");
    expect(await status(HIGH)).toBe("pending_approval");
  });

  it("rule 2: one analyst can approve or reject a low or medium risk case", async () => {
    await approveCase(ana, LOW, "documents verified");
    expect(await status(LOW)).toBe("approved");
    await rejectCase(ben, MEDIUM, "selfie does not match the ID");
    expect(await status(MEDIUM)).toBe("rejected");
    await expect(proposeCase(ana, "KYC-2005", "no need")).rejects.toBeInstanceOf(RuleError);
    await expect(approveCase(ana, LOW, "again")).rejects.toBeInstanceOf(RuleError);
  });

  it("rule 3: a high risk case needs a proposal and a different person with the approver role", async () => {
    await expect(approveCase(ana, HIGH, "looks fine")).rejects.toBeInstanceOf(RuleError);
    await expect(approveCase(priya, HIGH, "approver alone")).rejects.toBeInstanceOf(RuleError);
    await expect(rejectCase(ana, HIGH, "alone")).rejects.toBeInstanceOf(RuleError);
    await expect(secondApproveCase(omar, HIGH, "nothing proposed")).rejects.toBeInstanceOf(RuleError);
    expect(await status(HIGH)).toBe("pending");

    await proposeCase(priya, HIGH, "source of funds verified");
    expect(await status(HIGH)).toBe("pending_approval");
    await expect(secondApproveCase(ana, HIGH, "analyst")).rejects.toBeInstanceOf(PermissionError);
    await expect(secondApproveCase(priya, HIGH, "self sign-off")).rejects.toThrow(/different person/);
    expect(await status(HIGH)).toBe("pending_approval");
    await secondApproveCase(omar, HIGH, "verified");
    expect(await status(HIGH)).toBe("approved");
  });

  it("rule 4: only an approver who is not the proposer can reject a pending proposal", async () => {
    await proposeCase(priya, HIGH, "proposing");
    await expect(rejectCase(ben, HIGH, "not my call")).rejects.toBeInstanceOf(PermissionError);
    await expect(rejectCase(priya, HIGH, "changed my mind")).rejects.toThrow(/different person/);
    expect(await status(HIGH)).toBe("pending_approval");
    await rejectCase(omar, HIGH, "sanctions hit");
    expect(await status(HIGH)).toBe("rejected");
    const proposal = await db.approvalRequest.findFirstOrThrow({ where: { recordId: HIGH } });
    expect(proposal).toMatchObject({ status: "rejected", requesterId: priya.id, approverId: omar.id });
  });

  it("rule 5: an analyst can ask for more documents and the case can still be decided", async () => {
    await requestInfo(ana, LOW, "need a recent proof of address");
    expect(await status(LOW)).toBe("needs_info");
    await expect(requestInfo(ana, LOW, "asking twice")).rejects.toBeInstanceOf(RuleError);
    await approveCase(ben, LOW, "new document verified");
    expect(await status(LOW)).toBe("approved");
    await expect(requestInfo(ana, LOW, "too late")).rejects.toBeInstanceOf(RuleError);

    await requestInfo(ana, HIGH, "need source of funds");
    await expect(approveCase(ana, HIGH, "alone")).rejects.toBeInstanceOf(RuleError);
    await proposeCase(ana, HIGH, "source of funds received");
    expect(await status(HIGH)).toBe("pending_approval");
  });

  it("rule 6: ID number and date of birth are masked; only an approver can reveal them, and it is logged", async () => {
    const c = await db.kycCase.findUniqueOrThrow({ where: { id: LOW } });
    for (const clear of [c.governmentId, c.dateOfBirth]) {
      expect(mask(clear)).not.toContain(clear.slice(0, 2));
      expect(mask(clear)).toBe(mask("anything else"));
    }
    await expect(reveal(ana, LOW, "governmentId")).rejects.toBeInstanceOf(PermissionError);
    await expect(reveal(ada, LOW, "dateOfBirth")).rejects.toBeInstanceOf(PermissionError);
    expect(audit.events).toHaveLength(0);

    expect(await reveal(priya, LOW, "governmentId")).toBe(c.governmentId);
    expect(await reveal(omar, LOW, "dateOfBirth")).toBe(c.dateOfBirth);
    expect(audit.events.map((e) => [e.action, e.actor.id, e.note])).toEqual([
      ["reveal", priya.id, 'Revealed field "governmentId"'],
      ["reveal", omar.id, 'Revealed field "dateOfBirth"'],
    ]);
  });

  it("rule 7: admin can view cases but cannot decide, ask for documents or reveal", async () => {
    expect(await listCases(ada)).toHaveLength(12);
    expect((await getCase(ada, LOW))?.id).toBe(LOW);
    await expect(approveCase(ada, LOW, "admin trying")).rejects.toBeInstanceOf(PermissionError);
    await expect(rejectCase(ada, LOW, "admin trying")).rejects.toBeInstanceOf(PermissionError);
    await expect(requestInfo(ada, LOW, "admin trying")).rejects.toBeInstanceOf(PermissionError);
    await expect(proposeCase(ada, HIGH, "admin trying")).rejects.toBeInstanceOf(PermissionError);
    await proposeCase(ana, HIGH, "proposal");
    await expect(secondApproveCase(ada, HIGH, "admin trying")).rejects.toBeInstanceOf(PermissionError);
    await expect(rejectCase(ada, HIGH, "admin trying")).rejects.toBeInstanceOf(PermissionError);
    expect(await status(LOW)).toBe("pending");
    expect(await status(HIGH)).toBe("pending_approval");
  });
});

describe("platform controls", () => {
  it("a role without the permission gets PermissionError and nothing is written", async () => {
    const noAccess = { ...ana, role: "contractor", permissions: [] };
    await expect(listCases(noAccess)).rejects.toBeInstanceOf(PermissionError);
    await expect(approveCase(noAccess, LOW, "trying")).rejects.toBeInstanceOf(PermissionError);
    await expect(secondApproveCase(ana, HIGH, "analyst as approver")).rejects.toBeInstanceOf(PermissionError);
    expect(await status(LOW)).toBe("pending");
    expect(audit.events).toHaveLength(0);
  });

  it("each action writes exactly one audit event", async () => {
    await approveCase(ana, LOW, "documents verified");
    expect(audit.events).toHaveLength(1);
    await requestInfo(ana, MEDIUM, "need proof of address");
    expect(audit.events).toHaveLength(2);
    await rejectCase(ben, MEDIUM, "document is forged");
    expect(audit.events).toHaveLength(3);
    await proposeCase(ana, HIGH, "source of funds verified");
    expect(audit.events).toHaveLength(4);
    await secondApproveCase(priya, HIGH, "confirmed");
    expect(audit.events).toHaveLength(5);
    await reveal(priya, HIGH, "governmentId");
    expect(audit.events).toHaveLength(6);

    const rows = audit.events;
    expect(rows.map((r) => r.action)).toEqual(["approve", "request_info", "reject", "propose", "second_approve", "reveal"]);
    expect(rows.every((r) => r.app === "kyc" && r.recordType === "KycCase")).toBe(true);
    expect(rows[0]).toMatchObject({ actor: ana, recordId: LOW, note: "documents verified" });
    expect(rows[0].before).toEqual({ status: "pending" });
    expect(rows[0].after).toEqual({ status: "approved" });
    expect(rows[2].before).toEqual({ status: "needs_info" });
    expect(rows[4].after).toEqual({ status: "approved", proposedBy: ana.id, approvedBy: priya.id });
    expect(JSON.stringify(rows)).not.toMatch(/TEST-/);
  });

  it("a refused action writes no audit event", async () => {
    await expect(approveCase(ana, HIGH, "alone")).rejects.toBeInstanceOf(RuleError);
    expect(audit.events).toHaveLength(0);
  });

  it("a change is rolled back when the audit service refuses the event", async () => {
    setAuditSink({
      write: async () => {
        throw new Error("audit down");
      },
      history: async () => [],
    });
    await expect(approveCase(ana, LOW, "ok")).rejects.toThrow(/audit down/);
    expect(await status(LOW)).toBe("pending");
  });
});

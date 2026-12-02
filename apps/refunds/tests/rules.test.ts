import { beforeEach, describe, expect, it } from "vitest";
import { MemoryAuditSink, setAuditSink } from "@platform/sdk/audit";
import { revealField } from "@platform/sdk/sensitive";
import { PermissionError, RuleError } from "@platform/sdk/types";
import { db } from "@/lib/db";
import { SAMPLE_USERS, seedRefunds } from "@/refunds/seed";
import { approveRefund, proposeRefund, rejectRefund, secondApproveRefund } from "@/refunds/service";

const { ana, priya, omar, ada } = SAMPLE_USERS;
let audit: MemoryAuditSink;

const SMALL = "RF-1001"; // $200
const BIG = "RF-1002"; // $900

const status = async (id: string) => (await db.refund.findUniqueOrThrow({ where: { id } })).status;

beforeEach(async () => {
  setAuditSink((audit = new MemoryAuditSink()));
  await seedRefunds();
});

describe("refund rules", () => {
  it("analyst cannot approve over the threshold alone", async () => {
    await expect(approveRefund(ana, BIG, "looks fine")).rejects.toBeInstanceOf(RuleError);
    expect(await status(BIG)).toBe("pending");
    await proposeRefund(ana, BIG, "double charge confirmed");
    expect(await status(BIG)).toBe("pending_approval");
    await expect(secondApproveRefund(ana, BIG, "me again")).rejects.toBeInstanceOf(PermissionError);
    await expect(rejectRefund(SAMPLE_USERS.ben, BIG, "not my call")).rejects.toBeInstanceOf(PermissionError);
    expect(await status(BIG)).toBe("pending_approval");
  });

  it("requester cannot be the second approver", async () => {
    await proposeRefund(priya, BIG, "proposing");
    await expect(secondApproveRefund(priya, BIG, "self sign-off")).rejects.toThrow(/different person/);
    expect(await status(BIG)).toBe("pending_approval");
    await secondApproveRefund(omar, BIG, "verified");
    expect(await status(BIG)).toBe("approved");
  });

  it("server refuses a user whose session lacks the permission", async () => {
    await expect(approveRefund(ada, SMALL, "admin trying")).rejects.toBeInstanceOf(PermissionError);
    await expect(
      revealField({ user: ana, app: "refunds", recordType: "Refund", recordId: SMALL, field: "customerEmail", load: async () => "x" })
    ).rejects.toBeInstanceOf(PermissionError);
    expect(await status(SMALL)).toBe("pending");
    expect(audit.events).toHaveLength(0);
  });

  it("every action and reveal sends an audit event", async () => {
    await approveRefund(ana, SMALL, "damaged item photo attached");
    await proposeRefund(ana, BIG, "double charge");
    await secondApproveRefund(priya, BIG, "confirmed");
    await rejectRefund(ana, "RF-1003", "outside policy");
    await revealField({
      user: priya, app: "refunds", recordType: "Refund", recordId: BIG, field: "customerEmail",
      load: async () => (await db.refund.findUnique({ where: { id: BIG } }))?.customerEmail ?? null,
    });
    const rows = audit.events;
    expect(rows.map((r) => r.action)).toEqual(["approve", "propose", "second_approve", "reject", "reveal"]);
    expect(rows[0]).toMatchObject({ actor: ana, recordId: SMALL, note: "damaged item photo attached" });
    expect(rows[0].before).toEqual({ status: "pending" });
    expect(rows[0].after).toEqual({ status: "approved" });
  });

  it("a note is required", async () => {
    await expect(approveRefund(ana, SMALL, "  ")).rejects.toThrow(/note is required/);
  });

  it("a change is rolled back when the audit service refuses the event", async () => {
    setAuditSink({
      write: async () => {
        throw new Error("audit down");
      },
      history: async () => [],
    });
    await expect(approveRefund(ana, SMALL, "ok")).rejects.toThrow(/audit down/);
    expect(await status(SMALL)).toBe("pending");
  });
});

import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/platform/db";
import { installAuditTriggers } from "@/platform/audit";
import { revealField } from "@/platform/sensitive";
import { seedUsers, SEED_USERS } from "@/platform/users";
import { PermissionError, RuleError, type CurrentUser } from "@/platform/types";
import { seedRefunds } from "@/apps/refunds/seed";
import { approveRefund, proposeRefund, rejectRefund, secondApproveRefund } from "@/apps/refunds/service";

const user = (id: string) => SEED_USERS.find((u) => u.id === id) as CurrentUser;
const ana = user("u-ana");
const priya = user("u-priya");
const omar = user("u-omar");
const ada = user("u-ada");

const SMALL = "RF-1001"; // $200
const BIG = "RF-1002"; // $900

const status = async (id: string) => (await db.refund.findUniqueOrThrow({ where: { id } })).status;
const auditCount = () => db.auditLog.count();

beforeAll(async () => {
  await installAuditTriggers();
  await seedUsers();
});
beforeEach(async () => {
  await db.approvalRequest.deleteMany();
  await seedRefunds();
});

describe("refund rules", () => {
  it("analyst cannot approve over the threshold alone", async () => {
    await expect(approveRefund(ana, BIG, "looks fine")).rejects.toBeInstanceOf(RuleError);
    expect(await status(BIG)).toBe("pending");
    await proposeRefund(ana, BIG, "double charge confirmed");
    expect(await status(BIG)).toBe("pending_approval");
    await expect(secondApproveRefund(ana, BIG, "me again")).rejects.toBeInstanceOf(PermissionError);
    expect(await status(BIG)).toBe("pending_approval");
  });

  it("requester cannot be the second approver", async () => {
    await proposeRefund(priya, BIG, "proposing");
    await expect(secondApproveRefund(priya, BIG, "self sign-off")).rejects.toThrow(/different person/);
    expect(await status(BIG)).toBe("pending_approval");
    await secondApproveRefund(omar, BIG, "verified");
    expect(await status(BIG)).toBe("approved");
  });

  it("server refuses a role without permission", async () => {
    const before = await auditCount();
    await expect(approveRefund(ada, SMALL, "admin trying")).rejects.toBeInstanceOf(PermissionError);
    await expect(
      revealField({ user: ana, app: "refunds", recordType: "Refund", recordId: SMALL, field: "customerEmail", load: async () => "x" })
    ).rejects.toBeInstanceOf(PermissionError);
    expect(await status(SMALL)).toBe("pending");
    expect(await auditCount()).toBe(before);
  });

  it("every action and reveal writes an audit row", async () => {
    const start = await auditCount();
    await approveRefund(ana, SMALL, "damaged item photo attached");
    await proposeRefund(ana, BIG, "double charge");
    await secondApproveRefund(priya, BIG, "confirmed");
    await rejectRefund(ana, "RF-1003", "outside policy");
    await revealField({
      user: priya, app: "refunds", recordType: "Refund", recordId: BIG, field: "customerEmail",
      load: async () => (await db.refund.findUnique({ where: { id: BIG } }))?.customerEmail ?? null,
    });
    const rows = await db.auditLog.findMany({ where: { id: { gt: 0 } }, orderBy: { id: "asc" }, skip: start });
    expect(rows.map((r) => r.action)).toEqual(["approve", "propose", "second_approve", "reject", "reveal"]);
    expect(rows[0]).toMatchObject({ actorId: "u-ana", recordId: SMALL, note: "damaged item photo attached" });
    expect(JSON.parse(rows[0].before!)).toEqual({ status: "pending" });
    expect(JSON.parse(rows[0].after!)).toEqual({ status: "approved" });
  });

  it("a note is required", async () => {
    await expect(approveRefund(ana, SMALL, "  ")).rejects.toThrow(/note is required/);
  });

  it("audit log cannot be updated or deleted", async () => {
    await approveRefund(ana, SMALL, "ok");
    const row = await db.auditLog.findFirstOrThrow();
    await expect(db.auditLog.update({ where: { id: row.id }, data: { note: "tampered" } })).rejects.toThrow();
    await expect(db.auditLog.delete({ where: { id: row.id } })).rejects.toThrow();
  });
});

import { beforeAll, describe, expect, it } from "vitest";
import { GET, POST } from "@/app/api/audit/route";
import { mintAppToken, verifyAppToken } from "@/lib/app-tokens";
import { installAuditTriggers } from "@/lib/audit";
import { db } from "@/lib/db";

const event = (app: string) => ({
  actor: { id: "u1", name: "Ana Analyst", role: "analyst" },
  app,
  action: "approve",
  recordType: "Refund",
  recordId: "RF-1",
  note: "ok",
  before: { status: "pending" },
  after: { status: "approved" },
  at: "2001-01-01T00:00:00Z",
});
const post = (body: unknown, token?: string) =>
  POST(new Request("http://x/api/audit", {
    method: "POST",
    body: JSON.stringify(body),
    headers: token ? { authorization: `Bearer ${token}` } : {},
  }));

beforeAll(installAuditTriggers);

describe("audit API", () => {
  it("rejects a missing or forged app token", async () => {
    expect((await post(event("refunds"))).status).toBe(401);
    expect((await post(event("refunds"), "refunds.forged")).status).toBe(401);
    expect(verifyAppToken(`Bearer ${mintAppToken("refunds", "other-secret")}`)).toBeNull();
  });

  it("an app cannot write or read events for another app", async () => {
    const payroll = mintAppToken("payroll");
    expect((await post(event("refunds"), payroll)).status).toBe(403);
    const res = await GET(new Request("http://x/api/audit?app=refunds&recordId=RF-1", { headers: { authorization: `Bearer ${payroll}` } }));
    expect(res.status).toBe(403);
  });

  it("stores a valid event, stamps the time itself, and returns it in the record history", async () => {
    const token = mintAppToken("refunds");
    expect((await post(event("refunds"), token)).status).toBe(201);
    expect((await post({ app: "refunds" }, token)).status).toBe(400);
    const res = await GET(new Request("http://x/api/audit?app=refunds&recordId=RF-1", { headers: { authorization: `Bearer ${token}` } }));
    const { rows } = await res.json();
    expect(rows.at(-1)).toMatchObject({ actorId: "u1", action: "approve", note: "ok" });
    expect(new Date(rows.at(-1).at).getFullYear()).toBeGreaterThan(2020);
  });

  it("audit rows cannot be updated or deleted", async () => {
    const row = await db.auditLog.findFirstOrThrow();
    await expect(db.auditLog.update({ where: { id: row.id }, data: { note: "tampered" } })).rejects.toThrow();
    await expect(db.auditLog.delete({ where: { id: row.id } })).rejects.toThrow();
  });
});

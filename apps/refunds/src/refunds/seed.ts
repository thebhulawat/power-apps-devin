import { MemoryAuditSink, setAuditSink } from "@platform/sdk/audit";
import { revealField } from "@platform/sdk/sensitive";
import type { CurrentUser } from "@platform/sdk/types";
import { db } from "@/lib/db";
import { APP_ID, approveRefund, proposeRefund, RECORD_TYPE, rejectRefund, secondApproveRefund } from "./service";

const GRANTS: Record<string, string[]> = {
  analyst: ["refunds:view", "refunds:approve", "refunds:reject", "refunds:propose"],
  approver: ["refunds:view", "refunds:approve", "refunds:reject", "refunds:propose", "refunds:second_approve", "refunds:reveal"],
  admin: ["refunds:view", "refunds:reveal"],
};
const person = (id: string, name: string, role: string): CurrentUser => ({
  id: `seed-${id}`, name, email: `${id}@example.com`, role, permissions: GRANTS[role],
});
/** Stand-ins for the demo people, used by the seed and the tests. Real users come from WorkOS. */
export const SAMPLE_USERS = {
  ana: person("ana", "Ana Analyst", "analyst"),
  ben: person("ben", "Ben Analyst", "analyst"),
  priya: person("priya", "Priya Approver", "approver"),
  omar: person("omar", "Omar Approver", "approver"),
  ada: person("ada", "Ada Admin", "admin"),
};

const rows: [string, string, number, string][] = [
  ["Maya Patel", "maya.patel@example.test", 200, "Item arrived damaged"],
  ["Liam O'Brien", "liam.obrien@example.test", 900, "Charged twice for the same order"],
  ["Sofia Rossi", "sofia.rossi@example.test", 49.99, "Late delivery"],
  ["Noah Kim", "noah.kim@example.test", 1250, "Service not provided"],
  ["Emma Dubois", "emma.dubois@example.test", 500, "Wrong item shipped"],
  ["Lucas Silva", "lucas.silva@example.test", 500.01, "Subscription cancelled within trial"],
  ["Olivia Chen", "olivia.chen@example.test", 75.5, "Duplicate charge"],
  ["Ethan Müller", "ethan.muller@example.test", 3200, "Fraudulent transaction reported"],
  ["Ava Johnson", "ava.johnson@example.test", 320, "Product not as described"],
  ["Mateo García", "mateo.garcia@example.test", 15, "Shipping fee refund"],
  ["Zoe Nakamura", "zoe.nakamura@example.test", 640, "Order cancelled before dispatch"],
  ["Arjun Mehta", "arjun.mehta@example.test", 129.99, "Item arrived damaged"],
  ["Hannah Schmidt", "hannah.schmidt@example.test", 2100, "Billing error on annual plan"],
  ["Diego Fernández", "diego.fernandez@example.test", 410, "Late delivery"],
  ["Chloe Martin", "chloe.martin@example.test", 780, "Wrong item shipped"],
];

export async function seedRefunds() {
  await db.approvalRequest.deleteMany();
  await db.refund.deleteMany();
  const base = new Date("2026-11-01T12:00:00Z").getTime();
  for (let i = 0; i < rows.length; i++) {
    const [customerName, customerEmail, amount, reason] = rows[i];
    await db.refund.create({
      data: {
        id: `RF-${1001 + i}`,
        customerName,
        customerEmail,
        orderId: `ORD-${58200 + i * 37}`,
        purchaseDate: new Date(base - (i + 3) * 86400000 * 2),
        amountCents: Math.round(amount * 100),
        reason,
        createdAt: new Date(base + (rows.length - i) * 3600000),
      },
    });
  }
}

/**
 * Sample history for the demo. Every step runs through the same rule-checked
 * service functions the UI uses, with a backdated timestamp. The audit events
 * are captured in memory and returned; the platform's seed imports them.
 * RF-1001 ($200) and RF-1002 ($900) are left pending for a live walkthrough.
 */
export async function seedRefundHistory() {
  const sink = new MemoryAuditSink();
  setAuditSink(sink);
  const u = (id: keyof typeof SAMPLE_USERS) => SAMPLE_USERS[id];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const at = (daysAgo: number, hhmm: string) => {
    const [h, m] = hhmm.split(":").map(Number);
    return new Date(today.getTime() - daysAgo * 86400000 + (h * 60 + m) * 60000);
  };
  const reveal = (who: keyof typeof SAMPLE_USERS, id: string, when: Date) =>
    revealField({
      user: u(who), app: APP_ID, recordType: RECORD_TYPE, recordId: id, field: "customerEmail", at: when,
      load: async () => (await db.refund.findUnique({ where: { id } }))?.customerEmail ?? null,
    });

  await approveRefund(u("ana"), "RF-1003", "Carrier tracking confirms delivery was 9 days late", at(6, "09:10"));
  await proposeRefund(u("ana"), "RF-1004", "Service outage on the customer's account confirmed by ops", at(6, "09:25"));
  await reveal("omar", "RF-1004", at(6, "11:44"));
  await secondApproveRefund(u("omar"), "RF-1004", "Outage ticket OPS-4412 matches the order dates; approved", at(6, "11:52"));

  await rejectRefund(u("ben"), "RF-1007", "Only one charge found at the processor; no duplicate", at(5, "10:12"));
  await approveRefund(u("ben"), "RF-1009", "Customer photos show the item differs from the listing", at(5, "10:30"));

  await proposeRefund(u("priya"), "RF-1013", "Annual plan appears billed twice in the finance export", at(4, "14:08"));
  await reveal("omar", "RF-1013", at(4, "16:20"));
  await rejectRefund(u("omar"), "RF-1013", "Second charge was already reversed on Nov 12; no refund due", at(4, "16:31"));

  await reveal("ada", "RF-1008", at(3, "09:20"));

  await proposeRefund(u("ben"), "RF-1008", "Customer filed a fraud report; card issuer confirms the dispute", at(2, "13:00"));
  await approveRefund(u("ana"), "RF-1010", "Shipping fee was charged in error on a free-shipping order", at(2, "13:20"));

  await approveRefund(u("priya"), "RF-1012", "Damage confirmed by the warehouse return scan", at(1, "15:45"));
  return sink.events;
}

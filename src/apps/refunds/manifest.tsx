import { notFound } from "next/navigation";
import { ReceiptText } from "lucide-react";
import { pendingApproval } from "@/platform/approvals";
import { db } from "@/platform/db";
import { can } from "@/platform/permissions";
import type { AppManifest, StatusDef } from "@/platform/registry";
import { canReveal, mask } from "@/platform/sensitive";
import { ActionPanel, type PanelAction } from "@/platform/ui/action-panel";
import { DetailView } from "@/platform/ui/detail-view";
import { RecordList } from "@/platform/ui/record-list";
import { SensitiveField } from "@/platform/ui/sensitive-field";
import { runRefundAction } from "./actions";
import { APP_ID, getRefund, listRefunds, RECORD_TYPE, THRESHOLD_CENTS } from "./service";

const statuses: StatusDef[] = [
  { value: "pending", label: "Pending", tone: "warning" },
  { value: "pending_approval", label: "Needs 2nd approver", tone: "info" },
  { value: "approved", label: "Approved", tone: "success" },
  { value: "rejected", label: "Rejected", tone: "danger" },
];

const usd = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
const day = (d: Date) => d.toISOString().slice(0, 10);

export const refundsApp: AppManifest = {
  id: APP_ID,
  name: "Refunds",
  description: "Review customer refunds. Over $500 needs a second approver.",
  icon: ReceiptText,
  viewPermission: "refunds:view",
  statuses,
  sensitiveFields: {
    customerEmail: {
      recordType: RECORD_TYPE,
      load: async (id) => (await db.refund.findUnique({ where: { id } }))?.customerEmail ?? null,
    },
  },

  async ListPage({ user }) {
    const refunds = await listRefunds(user);
    return (
      <RecordList
        title="Refunds"
        description="Refunds over $500 need a second approver. Customer emails are masked."
        basePath={`/apps/${APP_ID}`}
        statuses={statuses}
        columns={[
          { key: "customer", label: "Customer" },
          { key: "email", label: "Email" },
          { key: "order", label: "Order" },
          { key: "purchased", label: "Purchased" },
          { key: "reason", label: "Reason" },
          { key: "amount", label: "Amount", align: "right" },
        ]}
        rows={refunds.map((r) => ({
          id: r.id,
          status: r.status,
          cells: {
            customer: r.customerName,
            email: mask(r.customerEmail, "email"),
            order: r.orderId,
            purchased: day(r.purchaseDate),
            reason: r.reason,
            amount: usd(r.amountCents),
          },
        }))}
      />
    );
  },

  async DetailPage({ user, recordId }) {
    const r = await getRefund(user, recordId);
    if (!r) notFound();
    const over = r.amountCents > THRESHOLD_CENTS;
    const actions: PanelAction[] = [];
    let hint: string | undefined;
    if (r.status === "pending") {
      if (!over && can(user.role, "refunds:approve")) actions.push({ id: "approve", label: "Approve" });
      if (over && can(user.role, "refunds:propose")) {
        actions.push({ id: "propose", label: "Propose approval" });
        hint = "Over $500: approval needs a second approver.";
      }
      if (can(user.role, "refunds:reject")) actions.push({ id: "reject", label: "Reject", tone: "danger" });
    } else if (r.status === "pending_approval") {
      hint = "Waiting for a second approver (approver role, not the proposer).";
      const proposal = await pendingApproval(db, APP_ID, r.id);
      if (proposal?.requesterId === user.id) {
        hint = "You proposed this refund. A different approver must decide it.";
      } else if (can(user.role, "refunds:second_approve")) {
        actions.push({ id: "second_approve", label: "Approve (2nd approver)" });
        actions.push({ id: "reject", label: "Reject", tone: "danger" });
      }
    }
    return (
      <DetailView
        appId={APP_ID}
        appName="Refunds"
        recordId={r.id}
        title={`${r.customerName} · ${usd(r.amountCents)}`}
        status={r.status}
        statuses={statuses}
        fields={[
          { label: "Customer", value: r.customerName },
          {
            label: "Email",
            value: (
              <SensitiveField appId={APP_ID} recordId={r.id} field="customerEmail" masked={mask(r.customerEmail, "email")} canReveal={canReveal(user, APP_ID)} />
            ),
          },
          { label: "Order ID", value: r.orderId },
          { label: "Purchase date", value: day(r.purchaseDate) },
          { label: "Amount", value: usd(r.amountCents) },
          { label: "Reason", value: r.reason },
        ]}
        actionPanel={<ActionPanel actions={actions} hint={hint} run={runRefundAction.bind(null, r.id)} />}
      />
    );
  },
};

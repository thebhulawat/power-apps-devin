import { notFound } from "next/navigation";
import { pendingApproval } from "@platform/sdk/approvals";
import { can } from "@platform/sdk/permissions";
import { canReveal, mask } from "@platform/sdk/sensitive";
import type { CurrentUser, StatusDef } from "@platform/sdk/types";
import { ActionPanel, type PanelAction } from "@platform/sdk/ui/action-panel";
import { DetailView } from "@platform/sdk/ui/detail-view";
import { RecordList } from "@platform/sdk/ui/record-list";
import { SensitiveField } from "@platform/sdk/ui/sensitive-field";
import { db } from "@/lib/db";
import { revealCustomerEmail, runRefundAction } from "./actions";
import { APP_ID, getRefund, listRefunds, THRESHOLD_CENTS } from "./service";

const statuses: StatusDef[] = [
  { value: "pending", label: "Pending", tone: "warning" },
  { value: "pending_approval", label: "Needs 2nd approver", tone: "info" },
  { value: "approved", label: "Approved", tone: "success" },
  { value: "rejected", label: "Rejected", tone: "danger" },
];

const usd = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
const day = (d: Date) => d.toISOString().slice(0, 10);

export async function RefundList({ user }: { user: CurrentUser }) {
  const refunds = await listRefunds(user);
  return (
    <RecordList
      title="Refunds"
      description="Refunds over $500 need a second approver. Customer emails are masked."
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
}

export async function RefundDetail({ user, recordId }: { user: CurrentUser; recordId: string }) {
  const r = await getRefund(user, recordId);
  if (!r) notFound();
  const over = r.amountCents > THRESHOLD_CENTS;
  const actions: PanelAction[] = [];
  let hint: string | undefined;
  if (r.status === "pending") {
    if (!over && can(user, "refunds:approve")) actions.push({ id: "approve", label: "Approve" });
    if (over && can(user, "refunds:propose")) {
      actions.push({ id: "propose", label: "Propose approval" });
      hint = "Over $500: approval needs a second approver.";
    }
    if (can(user, "refunds:reject")) actions.push({ id: "reject", label: "Reject", tone: "danger" });
  } else if (r.status === "pending_approval") {
    hint = "Waiting for a second approver (approver role, not the proposer).";
    const proposal = await pendingApproval(db, APP_ID, r.id);
    if (proposal?.requesterId === user.id) {
      hint = "You proposed this refund. A different approver must decide it.";
    } else if (can(user, "refunds:second_approve")) {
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
            <SensitiveField reveal={revealCustomerEmail.bind(null, r.id)} masked={mask(r.customerEmail, "email")} canReveal={canReveal(user, APP_ID)} />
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
}

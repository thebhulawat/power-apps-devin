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
import { revealDateOfBirth, revealGovernmentId, runCaseAction } from "./actions";
import { APP_ID, getCase, listCases } from "./service";

const statuses: StatusDef[] = [
  { value: "pending", label: "Pending", tone: "warning" },
  { value: "needs_info", label: "Needs info", tone: "neutral" },
  { value: "pending_approval", label: "Needs 2nd approver", tone: "info" },
  { value: "approved", label: "Approved", tone: "success" },
  { value: "rejected", label: "Rejected", tone: "danger" },
];

const RISK: Record<string, string> = { low: "Low", medium: "Medium", high: "High" };

export async function CaseList({ user }: { user: CurrentUser }) {
  const cases = await listCases(user);
  return (
    <RecordList
      title="KYC review"
      description="High risk cases need a second approver. ID numbers and dates of birth are masked."
      statuses={statuses}
      columns={[
        { key: "customer", label: "Customer" },
        { key: "governmentId", label: "ID number" },
        { key: "dateOfBirth", label: "Date of birth" },
        { key: "country", label: "Country" },
        { key: "risk", label: "Risk" },
      ]}
      rows={cases.map((c) => ({
        id: c.id,
        status: c.status,
        cells: {
          customer: c.customerName,
          governmentId: mask(c.governmentId),
          dateOfBirth: mask(c.dateOfBirth),
          country: c.country,
          risk: RISK[c.riskLevel] ?? c.riskLevel,
        },
      }))}
    />
  );
}

export async function CaseDetail({ user, recordId }: { user: CurrentUser; recordId: string }) {
  const c = await getCase(user, recordId);
  if (!c) notFound();
  const high = c.riskLevel === "high";
  const actions: PanelAction[] = [];
  let hint: string | undefined;
  if (c.status === "pending" || c.status === "needs_info") {
    if (!high && can(user, "kyc:approve")) actions.push({ id: "approve", label: "Approve" });
    if (high && can(user, "kyc:propose")) actions.push({ id: "propose", label: "Propose approval" });
    if (c.status === "pending" && can(user, "kyc:request_info")) actions.push({ id: "request_info", label: "Ask for documents" });
    if (!high && can(user, "kyc:reject")) actions.push({ id: "reject", label: "Reject", tone: "danger" });
    if (high) hint = "High risk: approval is proposed, then decided by a second approver.";
  } else if (c.status === "pending_approval") {
    hint = "Waiting for a second approver (approver role, not the proposer).";
    const proposal = await pendingApproval(db, APP_ID, c.id);
    if (proposal?.requesterId === user.id) {
      hint = "You proposed this case. A different approver must decide it.";
    } else if (can(user, "kyc:second_approve")) {
      actions.push({ id: "second_approve", label: "Approve (2nd approver)" });
      if (can(user, "kyc:reject")) actions.push({ id: "reject", label: "Reject", tone: "danger" });
    }
  }
  const reveal = canReveal(user, APP_ID);
  return (
    <DetailView
      appId={APP_ID}
      appName="KYC review"
      recordId={c.id}
      title={`${c.customerName} · ${RISK[c.riskLevel] ?? c.riskLevel} risk`}
      status={c.status}
      statuses={statuses}
      fields={[
        { label: "Customer", value: c.customerName },
        {
          label: "ID number",
          value: <SensitiveField reveal={revealGovernmentId.bind(null, c.id)} masked={mask(c.governmentId)} canReveal={reveal} />,
        },
        {
          label: "Date of birth",
          value: <SensitiveField reveal={revealDateOfBirth.bind(null, c.id)} masked={mask(c.dateOfBirth)} canReveal={reveal} />,
        },
        { label: "Country", value: c.country },
        { label: "Risk level", value: RISK[c.riskLevel] ?? c.riskLevel },
      ]}
      actionPanel={<ActionPanel actions={actions} hint={hint} run={runCaseAction.bind(null, c.id)} />}
    />
  );
}

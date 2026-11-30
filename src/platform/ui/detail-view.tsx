import Link from "next/link";
import type { ReactNode } from "react";
import type { StatusDef } from "../registry";
import { HistoryTimeline } from "./history-timeline";
import { StatusBadge } from "./status-badge";

/** Detail layout: fields on the left, action panel + history timeline on the right. */
export function DetailView(p: {
  appId: string;
  appName: string;
  recordId: string;
  status: string;
  statuses: StatusDef[];
  fields: { label: string; value: ReactNode }[];
  actionPanel: ReactNode;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link href={`/apps/${p.appId}`} className="text-sm text-blue-700 hover:underline">← {p.appName}</Link>
        <h1 className="text-xl font-semibold">{p.recordId}</h1>
        <StatusBadge status={p.status} statuses={p.statuses} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <dl className="h-fit rounded-lg border bg-white p-4 text-sm">
          {p.fields.map((f) => (
            <div key={f.label} className="flex justify-between gap-4 border-b py-2 last:border-0">
              <dt className="text-slate-500">{f.label}</dt>
              <dd className="text-right">{f.value}</dd>
            </div>
          ))}
        </dl>
        <div className="space-y-4">
          {p.actionPanel}
          <HistoryTimeline app={p.appId} recordId={p.recordId} />
        </div>
      </div>
    </div>
  );
}

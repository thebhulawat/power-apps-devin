import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import type { StatusDef } from "../types";
import { HistoryTimeline } from "./history-timeline";
import { enter } from "./motion";
import { StatusBadge } from "./status-badge";

/** Detail layout: fields on the left, action panel + history timeline on the right. */
export function DetailView(p: {
  appId: string;
  appName: string;
  recordId: string;
  title?: string;
  status: string;
  statuses: StatusDef[];
  fields: { label: string; value: ReactNode }[];
  actionPanel: ReactNode;
}) {
  return (
    <div className="space-y-5">
      <div {...enter(0)}>
        <nav className="flex items-center gap-1 text-sm text-muted-foreground">
          <a href={`${process.env.PLATFORM_URL ?? ""}/`} className="transition-colors hover:text-foreground">Apps</a>
          <ChevronRight className="size-3.5" />
          <Link href="/" className="transition-colors hover:text-foreground">{p.appName}</Link>
          <ChevronRight className="size-3.5" />
          <span className="text-foreground">{p.recordId}</span>
        </nav>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{p.recordId}</h1>
          <StatusBadge status={p.status} statuses={p.statuses} />
          {p.title && <span className="text-sm text-muted-foreground">{p.title}</span>}
        </div>
      </div>
      <div className="grid items-start gap-5 md:grid-cols-5">
        <div {...enter(1, 80)} className={`${enter(1).className} md:col-span-2`}>
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y text-sm">
                {p.fields.map((f) => (
                  <div key={f.label} className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                    <dt className="text-muted-foreground">{f.label}</dt>
                    <dd className="text-right font-medium">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
        </div>
        <div className="space-y-5 md:col-span-3">
          <div {...enter(2, 80)}>{p.actionPanel}</div>
          <div {...enter(3, 80)}>
            <HistoryTimeline app={p.appId} recordId={p.recordId} />
          </div>
        </div>
      </div>
    </div>
  );
}

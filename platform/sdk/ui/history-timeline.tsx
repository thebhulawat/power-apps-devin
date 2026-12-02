import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { cn } from "../lib/utils";
import { auditSink } from "../audit";
import { describeChange, formatWhen } from "./format";
import { enter, initials, ROLE_STYLE } from "./motion";

/** Record history, read straight from the audit log. */
export async function HistoryTimeline({ app, recordId }: { app: string; recordId: string }) {
  const rows = await auditSink().history(app, recordId);
  return (
    <Card>
      <CardHeader>
        <CardTitle>History</CardTitle>
      </CardHeader>
      <CardContent>
        {rows.length === 0 && <p className="text-sm text-muted-foreground">No activity yet.</p>}
        <ol className="space-y-5">
          {rows.map((r, i) => {
            const e = enter(i, 80);
            const change = describeChange(r.before, r.after);
            return (
              <li key={r.id} style={e.style} className={cn(e.className, "relative flex gap-3 text-sm")}>
                {i < rows.length - 1 && <span className="absolute top-8 -bottom-5 left-[13px] w-px bg-border" />}
                <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-[10px] font-semibold", ROLE_STYLE[r.actorRole])}>
                  {initials(r.actorName)}
                </span>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-x-2">
                    <span className="font-medium">{r.actorName}</span>
                    <span className="text-xs text-muted-foreground">{r.actorRole}</span>
                    <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs">{r.action}</span>
                  </div>
                  {r.note && <div className="text-foreground/80">“{r.note}”</div>}
                  {change && <div className="text-xs text-muted-foreground">{change}</div>}
                  <div className="text-xs text-muted-foreground/70">{formatWhen(new Date(r.at))}</div>
                </div>
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}

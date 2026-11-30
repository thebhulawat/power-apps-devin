import { recordHistory } from "../audit";

const fmt = (d: Date) => d.toISOString().replace("T", " ").slice(0, 19) + " UTC";

function change(before: string | null, after: string | null) {
  if (!before && !after) return null;
  const b = before ? JSON.parse(before) : {};
  const a = after ? JSON.parse(after) : {};
  return [...new Set([...Object.keys(b), ...Object.keys(a)])]
    .filter((k) => b[k] !== a[k])
    .map((k) => `${k}: ${b[k] ?? "-"} → ${a[k] ?? "-"}`)
    .join(", ");
}

/** Record history, read straight from the audit log. */
export async function HistoryTimeline({ app, recordId }: { app: string; recordId: string }) {
  const rows = await recordHistory(app, recordId);
  return (
    <div className="rounded-lg border bg-white p-4">
      <h2 className="mb-3 font-semibold">History</h2>
      {rows.length === 0 && <p className="text-sm text-slate-500">No activity yet.</p>}
      <ol className="space-y-3 border-l pl-4">
        {rows.map((r) => (
          <li key={r.id} className="relative text-sm">
            <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-slate-400" />
            <div>
              <span className="font-medium">{r.actorName}</span>{" "}
              <span className="text-slate-500">({r.actorRole})</span>{" "}
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">{r.action}</span>
            </div>
            {r.note && <div className="text-slate-700">“{r.note}”</div>}
            {change(r.before, r.after) && <div className="text-xs text-slate-500">{change(r.before, r.after)}</div>}
            <div className="text-xs text-slate-400">{fmt(r.at)}</div>
          </li>
        ))}
      </ol>
    </div>
  );
}

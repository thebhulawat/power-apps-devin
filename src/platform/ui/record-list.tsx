"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { StatusDef } from "../registry";
import { StatusBadge, TONE } from "./status-badge";

export interface ListColumn {
  key: string;
  label: string;
  align?: "right";
}
export interface ListRow {
  id: string;
  status: string;
  cells: Record<string, string>;
}

/** Counts per status (header bar) + status filter chips + search + table. */
export function RecordList(p: { title: string; basePath: string; statuses: StatusDef[]; columns: ListColumn[]; rows: ListRow[] }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const r of p.rows) c[r.status] = (c[r.status] ?? 0) + 1;
    return c;
  }, [p.rows]);
  const rows = p.rows.filter(
    (r) =>
      (!status || r.status === status) &&
      (!q || [r.id, ...Object.values(r.cells)].join(" ").toLowerCase().includes(q.toLowerCase()))
  );
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-semibold">{p.title}</h1>
        <div className="ml-auto flex gap-2" data-testid="status-counts">
          {p.statuses.map((s) => (
            <div key={s.value} className={`rounded-md border px-3 py-1 text-center ${TONE[s.tone]}`}>
              <div className="text-lg font-semibold leading-tight">{counts[s.value] ?? 0}</div>
              <div className="text-[11px]">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          className="w-64 rounded-md border px-3 py-1.5 text-sm"
          placeholder="Search..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button onClick={() => setStatus(null)} className={`rounded-full border px-3 py-1 text-xs ${status === null ? "bg-slate-900 text-white" : "bg-white"}`}>
          All ({p.rows.length})
        </button>
        {p.statuses.map((s) => (
          <button
            key={s.value}
            onClick={() => setStatus(status === s.value ? null : s.value)}
            className={`rounded-full border px-3 py-1 text-xs ${status === s.value ? "bg-slate-900 text-white" : "bg-white"}`}
          >
            {s.label} ({counts[s.value] ?? 0})
          </button>
        ))}
      </div>
      <div className="overflow-hidden rounded-lg border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">ID</th>
              {p.columns.map((c) => (
                <th key={c.key} className={`px-3 py-2 ${c.align === "right" ? "text-right" : ""}`}>{c.label}</th>
              ))}
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t hover:bg-slate-50">
                <td className="px-3 py-2 font-medium">
                  <Link className="text-blue-700 hover:underline" href={`${p.basePath}/${r.id}`}>{r.id}</Link>
                </td>
                {p.columns.map((c) => (
                  <td key={c.key} className={`px-3 py-2 ${c.align === "right" ? "text-right tabular-nums" : ""}`}>{r.cells[c.key]}</td>
                ))}
                <td className="px-3 py-2"><StatusBadge status={r.status} statuses={p.statuses} /></td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td className="px-3 py-6 text-center text-slate-500" colSpan={p.columns.length + 2}>No records match.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

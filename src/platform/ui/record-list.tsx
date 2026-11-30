"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { StatusDef } from "../registry";
import { enter } from "./motion";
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

/** Counts per status (clickable header cards) + search + status chips + table. */
export function RecordList(p: {
  title: string;
  description?: string;
  basePath: string;
  statuses: StatusDef[];
  columns: ListColumn[];
  rows: ListRow[];
}) {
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
  const chip = (active: boolean) =>
    cn(
      "rounded-full border px-3 py-1 text-xs font-medium transition-all hover:-translate-y-px hover:shadow-sm",
      active ? "border-primary bg-primary text-primary-foreground shadow-sm" : "bg-card text-muted-foreground hover:text-foreground"
    );
  return (
    <div className="space-y-5">
      <div {...enter(0)}>
        <h1 className="text-2xl font-semibold tracking-tight">{p.title}</h1>
        {p.description && <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4" data-testid="status-counts">
        {p.statuses.map((s, i) => {
          const e = enter(i + 1, 60);
          const active = status === s.value;
          return (
            <button
              key={s.value}
              onClick={() => setStatus(active ? null : s.value)}
              style={e.style}
              className={cn(
                e.className,
                "group rounded-xl border bg-card p-4 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md",
                active && "border-primary ring-2 ring-primary/20"
              )}
            >
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <span className={cn("size-2 rounded-full", TONE[s.tone].dot)} />
                {s.label}
              </div>
              <div key={counts[s.value] ?? 0} className="animate-pop mt-2 text-3xl font-semibold tabular-nums tracking-tight">
                {counts[s.value] ?? 0}
              </div>
            </button>
          );
        })}
      </div>

      <div {...enter(5)}>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Search"
              className="h-9 w-72 bg-card pl-8"
              placeholder="Search by customer, order, reason..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <button onClick={() => setStatus(null)} className={chip(status === null)}>
            All ({p.rows.length})
          </button>
          {p.statuses.map((s) => (
            <button key={s.value} onClick={() => setStatus(status === s.value ? null : s.value)} className={chip(status === s.value)}>
              {s.label} ({counts[s.value] ?? 0})
            </button>
          ))}
        </div>
      </div>

      <div {...enter(6)}>
        <Card className="overflow-x-auto py-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="pl-4">ID</TableHead>
                {p.columns.map((c) => (
                  <TableHead key={c.key} className={c.align === "right" ? "text-right" : ""}>{c.label}</TableHead>
                ))}
                <TableHead>Status</TableHead>
                <TableHead className="w-8" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r, i) => {
                const e = enter(i, 25);
                return (
                  <TableRow key={r.id} style={e.style} className={cn(e.className, "group relative cursor-pointer")}>
                    <TableCell className="pl-4 font-medium">
                      <Link className="text-primary after:absolute after:inset-0" href={`${p.basePath}/${r.id}`}>{r.id}</Link>
                    </TableCell>
                    {p.columns.map((c) => (
                      <TableCell key={c.key} className={c.align === "right" ? "text-right font-medium tabular-nums" : ""}>{r.cells[c.key]}</TableCell>
                    ))}
                    <TableCell><StatusBadge status={r.status} statuses={p.statuses} /></TableCell>
                    <TableCell className="pr-3 text-muted-foreground">
                      <ChevronRight className="size-4 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                    </TableCell>
                  </TableRow>
                );
              })}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell className="py-10 text-center text-muted-foreground" colSpan={p.columns.length + 3}>No records match.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      </div>
    </div>
  );
}

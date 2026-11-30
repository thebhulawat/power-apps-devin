"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ActionResult } from "../actions";

export interface PanelAction {
  id: string;
  label: string;
  tone?: "primary" | "danger";
}

/** Buttons + required note. The server re-checks everything; this is only UI. */
export function ActionPanel(p: { actions: PanelAction[]; hint?: string; run: (actionId: string, note: string) => Promise<ActionResult> }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <div className="space-y-3 rounded-lg border bg-white p-4">
      <h2 className="font-semibold">Actions</h2>
      {p.hint && <p className="text-sm text-slate-600">{p.hint}</p>}
      {p.actions.length === 0 ? (
        <p className="text-sm text-slate-500">No actions available for your role on this record.</p>
      ) : (
        <>
          <textarea
            aria-label="Note"
            className="w-full rounded-md border px-3 py-2 text-sm"
            rows={3}
            placeholder="Note (required)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            {p.actions.map((a) => (
              <button
                key={a.id}
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    const res = await p.run(a.id, note);
                    if (res.ok) { setNote(""); setError(null); router.refresh(); } else setError(res.error);
                  })
                }
                className={`rounded-md px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50 ${a.tone === "danger" ? "bg-rose-600 hover:bg-rose-700" : "bg-slate-900 hover:bg-slate-700"}`}
              >
                {a.label}
              </button>
            ))}
          </div>
        </>
      )}
      {error && <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { revealSensitive } from "../actions";

/** Shows the masked value. "Reveal" asks the server, which checks the role and logs it. */
export function SensitiveField(p: { appId: string; recordId: string; field: string; masked: string; canReveal: boolean }) {
  const [value, setValue] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <span className="inline-flex items-center gap-2">
      <span className="font-mono">{value ?? p.masked}</span>
      {value === null && p.canReveal && (
        <button
          disabled={pending}
          className="rounded border px-1.5 py-0.5 text-xs hover:bg-slate-50"
          onClick={() =>
            start(async () => {
              const r = await revealSensitive(p.appId, p.recordId, p.field);
              if (r.ok) setValue(r.value ?? ""); else setError(r.error);
            })
          }
        >
          Reveal
        </button>
      )}
      {value === null && !p.canReveal && <span className="text-xs text-slate-400">masked for your role</span>}
      {error && <span className="text-xs text-rose-600">{error}</span>}
    </span>
  );
}

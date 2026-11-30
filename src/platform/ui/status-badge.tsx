import type { StatusDef, Tone } from "../registry";

export const TONE: Record<Tone, string> = {
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
  warning: "bg-amber-100 text-amber-800 border-amber-200",
  info: "bg-blue-100 text-blue-800 border-blue-200",
  success: "bg-emerald-100 text-emerald-800 border-emerald-200",
  danger: "bg-rose-100 text-rose-800 border-rose-200",
};

export function StatusBadge({ status, statuses }: { status: string; statuses: StatusDef[] }) {
  const def = statuses.find((s) => s.value === status);
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${TONE[def?.tone ?? "neutral"]}`}>
      {def?.label ?? status}
    </span>
  );
}

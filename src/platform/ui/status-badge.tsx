import { cn } from "@/lib/utils";
import type { StatusDef, Tone } from "../registry";

export const TONE: Record<Tone, { badge: string; dot: string }> = {
  neutral: { badge: "bg-slate-100 text-slate-700 ring-slate-200", dot: "bg-slate-400" },
  warning: { badge: "bg-amber-50 text-amber-800 ring-amber-200", dot: "bg-amber-500" },
  info: { badge: "bg-indigo-50 text-indigo-800 ring-indigo-200", dot: "bg-indigo-500" },
  success: { badge: "bg-emerald-50 text-emerald-800 ring-emerald-200", dot: "bg-emerald-500" },
  danger: { badge: "bg-rose-50 text-rose-800 ring-rose-200", dot: "bg-rose-500" },
};

export function StatusBadge({ status, statuses }: { status: string; statuses: StatusDef[] }) {
  const def = statuses.find((s) => s.value === status);
  const tone = TONE[def?.tone ?? "neutral"];
  return (
    <span key={status} className={cn("animate-pop inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset", tone.badge)}>
      <span className={cn("size-1.5 rounded-full", tone.dot)} />
      {def?.label ?? status}
    </span>
  );
}

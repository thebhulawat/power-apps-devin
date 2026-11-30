import type { CSSProperties } from "react";

/** Staggered entrance: spread these props on each item of a list. */
export function enter(i = 0, stepMs = 35): { className: string; style: CSSProperties } {
  return {
    className: "animate-in fade-in slide-in-from-bottom-2 duration-500 fill-mode-both",
    style: { animationDelay: `${Math.min(i, 20) * stepMs}ms` },
  };
}

export const initials = (name: string) =>
  name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

export const ROLE_STYLE: Record<string, string> = {
  analyst: "bg-sky-100 text-sky-800",
  approver: "bg-violet-100 text-violet-800",
  admin: "bg-amber-100 text-amber-800",
};

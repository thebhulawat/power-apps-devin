"use client";

import { usePathname } from "next/navigation";
import { cn } from "../lib/utils";

/** Plain anchors: links may point at another service (platform <-> app). */
export function NavLinks({ links }: { links: { href: string; label: string; active?: boolean }[] }) {
  const path = usePathname();
  return (
    <nav className="flex items-center text-sm">
      {links.map((l) => {
        const local = l.href.startsWith("/") ? l.href : new URL(l.href).pathname;
        const active = l.active ?? (local === "/" ? path === "/" : path.startsWith(local));
        return (
          <a
            key={l.href + l.label}
            href={l.href}
            className={cn(
              "flex h-12 items-center border-b-2 border-transparent px-3 text-white/85 transition-colors hover:bg-white/15 hover:text-white",
              active && "border-white font-semibold text-white"
            )}
          >
            {l.label}
          </a>
        );
      })}
    </nav>
  );
}

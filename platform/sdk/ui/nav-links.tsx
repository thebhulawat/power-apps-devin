"use client";

import { usePathname } from "next/navigation";
import { cn } from "../lib/utils";

/** Plain anchors: links may point at another service (platform <-> app). */
export function NavLinks({ links }: { links: { href: string; label: string; active?: boolean }[] }) {
  const path = usePathname();
  return (
    <nav className="flex items-center gap-1 text-sm">
      {links.map((l) => {
        const local = l.href.startsWith("/") ? l.href : new URL(l.href).pathname;
        const active = l.active ?? (local === "/" ? path === "/" : path.startsWith(local));
        return (
          <a
            key={l.href + l.label}
            href={l.href}
            className={cn(
              "rounded-md px-3 py-1.5 font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
              active && "bg-muted text-foreground"
            )}
          >
            {l.label}
          </a>
        );
      })}
    </nav>
  );
}

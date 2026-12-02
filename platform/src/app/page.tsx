import { ArrowRight, LayoutGrid, ReceiptText } from "lucide-react";
import { appsFor } from "@/lib/registry";
import { getCurrentUser } from "@platform/sdk/session";
import { enter } from "@platform/sdk/ui/motion";

const ICONS: Record<string, typeof LayoutGrid> = { "receipt-text": ReceiptText };

export default async function Home() {
  const user = await getCurrentUser();
  const apps = appsFor(user);
  return (
    <div className="space-y-8">
      <div {...enter(0)}>
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back, {user.name.split(" ")[0]}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Apps you can open as an {user.role}.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {apps.map((a, i) => {
          const e = enter(i + 1, 80);
          const Icon = ICONS[a.icon ?? ""] ?? LayoutGrid;
          return (
            <a
              key={a.id}
              href={`${a.url}/sign-in?hint=${encodeURIComponent(user.email)}`}
              style={e.style}
              className={`${e.className} group relative overflow-hidden rounded-xl border bg-card p-5 shadow-xs transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10`}
            >
              <div className="absolute -top-10 -right-10 size-32 rounded-full bg-primary/15 blur-2xl transition-opacity group-hover:opacity-100 md:opacity-0" />
              <span className="grid size-10 place-items-center rounded-lg bg-primary text-white shadow-sm">
                <Icon className="size-5" />
              </span>
              <div className="mt-4 flex items-center gap-1 font-semibold">
                {a.name}
                <ArrowRight className="size-4 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
              </div>
              <div className="mt-1 text-sm text-muted-foreground">{a.description}</div>
              <div className="mt-3 text-xs text-muted-foreground">Owned by {a.owner}</div>
            </a>
          );
        })}
        {apps.length === 0 && <p className="text-sm text-muted-foreground">No apps available for your role.</p>}
      </div>
    </div>
  );
}

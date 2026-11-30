import Link from "next/link";
import { ArrowRight, EyeOff, KeyRound, ScrollText, UsersRound } from "lucide-react";
import "@/apps";
import { appsFor } from "@/platform/registry";
import { getCurrentUser } from "@/platform/session";
import { enter } from "@/platform/ui/motion";

const guarantees = [
  { icon: KeyRound, title: "Roles and permissions", text: "One permission map, checked on the server for every action." },
  { icon: ScrollText, title: "Audit log", text: "Append-only. Who, what, when, before and after." },
  { icon: UsersRound, title: "Two-person approval", text: "A second approver who is not the requester." },
  { icon: EyeOff, title: "Sensitive data", text: "Masked by default. Every reveal is logged." },
];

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
          const Icon = a.icon;
          return (
            <Link
              key={a.id}
              href={`/apps/${a.id}`}
              style={e.style}
              className={`${e.className} group relative overflow-hidden rounded-xl border bg-card p-5 shadow-xs transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-indigo-500/10`}
            >
              <div className="absolute -top-10 -right-10 size-32 rounded-full bg-gradient-to-br from-indigo-400/20 to-violet-400/10 blur-2xl transition-opacity group-hover:opacity-100 md:opacity-0" />
              <span className="grid size-10 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
                {Icon && <Icon className="size-5" />}
              </span>
              <div className="mt-4 flex items-center gap-1 font-semibold">
                {a.name}
                <ArrowRight className="size-4 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
              </div>
              <div className="mt-1 text-sm text-muted-foreground">{a.description}</div>
            </Link>
          );
        })}
        {apps.length === 0 && <p className="text-sm text-muted-foreground">No apps available for your role.</p>}
      </div>

      <div {...enter(4, 80)}>
        <h2 className="mb-3 text-sm font-medium text-muted-foreground">Built into every app on this platform</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {guarantees.map((g) => (
            <div key={g.title} className="rounded-xl border bg-card/60 p-4 transition-colors hover:bg-card">
              <g.icon className="size-4 text-primary" />
              <div className="mt-2 text-sm font-medium">{g.title}</div>
              <div className="mt-0.5 text-xs text-muted-foreground">{g.text}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

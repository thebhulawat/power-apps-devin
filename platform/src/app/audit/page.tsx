import { Lock, Search, ShieldX } from "lucide-react";
import { Card } from "@platform/sdk/components/ui/card";
import { Input } from "@platform/sdk/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@platform/sdk/components/ui/table";
import { cn } from "@platform/sdk/lib/utils";
import { browseAudit } from "@/lib/audit";
import { allApps } from "@/lib/registry";
import { IDENTITY_WINDOW_DAYS, listIdentityEvents } from "@/lib/workos";
import Link from "next/link";
import { can } from "@platform/sdk/permissions";
import { getCurrentUser } from "@platform/sdk/session";
import { describeChange, formatWhen } from "@platform/sdk/ui/format";
import { enter, ROLE_STYLE } from "@platform/sdk/ui/motion";

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ q?: string; view?: string; app?: string }> }) {
  const user = await getCurrentUser();
  if (!can(user, "platform:audit.view")) {
    return (
      <Card className="mx-auto mt-16 max-w-md animate-in items-center gap-2 p-8 text-center fade-in zoom-in-95 duration-500">
        <ShieldX className="size-8 text-destructive" />
        <div className="font-semibold">The audit log is admin-only</div>
        <p className="text-sm text-muted-foreground">Your role ({user.role}) cannot open it. Sign in as an admin.</p>
      </Card>
    );
  }
  const { q, view, app: appParam } = await searchParams;
  const apps = allApps().filter((a) => a.id !== "platform");
  const app = apps.find((a) => a.id === appParam)?.id;
  const identity = view === "identity";
  const rows = identity ? [] : await browseAudit(user, { q, app });
  const needle = q?.trim().toLowerCase();
  const events = (identity && user.organizationId ? await listIdentityEvents(user.organizationId) : []).filter(
    (e) => !needle || `${e.who} ${e.event} ${e.detail}`.toLowerCase().includes(needle)
  );
  const tab = (href: string, label: string, on: boolean) => (
    <Link href={href} className={cn("border-b-2 px-3 py-2 text-sm", on ? "border-primary font-semibold text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}>
      {label}
    </Link>
  );
  const urls = Object.fromEntries(allApps().map((a) => [a.id, a.url]));
  return (
    <div className="space-y-5">
      <div {...enter(0)} className={`${enter(0).className} flex flex-wrap items-end gap-3`}>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">Audit log</h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              <Lock className="size-3" />
              append-only
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {identity
              ? `${events.length} identity events from WorkOS in the last ${IDENTITY_WINDOW_DAYS} days (sign-ins, sign-outs, people and role changes), newest first.`
              : `${rows.length} ${rows.length === 1 ? "entry" : "entries"}${app ? ` in ${apps.find((a) => a.id === app)?.name}` : ""}${q ? ` matching “${q}”` : ""}, newest first. Rows cannot be edited or deleted.`}
          </p>
        </div>
        <form className="relative ml-auto">
          {identity && <input type="hidden" name="view" value="identity" />}
          {app && <input type="hidden" name="app" value={app} />}
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} aria-label="Search audit log" placeholder="Search record, person or action" className="h-9 w-72 bg-card pl-8" />
        </form>
      </div>
      <div className="flex border-b">
        {tab("/audit", "App activity", !identity)}
        {tab("/audit?view=identity", "Sign-ins & access changes", identity)}
      </div>
      {!identity && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">App</span>
          {[{ id: undefined as string | undefined, name: "All apps" }, ...apps].map((a) => {
            const params = new URLSearchParams({ ...(a.id ? { app: a.id } : {}), ...(q ? { q } : {}) }).toString();
            return (
              <Link
                key={a.id ?? "all"}
                href={params ? `/audit?${params}` : "/audit"}
                className={cn("rounded-full border px-3 py-1", a.id === app ? "border-primary bg-primary text-white" : "bg-card hover:bg-muted")}
              >
                {a.name}
              </Link>
            );
          })}
        </div>
      )}
      {identity ? (
        <Card className="overflow-x-auto py-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                {["When", "Who", "Event", "Detail"].map((h) => (
                  <TableHead key={h} className="first:pl-4">{h}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="pl-4 text-muted-foreground">{formatWhen(new Date(e.at))}</TableCell>
                  <TableCell className="font-medium">{e.who}</TableCell>
                  <TableCell><span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs">{e.event}</span></TableCell>
                  <TableCell className="text-xs whitespace-normal text-muted-foreground">{e.detail}</TableCell>
                </TableRow>
              ))}
              {events.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">No identity events yet.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      ) : (
      <div {...enter(1, 80)}>
        <Card className="overflow-x-auto py-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                {["#", "When", "Who", "Action", "Record", "Change", "Note"].map((h) => (
                  <TableHead key={h} className="first:pl-4">{h}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r, i) => {
                const e = enter(i, 20);
                return (
                  <TableRow key={r.id} style={e.style} className={cn(e.className, "align-top")}>
                    <TableCell className="pl-4 text-muted-foreground tabular-nums">{r.id}</TableCell>
                    <TableCell className="text-muted-foreground">{formatWhen(r.at)}</TableCell>
                    <TableCell>
                      <span className="font-medium">{r.actorName}</span>{" "}
                      <span className={cn("ml-1 rounded-full px-1.5 py-0.5 text-[11px] font-medium", ROLE_STYLE[r.actorRole])}>{r.actorRole}</span>
                    </TableCell>
                    <TableCell><span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs">{r.action}</span></TableCell>
                    <TableCell>
                      <span className="mr-1.5 text-xs text-muted-foreground">{r.app}</span>
                      {urls[r.app] ? (
                        <a className="font-medium text-primary hover:underline" href={`${urls[r.app]}/${r.recordId}`}>{r.recordId}</a>
                      ) : (
                        <span>{r.recordId}</span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs whitespace-normal">{describeChange(r.before, r.after)}</TableCell>
                    <TableCell className="max-w-xs whitespace-normal">{r.note}</TableCell>
                  </TableRow>
                );
              })}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">No audit entries match.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      </div>
      )}
    </div>
  );
}

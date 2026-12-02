import { Check, Minus, ShieldX } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@platform/sdk/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@platform/sdk/components/ui/table";
import { cn } from "@platform/sdk/lib/utils";
import { can } from "@platform/sdk/permissions";
import { allApps } from "@/lib/registry";
import { listMembers, listRoles } from "@/lib/workos";
import { getCurrentUser } from "@platform/sdk/session";
import { enter, initials, ROLE_STYLE } from "@platform/sdk/ui/motion";

const rolePill = (role: string) => (
  <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium capitalize", ROLE_STYLE[role])}>{role}</span>
);

export default async function PermissionsPage() {
  const user = await getCurrentUser();
  if (!can(user, "platform:permissions.view")) {
    return (
      <Card className="mx-auto mt-16 max-w-md animate-in items-center gap-2 p-8 text-center fade-in zoom-in-95 duration-500">
        <ShieldX className="size-8 text-destructive" />
        <div className="font-semibold">Roles and permissions are admin-only</div>
        <p className="text-sm text-muted-foreground">Your role ({user.role}) cannot open this page. Sign in as an admin.</p>
      </Card>
    );
  }
  const apps = allApps();
  const labels: Record<string, string> = Object.assign({}, ...apps.map((a) => a.permissions));
  const [allRoles, users] = await Promise.all([listRoles(), listMembers(user.organizationId ?? "")]);
  const ORDER = ["analyst", "approver", "admin"];
  const roles = allRoles
    .filter((r) => r.permissions.some((p) => p in labels))
    .sort((a, b) => ORDER.indexOf(a.slug) - ORDER.indexOf(b.slug));
  const grants = Object.fromEntries(roles.map((r) => [r.slug, r.permissions]));
  const ROLES = roles.map((r) => r.slug);
  return (
    <div className="space-y-5">
      <div {...enter(0)}>
        <h1 className="text-2xl font-semibold tracking-tight">Roles &amp; permissions</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Read live from WorkOS. People and their roles come from the identity provider; each app declares its permissions and role grants in its platform.yaml, and the deploy pipeline syncs them.
        </p>
      </div>

      <div {...enter(1, 80)}>
        <Card>
          <CardHeader>
            <CardTitle>People</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="pr-6 text-right">Permissions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="pl-6">
                      <span className="flex items-center gap-2.5 font-medium">
                        <span className={cn("grid size-7 place-items-center rounded-full text-[10px] font-semibold", ROLE_STYLE[u.role])}>
                          {initials(u.name)}
                        </span>
                        {u.name}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{u.email}</TableCell>
                    <TableCell>{rolePill(u.role)}</TableCell>
                    <TableCell className="pr-6 text-right tabular-nums">{grants[u.role]?.length ?? 0}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {apps.map((app, i) => (
      <div key={app.id} {...enter(2 + i, 80)}>
        <Card>
          <CardHeader>
            <CardTitle>{app.id === "platform" ? "Platform" : app.name}: what each role may do</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-1/2 pl-6">Permission</TableHead>
                  {ROLES.map((r) => (
                    <TableHead key={r} className="text-center">{rolePill(r)}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {Object.keys(app.permissions).map((p) => (
                  <TableRow key={p}>
                    <TableCell className="pl-6">
                      <div className="font-medium">{labels[p] ?? p}</div>
                      <div className="font-mono text-xs text-muted-foreground">{p}</div>
                    </TableCell>
                    {ROLES.map((r) => (
                      <TableCell key={r} className="text-center">
                        {grants[r].includes(p) ? (
                          <Check aria-label="Allowed" className="mx-auto size-4 text-emerald-600" />
                        ) : (
                          <Minus aria-label="Not allowed" className="mx-auto size-4 text-muted-foreground/40" />
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
      ))}
    </div>
  );
}

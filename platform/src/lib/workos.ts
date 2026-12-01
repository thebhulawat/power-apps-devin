/** Read-only WorkOS calls for the Roles & permissions page. WorkOS is the source of truth. */
async function get(path: string) {
  const res = await fetch(`https://api.workos.com${path}`, {
    headers: { authorization: `Bearer ${process.env.WORKOS_API_KEY}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`WorkOS ${path} -> ${res.status}`);
  return res.json();
}

export interface Role {
  slug: string;
  name: string;
  permissions: string[];
}
export interface Member {
  id: string;
  name: string;
  email: string;
  role: string;
}

export async function listRoles(): Promise<Role[]> {
  return (await get("/authorization/roles")).data;
}

export async function listMembers(organizationId: string): Promise<Member[]> {
  const data = [];
  let after: string | undefined;
  do {
    const page = await get(
      `/user_management/organization_memberships?organization_id=${organizationId}&limit=100${after ? `&after=${after}` : ""}`
    );
    data.push(...page.data);
    after = page.list_metadata?.after ?? undefined;
  } while (after);
  return data.map((m: { user_id: string; role?: { slug: string }; user?: { first_name?: string; last_name?: string; email: string } }) => ({
    id: m.user_id,
    name: [m.user?.first_name, m.user?.last_name].filter(Boolean).join(" ") || (m.user?.email ?? m.user_id),
    email: m.user?.email ?? "",
    role: m.role?.slug ?? "none",
  }));
}

/** Identity events WorkOS records: sign-ins, sign-outs, and changes to people and roles. */
const IDENTITY_EVENTS = [
  "authentication.sso_succeeded", "authentication.sso_failed",
  "authentication.password_succeeded", "authentication.password_failed",
  "session.created", "session.revoked",
  "user.created", "user.deleted",
  "organization_membership.created", "organization_membership.updated", "organization_membership.deleted",
  "role.created", "role.updated", "role.deleted",
];
export const IDENTITY_WINDOW_DAYS = 7;
export interface IdentityEvent {
  id: string;
  at: string;
  event: string;
  who: string;
  detail: string;
}

export async function listIdentityEvents(organizationId: string): Promise<IdentityEvent[]> {
  const email = Object.fromEntries((await listMembers(organizationId)).map((m) => [m.id, m.email]));
  const query = IDENTITY_EVENTS.map((e) => `events[]=${e}`).join("&");
  // WorkOS returns oldest first, so read the whole window rather than cap the count.
  // It accepts range_start or after, not both: the cursor carries the window on later pages.
  const since = new Date(Date.now() - IDENTITY_WINDOW_DAYS * 86_400_000).toISOString();
  const events = [];
  let after: string | undefined;
  do {
    const page = await get(`/events?${query}&limit=100&${after ? `after=${after}` : `range_start=${since}`}`);
    events.push(...page.data);
    after = page.list_metadata?.after ?? undefined;
  } while (after);
  return events
    .map((e: { id: string; event: string; created_at: string; data: Record<string, unknown> & { role?: { slug: string }; permissions?: string[] } }) => {
      const d = e.data;
      const userId = String(d.user_id ?? (e.event.startsWith("user.") ? d.id : "") ?? "");
      const detail = e.event.startsWith("role.")
        ? `role ${d.slug}: ${(d.permissions ?? []).join(", ") || "no permissions"}`
        : e.event.startsWith("organization_membership.")
          ? `role ${d.role?.slug ?? "none"}`
          : [d.auth_method ?? d.type, d.ip_address, (d.error as { message?: string } | undefined)?.message].filter(Boolean).join(" · ");
      return { id: e.id, at: e.created_at, event: e.event, who: String(d.email || email[userId] || userId || "system"), detail };
    })
    .reverse();
}

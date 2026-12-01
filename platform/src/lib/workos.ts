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

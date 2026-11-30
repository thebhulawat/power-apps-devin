import Link from "next/link";
import { can } from "../permissions";
import { getCurrentUser } from "../session";
import { listUsers } from "../users";
import { UserSwitcher } from "./user-switcher";

export async function AppHeader() {
  const [user, users] = await Promise.all([getCurrentUser(), listUsers()]);
  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-3">
        <Link href="/" className="font-semibold">Internal Tools</Link>
        <nav className="flex gap-4 text-sm text-slate-600">
          <Link href="/" className="hover:text-slate-900">Apps</Link>
          {can(user.role, "platform:audit.view") && (
            <Link href="/audit" className="hover:text-slate-900">Audit log</Link>
          )}
        </nav>
        <div className="ml-auto flex items-center gap-2 text-sm">
          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800" title="Replace src/platform/session.ts with company SSO">
            SSO stub
          </span>
          <UserSwitcher current={user.id} users={users.map((u) => ({ id: u.id, label: `${u.name} (${u.role})` }))} />
        </div>
      </div>
    </header>
  );
}

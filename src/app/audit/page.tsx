import Link from "next/link";
import { browseAudit } from "@/platform/audit";
import { can } from "@/platform/permissions";
import { getCurrentUser } from "@/platform/session";

const fmt = (d: Date) => d.toISOString().replace("T", " ").slice(0, 19);

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await getCurrentUser();
  if (!can(user.role, "platform:audit.view")) {
    return <p className="rounded-md border bg-white p-4 text-sm">The audit log is admin-only. Switch to an admin user.</p>;
  }
  const { q } = await searchParams;
  const rows = await browseAudit(user, { q });
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-semibold">Audit log</h1>
        <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[11px]">append-only</span>
        <form className="ml-auto">
          <input name="q" defaultValue={q} placeholder="Search record, user, action" className="w-64 rounded-md border px-3 py-1.5 text-sm" />
        </form>
      </div>
      <div className="overflow-x-auto rounded-lg border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              {["#", "When (UTC)", "Who", "Role", "App", "Action", "Record", "Before", "After", "Note"].map((h) => (
                <th key={h} className="px-3 py-2">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t align-top">
                <td className="px-3 py-2 text-slate-400">{r.id}</td>
                <td className="whitespace-nowrap px-3 py-2">{fmt(r.at)}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.actorName}</td>
                <td className="px-3 py-2">{r.actorRole}</td>
                <td className="px-3 py-2">{r.app}</td>
                <td className="px-3 py-2"><span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">{r.action}</span></td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Link className="text-blue-700 hover:underline" href={`/apps/${r.app}/${r.recordId}`}>{r.recordId}</Link>
                </td>
                <td className="px-3 py-2 font-mono text-xs">{r.before ?? ""}</td>
                <td className="px-3 py-2 font-mono text-xs">{r.after ?? ""}</td>
                <td className="px-3 py-2">{r.note}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={10} className="px-3 py-6 text-center text-slate-500">No audit rows yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

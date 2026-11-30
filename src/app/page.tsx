import Link from "next/link";
import "@/apps";
import { appsFor } from "@/platform/registry";
import { getCurrentUser } from "@/platform/session";

export default async function Home() {
  const user = await getCurrentUser();
  const apps = appsFor(user);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Your apps</h1>
      <p className="text-sm text-slate-600">Signed in as {user.name} ({user.role}).</p>
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
        {apps.map((a) => (
          <Link key={a.id} href={`/apps/${a.id}`} className="rounded-lg border bg-white p-4 hover:border-slate-400">
            <div className="font-semibold">{a.name}</div>
            <div className="mt-1 text-sm text-slate-600">{a.description}</div>
          </Link>
        ))}
        {apps.length === 0 && <p className="text-sm text-slate-500">No apps available for your role.</p>}
      </div>
    </div>
  );
}

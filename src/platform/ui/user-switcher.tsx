"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { switchUser } from "../actions";

export function UserSwitcher({ current, users }: { current: string; users: { id: string; label: string }[] }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <select
      aria-label="Current user"
      className="rounded-md border bg-white px-2 py-1 text-sm"
      value={current}
      disabled={pending}
      onChange={(e) => start(async () => { await switchUser(e.target.value); router.refresh(); })}
    >
      {users.map((u) => (
        <option key={u.id} value={u.id}>{u.label}</option>
      ))}
    </select>
  );
}

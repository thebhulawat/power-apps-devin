"use client";

import { useTransition } from "react";
import { switchUser } from "../actions";

/** Full reload on switch so no client state (e.g. a revealed value) carries over to the next user. */
export function UserSwitcher({ current, users }: { current: string; users: { id: string; label: string }[] }) {
  const [pending, start] = useTransition();
  return (
    <select
      aria-label="Current user"
      className="rounded-md border bg-white px-2 py-1 text-sm"
      value={current}
      disabled={pending}
      onChange={(e) => start(async () => { await switchUser(e.target.value); window.location.reload(); })}
    >
      {users.map((u) => (
        <option key={u.id} value={u.id}>{u.label}</option>
      ))}
    </select>
  );
}

"use client";

import { useActionState, useState } from "react";
import { Loader2, Lock, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { signInAction } from "../actions";
import { initials, ROLE_STYLE } from "./motion";

export function LoginForm({ demo }: { demo: { accounts: { name: string; email: string; role: string }[]; password: string } }) {
  const [state, action, pending] = useActionState(signInAction, {});
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  return (
    <div className="space-y-6">
      <form action={action} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Work email</Label>
          <Input id="email" name="email" type="email" autoComplete="username" required className="h-10" placeholder="you@example.test" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input id="password" name="password" type="password" autoComplete="current-password" required className="h-10" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {state.error && (
          <p role="alert" className="animate-in fade-in slide-in-from-top-1 flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive duration-300">
            <ShieldAlert className="size-4 shrink-0" />
            {state.error}
          </p>
        )}
        <Button type="submit" disabled={pending} className="h-10 w-full text-sm transition-transform hover:-translate-y-px">
          {pending ? <Loader2 className="animate-spin" /> : <Lock />}
          Sign in
        </Button>
      </form>

      <div>
        <div className="mb-2 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          Demo accounts (click to fill)
          <span className="h-px flex-1 bg-border" />
        </div>
        <div className="grid gap-1.5">
          {demo.accounts.map((a) => (
            <button
              key={a.email}
              type="button"
              onClick={() => { setEmail(a.email); setPassword(demo.password); }}
              className="flex items-center gap-2.5 rounded-lg border bg-card px-2.5 py-1.5 text-left text-sm transition-all hover:-translate-y-px hover:border-primary/40 hover:shadow-sm"
            >
              <span className={cn("grid size-6 place-items-center rounded-full text-[10px] font-semibold", ROLE_STYLE[a.role])}>{initials(a.name)}</span>
              <span className="font-medium">{a.name}</span>
              <span className="text-xs text-muted-foreground">{a.email}</span>
              <span className={cn("ml-auto rounded-full px-2 py-0.5 text-[11px] font-medium capitalize", ROLE_STYLE[a.role])}>{a.role}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

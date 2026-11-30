"use client";

import { useActionState, useState } from "react";
import { Loader2, Lock, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signInAction } from "../actions";

export function LoginForm() {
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

    </div>
  );
}

import { redirect } from "next/navigation";
import { LayoutGrid } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getOptionalUser } from "@/platform/session";
import { LoginForm } from "@/platform/ui/login-form";
import { DEMO_PASSWORD, SEED_USERS } from "@/platform/users";

export default async function LoginPage() {
  if (await getOptionalUser()) redirect("/");
  return (
    <div className="relative grid min-h-[calc(100vh-3rem)] place-items-center">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute top-[-10%] left-1/2 size-[520px] -translate-x-1/2 animate-pulse rounded-full bg-gradient-to-br from-indigo-300/40 to-violet-300/30 blur-3xl [animation-duration:6s]" />
      </div>
      <div className="w-full max-w-md animate-in fade-in zoom-in-95 slide-in-from-bottom-4 duration-700">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <span className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/30">
            <LayoutGrid className="size-5" />
          </span>
          <div className="text-lg font-semibold tracking-tight">Internal Tools</div>
        </div>
        <Card className="shadow-xl shadow-indigo-500/5">
          <CardHeader>
            <CardTitle className="text-lg">Sign in</CardTitle>
            <CardDescription>Use your work account. Every sign-in is recorded in the audit log.</CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm demo={{ accounts: SEED_USERS.map(({ name, email, role }) => ({ name, email, role })), password: DEMO_PASSWORD }} />
          </CardContent>
        </Card>
        <p className="mt-4 text-center text-xs text-muted-foreground">Prototype: all accounts and data are fake.</p>
      </div>
    </div>
  );
}

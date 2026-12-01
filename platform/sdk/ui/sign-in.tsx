import { redirect } from "next/navigation";
import { getWorkOS } from "@workos-inc/authkit-nextjs";
import { ShieldCheck } from "lucide-react";
import { signInAction } from "../actions";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { getOptionalUser } from "../session";

/** Each service's src/app/sign-in/page.tsx re-exports this. */
export async function SignInPage({ searchParams }: { searchParams: Promise<{ returnTo?: string }> }) {
  const { returnTo = "/" } = await searchParams;
  if (await getOptionalUser()) redirect("/");
  const org = await getWorkOS().organizations.getOrganization(process.env.WORKOS_ORGANIZATION_ID!);
  return (
    <div className="mx-auto mt-24 max-w-sm rounded-md border bg-card p-8 shadow-sm">
      <div className="mb-1 flex items-center gap-2 text-primary">
        <ShieldCheck className="size-5" />
        <span className="text-sm font-semibold">Internal Tools</span>
      </div>
      <h1 className="text-xl font-semibold">Welcome to the {org.name} internal platform</h1>
      <p className="mt-1 text-sm text-muted-foreground">Sign in with your work email. You will continue through company single sign-on (SSO).</p>
      <form action={signInAction.bind(null, returnTo)} className="mt-6 space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="email">Work email</Label>
          <Input id="email" name="email" type="email" required autoFocus autoComplete="username" placeholder="you@company.com" />
        </div>
        <Button type="submit" className="w-full">Continue with SSO</Button>
      </form>
      <p className="mt-4 text-xs text-muted-foreground">Access is limited to {org.name} employees. Every action is logged.</p>
    </div>
  );
}

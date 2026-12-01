import Link from "next/link";
import { Grip } from "lucide-react";
import { can } from "../permissions";
import { getOptionalUser } from "../session";
import { NavLinks } from "./nav-links";
import { UserMenu } from "./user-menu";

/**
 * Shared header. Links are absolute so the same bar works in the platform and
 * in every app: "Apps" always goes back to the platform launcher.
 */
export async function AppHeader({ current }: { current?: { label: string } }) {
  const user = await getOptionalUser();
  if (!user) return null; // the sign-in page
  const platform = process.env.PLATFORM_URL ?? "";
  const home = `${platform}/sign-in?hint=${encodeURIComponent(user.email)}`;
  const links = [{ href: home, label: "All apps", active: !current ? undefined : false }];
  if (can(user, "platform:audit.view")) links.push({ href: `${platform}/audit`, label: "Audit log", active: undefined });
  if (can(user, "platform:permissions.view"))
    links.push({ href: `${platform}/permissions`, label: "Roles & permissions", active: undefined });
  return (
    <header className="sticky top-0 z-40 bg-primary text-white shadow-sm">
      <div className="flex h-12 items-center gap-4 pr-4">
        <a href={home} aria-label="All apps" className="grid size-12 place-items-center transition-colors hover:bg-white/15">
          <Grip className="size-5" />
        </a>
        {current ? (
          <Link href="/" className="text-base font-semibold">{current.label}</Link>
        ) : (
          <a href={`${platform}/`} className="text-base font-semibold">Internal Tools</a>
        )}
        <NavLinks links={links} />
        <div className="ml-auto">
          <UserMenu name={user.name} email={user.email} role={user.role} />
        </div>
      </div>
    </header>
  );
}

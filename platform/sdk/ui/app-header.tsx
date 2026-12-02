import Link from "next/link";
import { Grip } from "lucide-react";
import { can } from "../permissions";
import { getOptionalUser } from "../session";
import { NavLinks } from "./nav-links";
import { UserMenu } from "./user-menu";

/**
 * Shared header. Inside an app it shows only the app name (plus the admin links);
 * the launcher link and grid icon appear on the platform itself.
 */
export async function AppHeader({ current }: { current?: { label: string } }) {
  const user = await getOptionalUser();
  if (!user) return null; // the sign-in page
  const platform = process.env.PLATFORM_URL ?? "";
  const home = `${platform}/`;
  const links: { href: string; label: string; active: boolean | undefined }[] = current
    ? []
    : [{ href: home, label: "All apps", active: undefined }];
  if (can(user, "platform:audit.view")) links.push({ href: `${platform}/audit`, label: "Audit log", active: undefined });
  if (can(user, "platform:permissions.view"))
    links.push({ href: `${platform}/permissions`, label: "Roles & permissions", active: undefined });
  return (
    <header className="sticky top-0 z-40 bg-primary text-white shadow-sm">
      <div className="flex h-12 items-center gap-4 pr-4">
        {!current && (
          <a href={home} aria-label="All apps" className="grid size-12 place-items-center transition-colors hover:bg-white/15">
            <Grip className="size-5" />
          </a>
        )}
        {current ? (
          <Link href="/" className="pl-4 text-base font-semibold">{current.label}</Link>
        ) : (
          <a href={home} className="text-base font-semibold">Internal Tools</a>
        )}
        <NavLinks links={links} />
        <div className="ml-auto">
          <UserMenu name={user.name} email={user.email} role={user.role} />
        </div>
      </div>
    </header>
  );
}

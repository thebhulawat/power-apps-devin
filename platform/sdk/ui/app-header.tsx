import { LayoutGrid } from "lucide-react";
import { can } from "../permissions";
import { getCurrentUser } from "../session";
import { NavLinks } from "./nav-links";
import { UserMenu } from "./user-menu";

/**
 * Shared header. Links are absolute so the same bar works in the platform and
 * in every app: "Apps" always goes back to the platform launcher.
 */
export async function AppHeader({ current }: { current?: { label: string } }) {
  const user = await getCurrentUser();
  const platform = process.env.PLATFORM_URL ?? "";
  const links = [{ href: `${platform}/`, label: "Apps", active: !current ? undefined : false }];
  if (current) links.push({ href: "/", label: current.label, active: true });
  if (can(user, "platform:audit.view")) links.push({ href: `${platform}/audit`, label: "Audit log", active: undefined });
  if (can(user, "platform:permissions.view"))
    links.push({ href: `${platform}/permissions`, label: "Roles & permissions", active: undefined });
  return (
    <header className="sticky top-0 z-40 border-b bg-background/75 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-6">
        <a href={`${platform}/`} className="group flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid size-7 place-items-center rounded-lg bg-primary text-white shadow-sm transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
            <LayoutGrid className="size-4" />
          </span>
          Internal Tools
        </a>
        <NavLinks links={links} />
        <div className="ml-auto">
          <UserMenu name={user.name} email={user.email} role={user.role} />
        </div>
      </div>
    </header>
  );
}

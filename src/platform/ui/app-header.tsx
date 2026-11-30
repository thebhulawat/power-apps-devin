import Link from "next/link";
import { LayoutGrid } from "lucide-react";
import { can } from "../permissions";
import { getOptionalUser } from "../session";
import { NavLinks } from "./nav-links";
import { UserMenu } from "./user-menu";

export async function AppHeader() {
  const user = await getOptionalUser();
  if (!user) return null;
  const links = [{ href: "/", label: "Apps" }];
  if (can(user.role, "platform:audit.view")) links.push({ href: "/audit", label: "Audit log" });
  if (can(user.role, "platform:permissions.view")) links.push({ href: "/permissions", label: "Roles & permissions" });
  return (
    <header className="sticky top-0 z-40 border-b bg-background/75 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-6">
        <Link href="/" className="group flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid size-7 place-items-center rounded-lg bg-primary text-white shadow-sm transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
            <LayoutGrid className="size-4" />
          </span>
          Internal Tools
        </Link>
        <NavLinks links={links} />
        <div className="ml-auto">
          <UserMenu name={user.name} email={user.email} role={user.role} />
        </div>
      </div>
    </header>
  );
}

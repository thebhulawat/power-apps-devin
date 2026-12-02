"use client";

import { useTransition } from "react";
import { ChevronDown, LogOut } from "lucide-react";
import { Avatar, AvatarFallback } from "../components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
import { signOutAction } from "../actions";
import { initials } from "./motion";

export function UserMenu({ name, email, role }: { name: string; email: string; role: string }) {
  const [pending, start] = useTransition();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account menu"
        className="flex h-12 items-center gap-2 px-3 text-sm text-white transition-colors outline-none hover:bg-white/15 focus-visible:bg-white/15"
      >
        <Avatar size="sm">
          <AvatarFallback className="bg-white text-[10px] font-semibold text-primary">
            {initials(name)}
          </AvatarFallback>
        </Avatar>
        <span>{name}</span>
        <span className="rounded-sm bg-white/20 px-1.5 py-0.5 text-[11px] font-medium capitalize">{role}</span>
        <ChevronDown className="size-3.5 text-white/80" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <div className="font-medium text-foreground">{name}</div>
            <div className="text-xs font-normal text-muted-foreground">{email}</div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={pending} onClick={() => start(() => signOutAction())}>
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

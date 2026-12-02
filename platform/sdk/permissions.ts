import { PermissionError, type CurrentUser } from "./types";

/**
 * Permission checks. The permission list is issued by WorkOS in the session
 * token (role -> permissions is managed there, synced from each app's
 * platform.yaml). Naming: "<appId>:<action>"; platform-level use "platform:".
 * Hiding a button is never the control: services call assertCan on the server.
 */
export function can(user: Pick<CurrentUser, "permissions">, permission: string): boolean {
  return user.permissions.includes(permission);
}

export function assertCan(user: Pick<CurrentUser, "role" | "permissions">, permission: string): void {
  if (!can(user, permission)) throw new PermissionError(user.role, permission);
}

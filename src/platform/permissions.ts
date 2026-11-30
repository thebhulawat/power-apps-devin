import { PermissionError, type Role } from "./types";

/**
 * THE permission map: which role can do which action.
 * Every server-side mutation and every sensitive read is checked against it
 * (see gateway.ts and sensitive.ts). Hiding a button is never the control.
 *
 * Naming: "<appId>:<action>". Platform-level actions use "platform:".
 */
export const PERMISSIONS: Record<Role, readonly string[]> = {
  analyst: [
    "refunds:view",
    "refunds:approve",
    "refunds:reject",
    "refunds:propose",
  ],
  approver: [
    "refunds:view",
    "refunds:approve",
    "refunds:reject",
    "refunds:propose",
    "refunds:second_approve",
    "refunds:reveal",
  ],
  admin: ["refunds:view", "refunds:reveal", "platform:audit.view"],
};

export function can(role: Role, permission: string): boolean {
  return PERMISSIONS[role]?.includes(permission) ?? false;
}

export function assertCan(role: Role, permission: string): void {
  if (!can(role, permission)) throw new PermissionError(role, permission);
}

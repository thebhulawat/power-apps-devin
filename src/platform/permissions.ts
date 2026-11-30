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
  admin: ["refunds:view", "refunds:reveal", "platform:audit.view", "platform:permissions.view"],
};

/** Plain-language labels for the admin "Roles & permissions" page. */
export const PERMISSION_LABELS: Record<string, string> = {
  "refunds:view": "Open the Refunds app and see refunds",
  "refunds:approve": "Approve a refund of $500 or less alone",
  "refunds:reject": "Reject a refund",
  "refunds:propose": "Propose approval of a refund over $500",
  "refunds:second_approve": "Approve as second approver (not the proposer)",
  "refunds:reveal": "Reveal a masked customer email (logged)",
  "platform:audit.view": "Browse the audit log",
  "platform:permissions.view": "See roles and permissions",
};

export function can(role: Role, permission: string): boolean {
  return PERMISSIONS[role]?.includes(permission) ?? false;
}

export function assertCan(role: Role, permission: string): void {
  if (!can(role, permission)) throw new PermissionError(role, permission);
}

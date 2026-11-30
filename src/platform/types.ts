export const ROLES = ["analyst", "approver", "admin"] as const;
export type Role = (typeof ROLES)[number];

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export class PermissionError extends Error {
  constructor(role: string, permission: string) {
    super(`Role "${role}" is not allowed to "${permission}".`);
    this.name = "PermissionError";
  }
}

/** A business rule was violated (bad state, missing note, two-person rule...). */
export class RuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RuleError";
  }
}

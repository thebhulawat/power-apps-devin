/** The signed-in person. Role and permissions come from WorkOS, never from the app. */
export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: string;
  permissions: readonly string[];
  organizationId?: string;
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

export type ActionResult<T = undefined> = { ok: true; value?: T } | { ok: false; error: string };

export type Tone = "neutral" | "warning" | "success" | "danger" | "info";

export interface StatusDef {
  value: string;
  label: string;
  tone: Tone;
}

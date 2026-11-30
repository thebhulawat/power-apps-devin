import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { writeAudit } from "./audit";
import { db } from "./db";
import type { CurrentUser } from "./types";

/** Email + password sign-in with server-side sessions. Swap for company SSO later. */

const SESSION_HOURS = 12;

export class AuthError extends Error {
  constructor() {
    super("Invalid email or password.");
    this.name = "AuthError";
  }
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${scryptSync(password, salt, 32).toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, Buffer.from(salt, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}

const sessionId = (token: string) => createHash("sha256").update(token).digest("hex");
const DUMMY_HASH = hashPassword("not-a-real-password");

/** Returns the cookie token. Every sign-in is written to the audit log. */
export async function signIn(email: string, password: string): Promise<{ token: string; user: CurrentUser; expiresAt: Date }> {
  const row = await db.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  // Hash even when the user is unknown so timing does not reveal which emails exist.
  const ok = verifyPassword(password, row?.passwordHash ?? DUMMY_HASH);
  if (!row || !ok) throw new AuthError();
  const user = { id: row.id, name: row.name, email: row.email, role: row.role } as CurrentUser;
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 3600_000);
  await db.$transaction(async (tx) => {
    await tx.session.create({ data: { id: sessionId(token), userId: user.id, expiresAt } });
    await writeAudit(tx, { actor: user, app: "platform", action: "sign_in", recordType: "User", recordId: user.id });
  });
  return { token, user, expiresAt };
}

export async function userForSession(token: string | undefined): Promise<CurrentUser | null> {
  if (!token) return null;
  const s = await db.session.findUnique({ where: { id: sessionId(token) } });
  if (!s || s.expiresAt < new Date()) return null;
  const u = await db.user.findUnique({ where: { id: s.userId }, select: { id: true, name: true, email: true, role: true } });
  return u as CurrentUser | null;
}

export async function signOut(token: string | undefined): Promise<void> {
  const user = await userForSession(token);
  if (!token || !user) return;
  await db.$transaction(async (tx) => {
    await tx.session.delete({ where: { id: sessionId(token) } });
    await writeAudit(tx, { actor: user, app: "platform", action: "sign_out", recordType: "User", recordId: user.id });
  });
}

import { hashPassword } from "./auth";
import { db } from "./db";
import type { CurrentUser, Role } from "./types";

/** Dummy accounts for the prototype. Every account uses DEMO_PASSWORD. */
export const DEMO_PASSWORD = "Demo-Refunds-2026";

export const SEED_USERS: { id: string; name: string; email: string; role: Role }[] = [
  { id: "u-ana", name: "Ana Analyst", email: "ana@example.test", role: "analyst" },
  { id: "u-ben", name: "Ben Analyst", email: "ben@example.test", role: "analyst" },
  { id: "u-priya", name: "Priya Approver", email: "priya@example.test", role: "approver" },
  { id: "u-omar", name: "Omar Approver", email: "omar@example.test", role: "approver" },
  { id: "u-ada", name: "Ada Admin", email: "ada@example.test", role: "admin" },
];

export async function seedUsers() {
  for (const u of SEED_USERS) {
    const data = { ...u, passwordHash: hashPassword(DEMO_PASSWORD) };
    await db.user.upsert({ where: { id: u.id }, update: data, create: data });
  }
}

// Never return the password hash: CurrentUser objects are passed to UI code.
const publicFields = { id: true, name: true, email: true, role: true } as const;

export async function getUser(id: string): Promise<CurrentUser | null> {
  return (await db.user.findUnique({ where: { id }, select: publicFields })) as CurrentUser | null;
}

export async function listUsers(): Promise<CurrentUser[]> {
  return (await db.user.findMany({ select: publicFields, orderBy: { name: "asc" } })) as CurrentUser[];
}

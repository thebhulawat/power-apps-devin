import { db } from "./db";
import type { CurrentUser, Role } from "./types";

export const SEED_USERS: { id: string; name: string; email: string; role: Role }[] = [
  { id: "u-ana", name: "Ana Analyst", email: "ana@example.test", role: "analyst" },
  { id: "u-ben", name: "Ben Analyst", email: "ben@example.test", role: "analyst" },
  { id: "u-priya", name: "Priya Approver", email: "priya@example.test", role: "approver" },
  { id: "u-omar", name: "Omar Approver", email: "omar@example.test", role: "approver" },
  { id: "u-ada", name: "Ada Admin", email: "ada@example.test", role: "admin" },
];

export async function seedUsers() {
  for (const u of SEED_USERS) {
    await db.user.upsert({ where: { id: u.id }, update: u, create: u });
  }
}

export async function listUsers(): Promise<CurrentUser[]> {
  return (await db.user.findMany({ orderBy: { role: "asc" } })) as CurrentUser[];
}

export async function getUser(id: string): Promise<CurrentUser | null> {
  return (await db.user.findUnique({ where: { id } })) as CurrentUser | null;
}

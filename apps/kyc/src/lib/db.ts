import { PrismaClient, type Prisma } from "@/generated/prisma";
import type { Transact } from "@platform/sdk/gateway";

const g = globalThis as unknown as { prisma?: PrismaClient };
export const db = g.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") g.prisma = db;

export type Tx = Prisma.TransactionClient;

/** Handed to the platform gateway so it can wrap each change in a transaction. */
export const transact: Transact<Tx> = (fn) => db.$transaction(fn);

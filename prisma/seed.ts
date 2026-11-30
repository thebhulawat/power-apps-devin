import { db } from "../src/platform/db";
import { installAuditTriggers } from "../src/platform/audit";
import { seedUsers } from "../src/platform/users";
import { seedRefunds } from "../src/apps/refunds/seed";

async function main() {
  await installAuditTriggers();
  await seedUsers();
  // One line per app:
  await seedRefunds();
  console.log("Seeded users and app data.");
}

main().finally(() => db.$disconnect());

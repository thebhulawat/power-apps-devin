import { writeFileSync } from "node:fs";
import path from "node:path";
import { db } from "../src/lib/db";
import { seedRefundHistory, seedRefunds } from "../src/refunds/seed";

/** Prototype only: sample refunds plus sample history (exported for the platform to import). */
async function main() {
  await seedRefunds();
  const events = await seedRefundHistory();
  writeFileSync(path.join(__dirname, "seed-audit.json"), JSON.stringify(events, null, 2));
  console.log(`Seeded refunds and ${events.length} sample audit events.`);
}

main().finally(() => db.$disconnect());

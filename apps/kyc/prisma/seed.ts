import { writeFileSync } from "node:fs";
import path from "node:path";
import { db } from "../src/lib/db";
import { seedCaseHistory, seedCases } from "../src/kyc/seed";

/** Prototype only: sample cases plus sample history (exported for the platform to import). */
async function main() {
  await seedCases();
  const events = await seedCaseHistory();
  writeFileSync(path.join(__dirname, "seed-audit.json"), JSON.stringify(events, null, 2));
  console.log(`Seeded KYC cases and ${events.length} sample audit events.`);
}

main().finally(() => db.$disconnect());

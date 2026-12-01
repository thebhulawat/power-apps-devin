#!/usr/bin/env node
// Writes platform/registry.json from every platform.yaml in the repo.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { allManifests, ROOT } from "./manifest.mjs";

const registry = allManifests().map((m) => ({
  id: m.id,
  name: m.name,
  description: m.description,
  owner: m.owner,
  icon: m.icon,
  url: m.devUrl ?? "",
  permissions: m.permissions,
  roles: m.roles,
  sensitiveFields: m.data?.sensitiveFields ?? [],
  secrets: m.secrets,
}));
writeFileSync(path.join(ROOT, "platform/registry.json"), JSON.stringify(registry, null, 2) + "\n");
console.log(`Registry: ${registry.map((a) => a.id).join(", ")}`);

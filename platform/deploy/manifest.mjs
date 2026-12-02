import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { parse } from "yaml";

export const ROOT = path.resolve(import.meta.dirname, "../..");

/** Loads and validates a platform.yaml. Throws a list of problems. */
export function loadManifest(dir) {
  const file = path.join(dir, "platform.yaml");
  if (!existsSync(file)) throw new Error(`${file} is missing.`);
  const m = parse(readFileSync(file, "utf8"));
  const problems = [];
  const need = (cond, msg) => cond || problems.push(msg);
  need(/^[a-z][a-z0-9-]*$/.test(m.id ?? ""), "id must be lowercase letters, digits and dashes");
  for (const k of ["name", "description", "owner"]) need(typeof m[k] === "string" && m[k], `${k} is required`);
  m.permissions ??= {};
  m.roles ??= {};
  m.secrets ??= [];
  for (const p of Object.keys(m.permissions))
    need(p.startsWith(`${m.id}:`), `permission "${p}" must start with "${m.id}:"`);
  for (const [role, grants] of Object.entries(m.roles))
    for (const g of grants) need(g in m.permissions, `role "${role}" grants undeclared permission "${g}"`);
  need(m.runtime?.healthCheckPath?.startsWith("/"), "runtime.healthCheckPath is required");
  if (problems.length) throw new Error(`${file}:\n  - ${problems.join("\n  - ")}`);
  return m;
}

/** The platform's own manifest plus every app's. */
export function allManifests() {
  const apps = path.join(ROOT, "apps");
  return [path.join(ROOT, "platform"), ...readdirSync(apps).map((d) => path.join(apps, d))]
    .filter((d) => existsSync(path.join(d, "platform.yaml")))
    .map(loadManifest);
}

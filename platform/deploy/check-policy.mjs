#!/usr/bin/env node
// Policy check: fails the pipeline when a service's code steps outside what its
// platform.yaml declares or bypasses the platform's controls.
// Usage: node platform/deploy/check-policy.mjs <service dir>
//
// These are static checks on source text. They catch mistakes and shortcuts in
// honest code (including code an AI agent wrote); they are not a sandbox.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { allManifests, loadManifest, ROOT } from "./manifest.mjs";

const dir = path.resolve(process.argv[2] ?? ".");
const m = loadManifest(dir);
const isPlatform = m.id === "platform";
const problems = [];
const fail = (file, line, msg) => problems.push(`${path.relative(ROOT, file)}:${line}  ${msg}`);

// Environment variables every service receives from the deploy pipeline.
const INJECTED = new Set([
  "NODE_ENV", "PORT", "DATABASE_URL", "PUBLIC_URL", "PLATFORM_URL", "PLATFORM_INTERNAL_URL", "PLATFORM_APP_TOKEN",
  "GIT_SHA", "WORKOS_CLIENT_ID", "WORKOS_API_KEY", "WORKOS_COOKIE_PASSWORD", "WORKOS_ORGANIZATION_ID",
]);
const namespaces = new Set(allManifests().map((x) => x.id));

function* walk(d) {
  for (const name of readdirSync(d)) {
    if (["node_modules", ".next", "generated"].includes(name)) continue;
    const p = path.join(d, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (/\.(ts|tsx|mjs|js)$/.test(name)) yield p;
  }
}

// 1. Sign-in: the service must use the platform middleware, unmodified.
const mw = path.join(dir, "src/middleware.ts");
if (!existsSync(mw) || !/export default platformMiddleware\(/.test(readFileSync(mw, "utf8"))) {
  fail(mw, 1, "must `export default platformMiddleware(...)` so every route requires SSO");
} else if (!isPlatform && /tokenAuthenticated/.test(readFileSync(mw, "utf8"))) {
  fail(mw, 1, "apps may not exempt routes from SSO");
}

const src = path.join(dir, "src");
for (const file of walk(src)) {
  const isSeed = /(^|\/)seed\.ts$/.test(file);
  readFileSync(file, "utf8").split("\n").forEach((text, i) => {
    const n = i + 1;
    if (/^\s*(\/\/|\*|\/\*)/.test(text)) return;

    // 2. Permissions: only ones this service declared (the shared header may check platform ones).
    for (const [, perm] of text.matchAll(/["'`]([a-z][a-z0-9-]*:[a-z_.]+)["'`]/g)) {
      const ns = perm.split(":")[0];
      if (!namespaces.has(ns)) continue;
      if (ns !== m.id) fail(file, n, `checks "${perm}", which belongs to another service`);
      else if (!(perm in m.permissions)) fail(file, n, `uses permission "${perm}" that platform.yaml does not declare`);
    }
    if (!isPlatform && /`\$\{[^}]+\}:/.test(text) && /permission|can\(|assertCan\(/.test(text)) {
      fail(file, n, "builds a permission name dynamically; write it out so it can be checked");
    }

    // 3. Data changes go through the gateway: writes only on the transaction client it hands out.
    if (!isPlatform && !isSeed && /\bdb\.\w+\.(create|createMany|update|updateMany|upsert|delete|deleteMany)\(/.test(text)) {
      fail(file, n, "writes to the database outside runAction(); use the `tx` the gateway passes in");
    }
    if (!isPlatform && /\$(executeRaw|queryRaw)(Unsafe)?\b/.test(text)) fail(file, n, "raw SQL is not allowed in apps");

    // 4. Apps do not handle identity, sessions or the audit store themselves.
    if (!isPlatform) {
      if (/from ["']@workos-inc\//.test(text)) fail(file, n, "imports WorkOS directly; use @platform/sdk/session");
      if (/\bcookies\(\)|from ["']next\/headers["']/.test(text)) fail(file, n, "reads cookies/headers directly; use @platform/sdk/session");
      if (/\bsetAuditSink\(/.test(text) && !isSeed) fail(file, n, "replaces the audit sink outside the seed");
      if (/\bfetch\(/.test(text)) fail(file, n, "calls an external service; declare a connector in platform.yaml first (not supported yet)");
    }

    // 5. Configuration: only injected variables or declared secrets.
    for (const [, name] of text.matchAll(/process\.env\.([A-Z0-9_]+)/g)) {
      if (!INJECTED.has(name) && !m.secrets.includes(name)) fail(file, n, `reads ${name}, which is not a declared secret`);
    }
  });
}

// 6. Sensitive fields: the clear value may only leave through revealField().
for (const ref of m.data?.sensitiveFields ?? []) {
  const field = ref.split(".").pop();
  for (const file of walk(src)) {
    if (/(^|\/)seed\.ts$/.test(file)) continue;
    readFileSync(file, "utf8").split("\n").forEach((text, i) => {
      if (!new RegExp(`\\.${field}\\b`).test(text)) return;
      if (/mask\(/.test(text) || /load:/.test(text)) return;
      fail(file, i + 1, `reads sensitive field ${ref} without mask() or revealField()`);
    });
  }
}

if (problems.length) {
  console.error(`Policy check failed for "${m.id}":\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(`Policy check passed for "${m.id}" (${Object.keys(m.permissions).length} permissions, ${m.secrets.length} secrets).`);

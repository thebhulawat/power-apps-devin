#!/usr/bin/env node
// Makes WorkOS match the manifests: creates each declared permission, creates
// each role, and sets every role's permissions to the union of what all
// manifests grant it. Run by the deploy pipeline; safe to re-run.
import { allManifests } from "./manifest.mjs";
import { listAll, workos } from "./workos.mjs";

const manifests = allManifests();
const declared = Object.assign({}, ...manifests.map((m) => m.permissions));
const grants = {};
for (const m of manifests)
  for (const [role, perms] of Object.entries(m.roles)) {
    grants[role] ??= new Set();
    perms.forEach((p) => grants[role].add(p));
  }

const existing = new Map((await listAll("/authorization/permissions")).map((p) => [p.slug, p]));
for (const [slug, name] of Object.entries(declared)) {
  if (!existing.has(slug)) {
    await workos("/authorization/permissions", { method: "POST", body: { slug, name } });
    console.log(`+ permission ${slug}`);
  }
}

const roles = new Map((await workos("/authorization/roles")).data.map((r) => [r.slug, r]));
for (const [slug, perms] of Object.entries(grants)) {
  if (!roles.has(slug)) {
    await workos("/authorization/roles", { method: "POST", body: { slug, name: slug[0].toUpperCase() + slug.slice(1) } });
    console.log(`+ role ${slug}`);
  }
  const want = [...perms].sort();
  const have = [...(roles.get(slug)?.permissions ?? [])].sort();
  if (want.join() !== have.join()) {
    await workos(`/authorization/roles/${slug}/permissions`, { method: "PUT", body: { permissions: want } });
    console.log(`~ role ${slug}: ${want.length} permissions`);
  }
}
console.log(`WorkOS in sync: ${Object.keys(declared).length} permissions, ${Object.keys(grants).length} roles.`);

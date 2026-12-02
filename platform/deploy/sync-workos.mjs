#!/usr/bin/env node
// Makes WorkOS match the manifests: creates each declared permission, creates
// each role, and sets every role's permissions to the union of what all
// manifests grant it. Run by the deploy pipeline; safe to re-run.
import { allManifests } from "./manifest.mjs";
import { listAll, workos } from "./workos.mjs";

const manifests = allManifests();
const declared = Object.assign({}, ...manifests.map((m) => m.permissions));
const descriptions = Object.assign({}, ...manifests.map((m) => m.roleDescriptions ?? {}));
const grants = {};
for (const m of manifests)
  for (const [role, perms] of Object.entries(m.roles)) {
    grants[role] ??= new Set();
    perms.forEach((p) => grants[role].add(p));
  }

const existing = new Map((await listAll("/authorization/permissions")).map((p) => [p.slug, p]));
for (const [slug, name] of Object.entries(declared)) {
  // WorkOS shows a short name and a description; the manifest sentence is the description.
  const body = { name: slug.split(":")[1].replace(/[._]/g, " ") + ` (${slug.split(":")[0]})`, description: name };
  const have = existing.get(slug);
  if (!have) {
    await workos("/authorization/permissions", { method: "POST", body: { slug, ...body } });
    console.log(`+ permission ${slug}`);
  } else if (have.name !== body.name || have.description !== body.description) {
    await workos(`/authorization/permissions/${slug}`, { method: "PATCH", body });
    console.log(`~ permission ${slug}`);
  }
}

const roles = new Map((await workos("/authorization/roles")).data.map((r) => [r.slug, r]));
for (const [slug, perms] of Object.entries(grants)) {
  if (!roles.has(slug)) {
    await workos("/authorization/roles", { method: "POST", body: { slug, name: slug[0].toUpperCase() + slug.slice(1) } });
    console.log(`+ role ${slug}`);
  }
  if (descriptions[slug] && roles.get(slug)?.description !== descriptions[slug]) {
    await workos(`/authorization/roles/${slug}`, { method: "PATCH", body: { description: descriptions[slug] } });
    console.log(`~ role ${slug}: description`);
  }
  const want = [...perms].sort();
  const have = [...(roles.get(slug)?.permissions ?? [])].sort();
  if (want.join() !== have.join()) {
    await workos(`/authorization/roles/${slug}/permissions`, { method: "PUT", body: { permissions: want } });
    console.log(`~ role ${slug}: ${want.length} permissions`);
  }
}
console.log(`WorkOS in sync: ${Object.keys(declared).length} permissions, ${Object.keys(grants).length} roles.`);

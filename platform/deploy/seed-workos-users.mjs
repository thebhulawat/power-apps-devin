#!/usr/bin/env node
// Prototype only: creates demo people in the WorkOS organization.
// - @example.com is the organization's verified domain, so these sign in through
//   the organization's SSO connection (the WorkOS Test Identity Provider).
// - With PASSWORD_DOMAIN set, a second copy is created on that domain with a
//   password, for automated tests that cannot drive the Test Identity Provider.
// In production people come from the company identity provider (SSO + directory sync).
import { listAll, workos } from "./workos.mjs";

const password = process.env.DEMO_PASSWORD;
const passwordDomain = process.env.PASSWORD_DOMAIN;
if (passwordDomain && !password) throw new Error("Set DEMO_PASSWORD (not committed).");

const PEOPLE = [
  ["Ana", "Analyst", "ana@example.com", "analyst"],
  ["Ben", "Analyst", "ben@example.com", "analyst"],
  ["Priya", "Approver", "priya@example.com", "approver"],
  ["Omar", "Approver", "omar@example.com", "approver"],
  ["Ada", "Admin", "ada@example.com", "admin"],
];
if (passwordDomain) PEOPLE.push(...PEOPLE.map(([f, l, e, r]) => [f, l, e.replace("example.com", passwordDomain), r]));

const org = process.env.WORKOS_ORGANIZATION_ID ?? (await workos("/organizations")).data[0].id;
const users = new Map((await listAll("/user_management/users")).map((u) => [u.email, u]));
const members = new Map(
  (await listAll(`/user_management/organization_memberships?organization_id=${org}`)).map((m) => [m.user_id, m])
);
for (const [first_name, last_name, email, role_slug] of PEOPLE) {
  const user =
    users.get(email) ??
    (await workos("/user_management/users", {
      method: "POST",
      body: { email, first_name, last_name, email_verified: true, ...(email.endsWith("@example.com") ? {} : { password }) },
    }));
  const m =
    members.get(user.id) ??
    (await workos("/user_management/organization_memberships", {
      method: "POST",
      body: { user_id: user.id, organization_id: org, role_slug },
    }));
  if (m.role?.slug !== role_slug)
    await workos(`/user_management/organization_memberships/${m.id}`, { method: "PUT", body: { role_slug } });
  console.log(`${email} -> ${role_slug}`);
}
console.log(`Organization: ${org}`);

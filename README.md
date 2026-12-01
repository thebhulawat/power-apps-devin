# Internal tools platform, built with Devin

**What this demo aims to show:** with a tool like Devin, a small team can build something
ambitious fast, and have it be secure and governed rather than vibe coded.

Generating app code is cheap. What Power Apps really sells is the platform around the
code: sign-in, roles, audit, controlled deployment. So this repo is a small version of
that platform, with two apps running on it. The platform, the Refunds app and the AWS
deploy came out of one Devin session of about three hours; the KYC app was built by a
second Devin session from [a one-page guide](docs/NEW_APP.md), without touching the platform.

## How untrusted app code stays inside governed boundaries

![Architecture: AI-written app code in orange, platform-owned controls in blue](docs/architecture.png)

Orange is what Devin writes. Blue is what it cannot skip: sign-in, permission checks, masking, the audit log, declared secrets, and a pipeline that refuses to deploy code that steps outside its manifest. Dashed boxes are not built.

## Live

| Service | URL | Sign in as |
| --- | --- | --- |
| Launcher, audit log, roles | [platform](https://in-9f8f189066a0443fb851c85d0e4a58f1.ecs.us-east-1.on.aws) | `ada@example.com` (admin) |
| Refunds | [refunds](https://in-bb6e60a28bdb485cb1a94ea9b0540461.ecs.us-east-1.on.aws) | `ana@example.com` (analyst) |
| KYC review | [kyc](https://in-960fcf67931b41eeb03d3ed20895bfe2.ecs.us-east-1.on.aws) | `priya@example.com` (approver) |

Each is its own service on Amazon ECS Express Mode. Sign-in is company SSO through the
WorkOS Test Identity Provider. All data is fake.

## What every app gets from the platform

| Capability | How it is enforced |
| --- | --- |
| **SSO only** | WorkOS AuthKit. The SDK middleware protects every route; an app cannot opt out |
| **Roles and permissions** | Declared in each app's `platform.yaml`, synced to WorkOS, checked on the server for every action. Hiding a button is not the control |
| **Two-person approval** | Larger refunds and high-risk KYC cases need a second, different approver |
| **Audit log** | Every change goes through `runAction()`, which checks permission and writes to the platform's append-only log. Admins also see sign-ins and role changes from WorkOS |
| **Masked sensitive fields** | Masked on the server; a reveal needs a permission and is logged |
| **Policy check in CI** | `npm run policy` fails the build if an app uses an undeclared permission or secret, writes outside the gateway, handles sessions itself, or reads a sensitive field unmasked |
| **Controlled deploy** | Push to `main`: tests, policy check, container build, deploy to its own HTTPS URL, listed in the launcher. GitHub reaches AWS through OIDC, no stored keys |
| **App launcher** | People see only the apps their role can open |

## Layout

| Folder | What it is |
| --- | --- |
| `platform/` | Control plane service, the SDK apps import (`platform/sdk/`), and deploy tooling (`platform/deploy/`) |
| `apps/refunds/`, `apps/kyc/` | The apps. `brief.md` has the rules, `platform.yaml` the declaration |
| `docs/` | [Key decisions](docs/KEY_DECISIONS.md), [adding an app](docs/NEW_APP.md), [set up and run it yourself](docs/SETUP.md), [Power Apps findings](docs/POWER_APPS_FINDINGS.md) |

```bash
npm install && npm run setup && npm run dev     # needs WorkOS keys, see docs/SETUP.md
npm test && npm run lint && npm run policy
```

## What it does not do

- **No sandbox.** The policy check is static analysis of honest code, not isolation. Apps are separate containers but share one execution role.
- **Audit is not atomic across services.** A failed audit write rolls the change back; a crash in between can leave an audit row for a change that did not commit.
- **No database provisioning.** Each service uses seeded SQLite inside its container, reset on each deploy, including the audit log. A managed database per app is not built.
- **Sign-out reaches other apps' open pages within 5 minutes** (token expiry); changes and reveals are refused at once.
- **Deploy on push is not yet verified end to end**; the live services were deployed by running the same script by hand.
- **No connector provisioning** (SaaS or company data sources), directory sync, visual builder, preview URLs or audit export to a SIEM.

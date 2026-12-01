# Internal tools platform (prototype)

A proof of concept for the question "can a fintech team build its internal tools
with Devin instead of Power Apps?". The premise: generating app code is cheap.
What Power Apps really sells is the platform around the code: sign-in, roles,
audit, deployment. So this repo is a small version of that platform, plus one
app (Refunds) built on it.

```
            WorkOS (SSO, users, roles, permissions)
                 |                      |
        platform/  (control plane)   apps/refunds/  (one app)
        - app launcher + registry    - its own service, database and URL
        - audit API + audit viewer   - platform.yaml declares what it needs
        - roles & permissions page   - imports platform/sdk for everything shared
                 ^                      |
                 +---- audit events ----+
```

| Folder | What it is |
| --- | --- |
| `platform/` | Control plane service: launcher, audit log, roles page |
| `platform/sdk/` | What apps import: sign-in middleware, permission checks, the action gateway, masking, shared UI |
| `platform/deploy/` | Policy check, WorkOS sync, Dockerfile, AWS deploy scripts |
| `apps/refunds/` | The Refunds app. `brief.md` has its rules, `platform.yaml` its declaration |
| `docs/` | [Key decisions](docs/KEY_DECISIONS.md), [adding an app](docs/NEW_APP.md), [Power Apps findings](docs/POWER_APPS_FINDINGS.md) |

## What the platform gives every app

| Power Apps capability | Here |
| --- | --- |
| Entra ID sign-in | WorkOS AuthKit. The SDK middleware protects every route; an app cannot opt out |
| Security roles | Roles and permissions are declared in `platform.yaml`, synced to WorkOS, and arrive in the session. The server checks them on every action |
| Dataverse auditing | Every change goes through `runAction()`, which checks permission and writes to the platform's append-only audit log. If the audit write fails, the change is rolled back |
| Column security | Sensitive fields are masked on the server; a reveal needs a permission and is logged |
| Environments + publish | Push to `main`: tests, policy check, container build, deploy to Amazon ECS Express Mode with an AWS HTTPS URL, registered in the launcher |
| DLP / admin policies | `npm run policy` fails the build if app code uses an undeclared permission or secret, writes to the database outside the gateway, handles sessions itself, or reads a sensitive field unmasked |

## Run locally

Needs Node 22 and a free WorkOS staging environment.

```bash
npm install
# create platform/.env.local and apps/refunds/.env.local (see below)
npm run workos:sync     # pushes roles + permissions from platform.yaml files to WorkOS
npm run setup           # creates and seeds both SQLite databases
npm run dev             # platform on :3000, Refunds on :3001
npm test && npm run lint && npm run policy
```

`.env.local` for both services:

```
WORKOS_CLIENT_ID=...
WORKOS_API_KEY=...
WORKOS_ORGANIZATION_ID=...   # the company's organization; sign-in only offers its SSO
WORKOS_COOKIE_PASSWORD=<32+ random characters, same in both>
PLATFORM_URL=http://localhost:3000
PUBLIC_URL=http://localhost:3000        # :3001 for Refunds
```

Platform only: `PLATFORM_SIGNING_SECRET=<random>` and
`APP_URLS={"refunds":"http://localhost:3001"}`.
Refunds only: `PLATFORM_APP_TOKEN=refunds.<HMAC>` (see `platform/src/lib/app-tokens.ts`).

In WorkOS, add `http://localhost:3000/callback` and `http://localhost:3001/callback`
as redirect URIs, then run `node platform/deploy/seed-workos-users.mjs` to create
the demo people (Ana and Ben are analysts, Priya and Omar approvers, Ada admin).
All data is fake.

## Deploy

One-time, by a platform admin: `platform/deploy/bootstrap-aws.sh` creates the ECS
cluster, image repositories, IAM roles, a role GitHub assumes through OIDC (no AWS
keys in GitHub) and the secrets in SSM Parameter Store. Set the repository
variable `AWS_DEPLOY_ROLE_ARN` it prints.

After that, `.github/workflows/deploy.yml` runs on every push to `main`. The same
step can be run by hand: `platform/deploy/deploy.sh apps/refunds`.

## What this prototype does not do

- **No sandbox.** The policy check is static analysis of honest code, not isolation. Each app is its own container with its own token, but all apps currently share one execution role.
- **Audit is not atomic across services.** The app's change and the platform's audit row are in two databases. A failed audit write rolls the change back; a crash in between can leave an audit row for a change that did not commit.
- **Each app keeps its own session, as is usual with SSO.** Signing out of one ends the person's sessions for every app at WorkOS. Changes and reveals re-check the session first, so they are refused at once; a page already open in another app stays readable until its access token expires (WorkOS default: 5 minutes; measured about 4.5).
- **Data is seeded SQLite inside the container**, reset on each deploy. The manifest declares the database; provisioning a real one per app is not built.
- **No directory sync, no connectors, no visual builder, no per-pull-request preview URLs, no audit export to a SIEM.**

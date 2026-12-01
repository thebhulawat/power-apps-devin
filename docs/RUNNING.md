# Run locally and deploy

## Run locally

Needs Node 22 and a free WorkOS staging environment.

```bash
npm install
# create platform/.env.local and apps/refunds/.env.local (see below)
npm run workos:sync     # pushes roles + permissions from platform.yaml files to WorkOS
npm run setup           # creates and seeds both SQLite databases
npm run dev             # platform on :3000, apps on the next ports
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

# Set up and run this yourself

Three ways to look at it, from least to most effort.

## 1. Use the live deploy (no setup)

The links are in the [README](../README.md#live). Signing in goes through the WorkOS
Test Identity Provider, which only opens in a browser that is signed in to the WorkOS
account that owns the environment. If you don't have that access, use option 2 with
your own free WorkOS account.

## 2. Run locally (about 15 minutes)

Needs Node 22 and a free [WorkOS](https://dashboard.workos.com) account.

**WorkOS, once.** In the staging environment:

1. Copy the **API key** and **Client ID** (API keys page).
2. Under Organizations, open the test organization that has the `example.com` domain
   and a Test Identity Provider SSO connection, and copy its **Organization ID**.
   If your environment has none, create an organization, add `example.com` as a
   verified domain, and add a Test Identity Provider connection.
3. Under Redirects, add the sign-in callbacks `http://localhost:3000/callback`,
   `http://localhost:3001/callback` and `http://localhost:3002/callback`, and the
   sign-out redirects `http://localhost:3000/sign-in`, `http://localhost:3001/sign-in`
   and `http://localhost:3002/sign-in`.

**Repo.**

```bash
git clone https://github.com/thebhulawat/power-apps-devin && cd power-apps-devin
npm install

export WORKOS_CLIENT_ID=client_...  WORKOS_API_KEY=sk_test_...  WORKOS_ORGANIZATION_ID=org_...

# writes .env.local for the platform and both apps
COOKIE=$(openssl rand -base64 32); SIGNING=$(openssl rand -base64 32)
env_for() { # folder, port, extra line
  printf '%s\n' "WORKOS_CLIENT_ID=$WORKOS_CLIENT_ID" "WORKOS_API_KEY=$WORKOS_API_KEY" \
    "WORKOS_ORGANIZATION_ID=$WORKOS_ORGANIZATION_ID" "WORKOS_COOKIE_PASSWORD=$COOKIE" \
    "PLATFORM_URL=http://localhost:3000" "PUBLIC_URL=http://localhost:$2" "${@:3}" > "$1/.env.local"
}
token() { SECRET=$SIGNING node -e 'const id=process.argv[1];console.log(id+"."+require("crypto").createHmac("sha256",process.env.SECRET).update("app:"+id).digest("base64url"))' "$1"; }
env_for platform 3000 "PLATFORM_SIGNING_SECRET=$SIGNING" \
  'APP_URLS={"refunds":"http://localhost:3001","kyc":"http://localhost:3002"}'
env_for apps/refunds 3001 "PLATFORM_APP_TOKEN=$(token refunds)"
env_for apps/kyc 3002 "PLATFORM_APP_TOKEN=$(token kyc)"

npm run workos:sync                          # roles and permissions from every platform.yaml
node platform/deploy/seed-workos-users.mjs   # the five demo people
npm run setup                                # creates and seeds the SQLite databases
npm run dev                                  # platform :3000, Refunds :3001, KYC :3002
```

**Sign in.** Open <http://localhost:3000> in the browser where you are signed in to the
WorkOS dashboard. Enter one of the emails below; on the Test Identity Provider screen
keep the email and fill in the first and last name, then continue.

| Email | Role | What to try |
| --- | --- | --- |
| `ana@example.com` | analyst | Approve a refund up to $500; over $500 she can only propose. Sensitive fields stay masked |
| `priya@example.com` | approver | Reveal a masked field; second-approve Ana's proposal (not her own) |
| `ada@example.com` | admin | No decision buttons; audit log per app, sign-in events, roles and permissions |

`ben@example.com` (analyst) and `omar@example.com` (approver) also exist.

**Checks.** `npm test && npm run lint && npm run policy`. To see the policy check
fail, use a permission in an app that its `platform.yaml` does not declare.

**If something goes wrong**

- *Sign-in ends on a WorkOS error page:* the name fields on the Test Identity Provider
  screen were left empty, or the callback URL is not in Redirects.
- *"Too many sign-ins are pending in this browser":* WorkOS allows about 16 unfinished
  sign-ins per browser in 4 hours. Use another browser profile.
- *Start again with clean data:* `npm run setup`.

## 3. Deploy to your own AWS account

Needs the AWS CLI with admin credentials, Docker, and the GitHub CLI signed in (`gh auth login`); the bootstrap asks GitHub how it identifies your repository to AWS. Without `gh`, set `GITHUB_OIDC_SUB_PREFIX=repo:<owner>/<repo>` instead. Costs a few dollars a day while
running (three small ECS services and a load balancer).

```bash
export GITHUB_REPO=<owner>/<your fork>   # plus the three WORKOS_ variables from above
platform/deploy/bootstrap-aws.sh         # one time: cluster, roles, GitHub OIDC role, secrets
npm run workos:sync
platform/deploy/deploy.sh platform
for app in apps/*/; do platform/deploy/deploy.sh "${app%/}"; done
node platform/deploy/seed-workos-users.mjs   # if you skipped option 2
```

Each deploy prints the service's HTTPS URL, registers its sign-in and sign-out URLs
in WorkOS, and lists the app in the launcher. To deploy on every push to `main`, set the repository variable
`AWS_DEPLOY_ROLE_ARN` to the value `bootstrap-aws.sh` prints.

To add your own app, give Devin [docs/NEW_APP.md](NEW_APP.md) and a brief.

# Adding a new app to the platform

Refunds (`apps/refunds`) is the worked example; copy its shape. `<app>` is the
app id: lowercase, no spaces (for example `vendors`). Do not change `platform/`
to build an app.

1. **Brief.** `apps/<app>/brief.md`: business problem, roles, numbered rules, data fields, statuses. Every rule becomes code (step 4) and a test (step 6).
2. **Declaration.** `apps/<app>/platform.yaml`: id, name, owner, permissions (`<app>:<action>`, always including `<app>:view`), which roles get them, sensitive fields, secrets, health check path.
3. **Data.** `apps/<app>/prisma/schema.prisma` with the app's own tables, and a seed with fake data. No history or audit columns; the platform audit log is the history.
4. **Rules.** `src/<app>/service.ts`. Every change goes through `runAction()` from `@platform/sdk/gateway`, using the `tx` it passes in. Throw `RuleError` for rule violations. Two-person approval uses `requestApproval` / `decideApproval` from `@platform/sdk/approvals`.
5. **Pages.** `src/middleware.ts` is exactly `export default platformMiddleware()`; `src/app/sign-in/page.tsx` and `src/app/callback/route.ts` are the one-line re-exports Refunds has. Pages use `RecordList`, `DetailView`, `ActionPanel` and `SensitiveField` from `@platform/sdk/ui`. Pass sensitive values through `mask()`; reveal through `revealField()`. Hiding a button with `can()` is convenience; the service is the control. Server actions get the person from `getUserForChange()` (re-checks the session with WorkOS); pages use `getCurrentUser()`.
6. **Tests.** One test per numbered rule, one showing a role without permission gets `PermissionError`, one showing each action writes one audit event.
7. **Check.** `npm run policy && npm run lint && npm test`. The policy check fails if the code uses a permission or secret the declaration does not list, writes outside the gateway, or reads a sensitive field unmasked.
8. **Ship.** Run `npm install` so `package-lock.json` picks up the new workspace, then merge. Nothing else to register: the root scripts, the image build and the deploy workflow pick up every folder under `apps/`. The pipeline syncs the permissions to WorkOS, deploys the service on its own URL and lists it in the launcher.

Details the steps above assume (found by having a separate Devin session build the KYC app from this guide):

- **Files to copy from Refunds unchanged:** `package.json` (name `<app>-app`, pick an unused dev port), `.env`, the tsconfig / eslint / next / postcss / vitest configs, `src/lib/db.ts`, `src/app/callback/route.ts`, `src/app/api/health/route.ts`, `src/app/layout.tsx`, `src/app/globals.css`, `tests/global-setup.ts`.
- **Reveal permission** must be named exactly `<app>:reveal`; `revealField()` checks that name.
- **Seed** must also write `prisma/seed-audit.json` (the history for the seeded records); the platform seed imports it, which is why app setup runs before platform setup.
- **Two-person approval** needs the `ApprovalRequest` model in the app schema; copy it from `apps/refunds/prisma/schema.prisma`.
- **Tests** get people from `SAMPLE_USERS` and stub the audit log the way `apps/refunds/tests/rules.test.ts` does.

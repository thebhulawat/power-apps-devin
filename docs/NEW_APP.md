# Adding a new app to the platform

Refunds (`apps/refunds`) is the worked example; copy its shape. `<app>` is the
app id: lowercase, no spaces (for example `vendors`). Do not change `platform/`
to build an app.

1. **Brief.** `apps/<app>/brief.md`: business problem, roles, numbered rules, data fields, statuses. Every rule becomes code (step 4) and a test (step 6).
2. **Declaration.** `apps/<app>/platform.yaml`: id, name, owner, permissions (`<app>:<action>`, always including `<app>:view`), which roles get them, sensitive fields, secrets, health check path.
3. **Data.** `apps/<app>/prisma/schema.prisma` with the app's own tables, and a seed with fake data. No history or audit columns; the platform audit log is the history.
4. **Rules.** `src/<app>/service.ts`. Every change goes through `runAction()` from `@platform/sdk/gateway`, using the `tx` it passes in. Throw `RuleError` for rule violations. Two-person approval uses `requestApproval` / `decideApproval` from `@platform/sdk/approvals`.
5. **Pages.** `src/middleware.ts` is exactly `export default platformMiddleware()`; `src/app/sign-in/page.tsx` and `src/app/callback/route.ts` are the one-line re-exports Refunds has. Pages use `RecordList`, `DetailView`, `ActionPanel` and `SensitiveField` from `@platform/sdk/ui`. Pass sensitive values through `mask()`; reveal through `revealField()`. Hiding a button with `can()` is convenience; the service is the control.
6. **Tests.** One test per numbered rule, one showing a role without permission gets `PermissionError`, one showing each action writes one audit event.
7. **Check.** `npm run policy && npm run lint && npm test`. The policy check fails if the code uses a permission or secret the declaration does not list, writes outside the gateway, or reads a sensitive field unmasked.
8. **Ship.** Add the app to the workspace list in the root `package.json` and a `deploy.sh apps/<app>` line in `.github/workflows/deploy.yml`, then merge. The pipeline syncs the permissions to WorkOS, deploys the service and lists it in the launcher.

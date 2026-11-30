# Adding a new app to the platform

Follow these steps in order. The Refunds app (`src/apps/refunds`) is the worked
example; copy its shape. Do not add app-specific code to `src/platform`, with one
exception: the permission map (step 3).

`<app>` below is the app id: lowercase, no spaces (for example `vendors`).

## 0. Write the brief

Create `src/apps/<app>/brief.md` with: business problem, roles, rules (numbered),
data fields, statuses. See `src/apps/refunds/brief.md`. Every numbered rule must
end up as code in step 4 and a test in step 7.

## 1. Data model

Add a model to `prisma/schema.prisma` under "App tables". Requirements:
- `id String @id` (human-readable ids like `VN-1001` work well in the UI)
- `status String`
- do not add your own history or audit columns; the platform audit log is the history.

## 2. Seed data

Create `src/apps/<app>/seed.ts` exporting `seed<App>()` (see `refunds/seed.ts`),
then call it from `prisma/seed.ts`. Fake data only.

## 3. Permissions

Edit `src/platform/permissions.ts`. Add `"<app>:<action>"` strings to each role:
- `<app>:view` for every role that may open the app (controls the home page too)
- one entry per mutating action
- `<app>:reveal` for roles allowed to reveal sensitive fields

## 4. Service (all business rules live here)

Create `src/apps/<app>/service.ts`. Rules:
- Reads call `assertCan(user.role, "<app>:view")`.
- **Every mutation goes through `runAction()` from `@/platform/gateway`.** It
  checks the permission, runs your change and writes the audit row in one
  transaction. Never call `db.<model>.update/create/delete` outside it.
- Inside `runAction`, use the `tx` argument for writes and return
  `{ before, after, result }`. Do not put sensitive values in `before`/`after`.
- Throw `RuleError` for rule violations (wrong status, missing note, threshold).
- Two-person approval: call `requestApproval(tx, ...)` in the proposing action
  and `decideApproval(tx, ...)` in the deciding action
  (`@/platform/approvals`). The helper enforces "approver role" and "different
  person"; do not re-implement it.
- Export an `ACTIONS` map from action id to function.

## 5. Server action

Create `src/apps/<app>/actions.ts` (`"use server"`), copied from
`refunds/actions.ts`. It resolves the current user with `getCurrentUser()`,
calls the service and returns `{ ok: true }` or `{ ok: false, error }`.
Never accept a user id or role from the client.

## 6. Manifest and UI

Create `src/apps/<app>/manifest.tsx` exporting an `AppManifest`
(`@/platform/registry`):
- `id`, `name`, `description`, `viewPermission`, `statuses` (value, label, tone)
- `sensitiveFields`: field name to `{ recordType, load(recordId) }`
- `ListPage`: return `<RecordList>` (search, status chips, badges, counts bar).
  Pass sensitive values through `mask()` first.
- `DetailPage`: return `<DetailView>` with `fields`, and an `<ActionPanel>`
  whose `run` is your server action bound to the record id. Use
  `<SensitiveField>` for sensitive values. History is rendered automatically.
- Choose which buttons to show with `can()`, but treat that as convenience: the
  service is the control.

Register it in `src/apps/index.ts`:

```ts
import { vendorsApp } from "./vendors/manifest";
registerApp(vendorsApp);
```

No files under `src/app` are needed. Routes `/apps/<app>` and
`/apps/<app>/<recordId>` and the home page tile come from the registry.

## 7. Tests

Add `tests/<app>.test.ts` modelled on `tests/rules.test.ts`. Minimum:
- one test per numbered rule in the brief
- a role without permission gets `PermissionError` and no audit row is written
- each action writes exactly one audit row with the right actor and record

## 8. Verify

```bash
npm run setup   # recreates the database and seeds it
npm test
npm run dev
```

In the browser: sign in as each role, walk each rule in the brief, then
open **Audit log** as an admin and confirm each step is there.

## Platform reference

| Need | Use |
|---|---|
| Current user | `getCurrentUser()` in `@/platform/session` (server session set at `/login`) |
| Permission check | `can` / `assertCan` in `@/platform/permissions` |
| Mutation + audit | `runAction` in `@/platform/gateway` |
| Two-person approval | `requestApproval`, `decideApproval` in `@/platform/approvals` |
| Masking and reveal | `mask`, `canReveal` in `@/platform/sensitive`; `<SensitiveField>` |
| List, detail, actions, history | `@/platform/ui/*` |
| Audit log | `/audit`, admin only; append-only by code and by DB triggers |

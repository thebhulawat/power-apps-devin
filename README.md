# Internal tools platform (prototype)

A small platform for internal apps, plus one app (Refunds) built on it. Every
app gets users and roles, a server-enforced permission map, an append-only audit
log, two-person approvals and masked sensitive fields.

```bash
npm install && npm run setup && npm run dev   # http://localhost:3000
npm test
```

All data is fake and seeded. Sign in at `/login` with any seeded account (`ana@`, `ben@`, `priya@`, `omar@`, `ada@example.test`); the shared prototype password is `Demo-Refunds-2026`. Company SSO is not wired in.

- `src/platform`: shared control plane and UI
- `src/apps/refunds`: the Refunds app (`brief.md` describes its rules)
- `docs/NEW_APP.md`: how to add another app
- `docs/POWER_APPS_FINDINGS.md`: notes from generating the same app in Power Apps

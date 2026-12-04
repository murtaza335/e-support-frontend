# NUST E-Support frontend (v2)

Web app for filing, tracking and resolving complaints at NUST. It talks to the v2 API; what each person sees and can do comes from the API's permission map and each complaint's `allowedActions`, never from a role name.

Next.js 15 (App Router), React 19, TypeScript, Tailwind v4, TanStack Query, Zod, socket.io-client, Recharts, Vitest.

## Run it

```bash
npm install
cp .env.example .env.local     # optional: every setting has a default
npm run dev                    # http://localhost:3000
```

In development `/v2/*` is forwarded to the API (`V2_PROXY_TARGET`), so sign-in cookies belong to `localhost`. To use a local backend see `.env.example`; `scripts/seed-local-demo.mjs` fills one with demo data.

## Check it

```bash
npm run check    # lint and types
npm test         # unit and screen tests
npm run build    # production build
```

CI runs the same four steps (`.github/workflows/ci.yml`).

## Where things are

| Path | What |
| --- | --- |
| `src/lib/api/` | The only place that calls the API: envelope, errors, session refresh, query keys |
| `src/features/permissions/` | Permission map, `can()`, the one menu list shared by sidebar, phone bar and page guards |
| `src/features/auth/` | Sign-in, recovery, session and revoked-session handling |
| `src/features/complaints/` | Lists, detail, actions, filing (for yourself and for others) |
| `src/features/notifications/` | Notifications page, live socket, toasts |
| `src/features/account/` | Profile, change password, backup codes |
| `src/features/admin/` | Departments, teams, categories, forms, users, roles, grants, audit log, access review |
| `src/features/analytics/` | Analytics and my performance |
| `src/components/` | Shared UI kit and the signed-in shell |
| `docs/` | Design, implementation plan, API spec (`docs/api/openapi.json`) and the guide PDF |

## Rules worth knowing

The full list is R1 to R11 in `docs/frontend-v2-implementation-plan.md`. The ones that bite most:

- Branch on status codes and structured fields (`invalidFields`, `missingKeys`, `blocked`), never on message text.
- Workflow actions send the complaint `version`; a 409 means someone else changed it first.
- Show buttons only for what `allowedActions` lists. Disable submit while a request is pending.
- No tokens or personal data in logs. API and socket addresses come from configuration.

## Deploying

`next build` produces a standalone server. `NEXT_PUBLIC_` values are fixed at build time. The dev rewrite is off in production, so a reverse proxy must forward `/v2/*` to the API on the same origin as the app.

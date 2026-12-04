# AGENTS.MD: NUST E-Support frontend (v2)

Context and rules for AI agents and developers working in this repository. Detail lives in `docs/`: read `docs/frontend-v2-refactor-design.md` (what and why) and `docs/frontend-v2-implementation-plan.md` (rules R1 to R11, phases, open questions) before larger changes. The API contract is `docs/api/openapi.json` and `docs/NUST E-Support v2 Frontend Guide.pdf`.

## What this is

A web client for the NUST complaint system. People file complaints (for themselves, or for others through the complaint cell); teams work them; administrators manage departments, teams, categories, forms, users, roles and access. Everything is driven by the API's permission map and per-complaint `allowedActions`. There are no role names in the client.

## Stack

Next.js 15 (App Router, React 19), TypeScript (strict, `noUncheckedIndexedAccess`), Tailwind v4, TanStack Query v5, Zod, socket.io-client, Recharts, Radix Dialog via `radix-ui`, lucide-react, Vitest with Testing Library and jsdom. There is no tRPC, Clerk, Zustand or server code here: the browser talks to the v2 API directly.

## Layout (`src/`)

| Path | Purpose |
| --- | --- |
| `app/(app)/**` | Signed-in routes; the layout mounts `AppShell`. `app/signin` is the only public page. Pages are thin: a guard and one feature screen |
| `lib/api/` | `request()` (envelope, `ApiError`, one refresh and one retry), query keys, error helpers (`getInvalidFields`, `getMissingKeys`, `getInvalidUserIds`) |
| `features/<name>/` | `api.ts` (calls and Zod schemas), hooks, screens, tests next to the code |
| `components/ui/` | Button, Dialog, Field, Select, Table, Tabs, Badge, Pagination, states |
| `components/shell/` | Sidebar, mobile bar, top bar, availability switch |
| `utils/complaintAttachmentsUpload.tsx` | Cloudinary upload; the only `fetch` outside `lib/api` |

## Rules (full text in the plan)

1. Branch on HTTP status and structured fields (`invalidFields`, `invalidUserIds`, `missingKeys`, `blocked`), never on message text. Show `message` as given.
2. Show actions only from `allowedActions`. Menus and page guards come from the one `MENU` list in `features/permissions/menu.ts`. The API makes the real decision.
3. Workflow actions send the complaint `version`; comments, attachments and ratings do not. A 409 means stale: say so and offer a reload. Keep typed input on any error.
4. Disable submit while a request is pending. There are no idempotency keys.
5. Dates: complaint, count and audit filters use full date-times with an offset (`dateToOffsetIso`); analytics uses plain dates. Show local time.
6. `null` from analytics means nothing to measure: show a dash, never 0 (`lib/format.ts`).
7. Risky admin changes go through a preview first (`features/admin/impact/usePreviewedAction`); a `blocked` preview has no confirm button.
8. Secrets stay out of the cache and logs: tokens are httpOnly cookies, temporary passwords and backup codes live only in a dialog's state.
9. Addresses for the API and socket come from `src/env.js` (`NEXT_PUBLIC_V2_*`), never hard-coded.

## Commands

```bash
npm run dev        # dev server; /v2/* is proxied to V2_PROXY_TARGET
npm run check      # lint and types
npm test           # vitest
npm run build
```

Before finishing a change run `npm run check`, `npm test` and `npm run build`. The searches in plan phase 8 must stay empty:

```bash
grep -rnE "@trpc|@clerk|superjson|selected_team_id|escalated_level|issueOption" src
grep -rnE "role (===|!==) '(admin|manager|worker|employee)'" src
grep -rnE "\bfetch\(" src --include=*.ts --include=*.tsx | grep -vE "src/lib/api/|src/utils/complaintAttachmentsUpload|\.test\."
```

## Sign-in and sessions

See `auth-flow.txt`.

## Older notes

`docs/architecture/` and `docs/improvements/` describe the v1 app and are kept only as history.

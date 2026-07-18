# AGENTS.MD — ICT Support Frontend (Next.js 15)

> **Purpose**: This file serves as the canonical context & instruction set for AI agents (and human developers) working on this repository. It documents the architecture, conventions, domain model, and workflows. **Do not modify existing code** — only reference it.

---

## 1. Project Overview & Domain

### 1.1 High-Level Summary
A **role-based ICT ticketing system** for NUST (National University of Sciences & Technology). Students/faculty/staff (employees) submit complaints; support staff (workers, managers, admins) triage, assign, resolve, and close them. Real-time notifications (Socket.io) and role-based dashboards drive the workflow.

### 1.2 Core Domain Concepts
| Concept | Description |
|---------|-------------|
| **Complaint / Ticket** | Central entity. Has title, description, category hierarchy (Category → Subcategory → Issue Option), priority (low/medium/high/urgent), status workflow, attachments, comments, logs, assigned workers/teams. |
| **Status Workflow** | `waiting_assignment` → `assigned` / `in_queue` → `in_progress` → `resolved` → `closed` (or `reopened`). Special states: `need_attention`, `escalated_level_1/2`, `change_worker`. |
| **User Roles** | `employee` (submits tickets), `worker` (resolves assigned tickets), `manager` (assigns/forwards/edits team tickets), `admin` (global oversight, user/team management). |
| **Teams** | Workers belong to teams. Managers manage teams. Tickets can be assigned to workers or forwarded to teams. |
| **Submission Preference** | `on_site`, `remote`, `call_back` — how the employee wants to be contacted. |
| **Security Codes** | One-time login codes generated on first profile completion; used for password recovery. |
| **Notifications** | Real-time (Socket.io) + persistent (DB). Types: `COMPLAINT_CREATED`, `COMPLAINT_ASSIGNED`, `COMPLAINT_RESOLVED`, `COMPLAINT_CLOSED`, `COMPLAINT_REOPENED`, `COMMENT_ADDED`, `FEEDBACK_SUBMITTED`, `COMPLAINT_STATUS_CHANGED`, `WORKER_CHANGED`, `COMPLAINT_FORWARDED`, `COMPLAINT_DELETED`, `COMPLAINT_ACTIVATED`, `COMPLAINT_REJECTED`, `NEW_COMMENT`. |
| **Attachments** | Uploaded to Cloudinary via signed upload utility; separated into employee (initial) vs worker (resolution) groups. |

---

## 2. Tech Stack & Architecture

### 2.1 Core Stack
| Layer | Technology |
|-------|------------|
| **Framework** | Next.js 15 (App Router, React 19, Turbopack) |
| **Language** | TypeScript (strict, `noUncheckedIndexedAccess`) |
| **API Layer** | tRPC v11 (end-to-end type-safe RPC) |
| **Data Fetching** | @tanstack/react-query v5 (via tRPC integration) |
| **State (Global)** | Zustand (user metadata, role guards) |
| **State (Local/Forms)** | React Hook Form + Zod resolvers |
| **Auth** | Custom JWT (httpOnly cookies: `accessToken`, `refreshToken`) + Clerk (legacy, being phased out) |
| **Real-time** | Socket.io client (`socket.io-client` v4) |
| **Styling** | Tailwind CSS v4 (PostCSS), `lucide-react` icons, `framer-motion` for toasts/modals |
| **Charts** | Recharts |
| **Validation** | Zod (shared schemas via `fetchAndValidate`) |
| **Lint/Format** | ESLint (Next.js config), Prettier + `prettier-plugin-tailwindcss` |
| **Build Output** | `output: 'standalone'` (Docker/vercel) |

### 2.2 Folder Structure (src/)
```
src/
├── app/                          # Next.js App Router pages & layouts
│   ├── _components/              # Shared UI components (Navbar, Sidebar, Loader, Toasts, Modals, etc.)
│   ├── api/                      # Next.js route handlers (auth logout/refresh, tRPC endpoint)
│   ├── dashboard/                # Role-based dashboards (admin, manager, worker, employee)
│   ├── ticket/[id]/              # Ticket detail page (dynamic)
│   ├── newTicket/                # Complaint creation form
│   ├── MyProfile/, MyTeam/       # Profile & team management
│   ├── signin/, complete-profile/, waiting-for-approval/
│   └── layout.tsx                # Root layout: providers, auth hydration, sidebar/navbar
├── components/                   # (empty — shared UI lives in app/_components)
├── context/                      # React Context providers (ConfirmContext)
├── hooks/                        # Custom hooks (useSecurityCodes, etc.)
├── lib/                          # Pure utility maps (statusColorMap, priorityColorMap, complaintStatusLabelMap, responseSchema)
├── server/api/                   # tRPC server-side routers & procedures
│   ├── routers/                  # Domain routers (auth, complaints, dash, managerDash, workerDash, adminDash, user, team, notifications, performanceMetrics, locations)
│   ├── helpers/                  # fetchAndValidate, trpcStatusCodeMapping
│   ├── trpc.ts                   # tRPC init, context, procedures, middleware
│   └── root.ts                   # AppRouter composition
├── store/                        # Zustand store (user-metadata-store.ts)
├── trpc/                         # tRPC client setup (react.tsx, query-client.ts, server.ts)
├── types/                        # Zod schemas & TS types (enums, tickets, users, teams, notifications, categories, attachments, logs, responseTypes)
├── utils/                        # Upload helpers (complaintAttachmentsUpload, UploadProfileImage, playNotificationSound)
├── styles/globals.css            # Tailwind + custom CSS
├── middleware.ts                 # Next.js middleware (auth guard, token refresh, role-based redirects)
└── env.js                        # t3-env validated env vars
```

### 2.3 Path Aliases
- `~/` → `src/` (configured in `tsconfig.json` paths)

---

## 3. Code Conventions & Patterns

### 3.1 Component Guidelines
| Rule | Detail |
|------|--------|
| **Naming** | PascalCase for components (`Ticket.tsx`, `TicketFilterBar.tsx`). Co-located types in same file or `types/`. |
| **File Structure** | One component per file. Sub-components in same folder (e.g., `app/_components/tickets/`). |
| **Client/Server** | Default to **Server Components**. Add `'use client'` only when needed (hooks, browser APIs, interactivity). |
| **Design System** | Tailwind utility classes. No external UI kit (shadcn, MUI). Reusable primitives: `Loader`, `ToastProvider`, `ConfirmProvider`, `PopupImageViewer`, `Sidebar`, `Navbar`. |
| **Responsive** | Mobile-first. Breakpoints: `sm:`, `md:`, `lg:`, `xl:`. Use `hidden sm:block`, `sm:hidden` for differential rendering. |
| **Accessibility** | Semantic HTML, `aria-*` on modals/dropdowns, focus rings, keyboard navigation. |
| **Loading States** | `TicketSkeletonLoading` for lists; inline `Loader` component for full-page. |
| **Error Boundaries** | Not yet implemented — handle via `error.tsx` (Next.js) or conditional rendering in components. |

### 3.2 State Management
| Scope | Tool | Purpose |
|-------|------|---------|
| **Server/Cache** | TanStack Query (via tRPC) | All API data, caching, invalidation, optimistic updates. |
| **Global Client** | Zustand (`user-metadata-store`) | Current user metadata, role guards (`isAdmin()`, `isWorker()`, etc.), hydration from server. |
| **Local UI** | `useState` / `useReducer` | Form inputs, modal toggles, filter bars, expanded rows. |
| **Real-time** | Socket.io + React Context (`NotificationProvider`) | Push notifications → invalidate queries + show toasts. |
| **Auth Tokens** | httpOnly cookies (middleware + API routes) | Access/refresh tokens never touch localStorage. |

### 3.3 API Integration (tRPC)
- **Router per domain**: `auth`, `complaints`, `dash` (employee), `managerDash`, `workerDash`, `adminDash`, `user`, `team`, `notifications`, `performanceMetrics`, `locations`.
- **Procedures**: All `publicProcedure` (auth enforced in middleware + backend). Input validated via Zod.
- **Backend Calls**: tRPC procedures proxy to **external Express API** (`NEXT_PUBLIC_API_BASE_URL`). Uses `fetchAndValidate` helper:
  ```ts
  // Pattern in every router
  const validated = await fetchAndValidate(
    fetch(`${BASE_URL}/endpoint`, { headers: { Authorization: `Bearer ${ctx.token}` } }),
    ResponseSchema
  );
  ```
- **Error Mapping**: HTTP status → tRPC error codes via `trpcStatusCodeMapping`.
- **Client Usage**: `api.router.procedure.useQuery({ input }, { enabled, staleTime })` or `.useMutation({ onSuccess, onError })`.
- **Invalidation**: `utils.router.procedure.invalidate({ input })` after mutations; also triggered by Socket.io events.

### 3.4 Authentication & Middleware Flow
1. **Middleware** (`middleware.ts`) runs on protected routes (`/dashboard/*`, `/ticket*`, `/newTicket`, `/MyProfile`, `/`).
2. Reads `accessToken` + `refreshToken` from cookies.
3. If access token expired → calls `/api/auth/refresh` (proxies to Express `/api/auth/web/refresh`), sets new cookies.
4. Decodes JWT → extracts `role`. Enforces **role guard**: user can only visit `/dashboard/${role}`.
5. Root `/` redirects signed-in users to their dashboard.
6. **RootLayout** (server) hydrates user metadata via `userRouter.getUserMetadata` using access token → passes to `UserStoreHydrator` (client) → seeds Zustand store.

### 3.5 Real-time Notifications
- `NotificationProvider` (client) connects to `NEXT_PUBLIC_SOCKET_URL` on mount.
- Emits `registerUser` with `user.id`.
- Listens for events → calls `utils.xxx.invalidate()` + `addToast()`.
- Special event: `SESSION_REVOKED` → forces logout + redirect to `/signin`.

---

## 4. Agent Rules & Directives (For AI Models)

### 4.1 DO
- **Use existing patterns**: Copy the router/component/hook structure exactly.
- **Validate with Zod**: Every tRPC input/output uses Zod schemas from `src/types/`.
- **Use `fetchAndValidate`** for all backend calls in routers.
- **Invalidate queries** after mutations (both in `onSuccess` and via Socket.io listeners).
- **Role-check via Zustand**: `useIsAdmin()`, `useIsWorker()`, etc. — never decode JWT in components.
- **Mobile-first Tailwind**: Start with base classes, add `sm:`, `md:`, `lg:` overrides.
- **Keep components small**: Extract sub-components (e.g., `TicketFilterBar`, `AssignedWorkersCard`).
- **Use `api.useUtils()`** for cross-query invalidation.
- **Follow the FilterState pattern** for ticket lists (see `TicketsOnDash` + `TicketFilterBar`).
- **Run lint/typecheck** before finishing: `npm run check` (runs `next lint && tsc --noEmit`).

### 4.2 DON'T
- **Don't bypass tRPC** — never `fetch` directly in components; use `api.xxx.useQuery/Mutation`.
- **Don't store tokens in localStorage** — only httpOnly cookies.
- **Don't add new dependencies** without checking `package.json` first.
- **Don't mutate Zustand state directly** — use provided actions (`setMetadata`, `hydrateMetadata`, `clearMetadata`).
- **Don't hardcode colors** — use `priorityColorMap`, `complaintStatusColorMap`, `complaintStatusLabelMap`.
- **Don't create new context providers** unless absolutely necessary (prefer Zustand or props).
- **Don't use `any`** — strict TS config forbids it.
- **Don't skip `enabled` guards** on queries — always gate on `isLoaded && isSignedIn && isRole()`.

### 4.3 Routing Rules
- **App Router**: Pages under `src/app/` (e.g., `dashboard/admin/page.tsx`).
- **Dynamic routes**: `ticket/[id]/page.tsx` → `params.id` is string.
- **Role-based redirects**: Handled in middleware; pages assume correct role.
- **Navigation**: `useRouter().push()` for client transitions; `window.location.href` only for full reload (e.g., team switch).

### 4.4 Responsive Design Rules
- **Sidebar**: Desktop fixed (`md:flex`), mobile bottom nav (`md:hidden`).
- **Navbar**: Mobile hamburger → drawer; desktop inline.
- **Tables/Lists**: Card-based on mobile (`sm:hidden`), table/grid on desktop (`hidden sm:block`).
- **Modals**: Full-screen on mobile (`sm:absolute`, `bottom-0`, `w-full`), centered on desktop.
- **Touch targets**: Minimum 44×44px (`touch-manipulation`).

### 4.5 State Update Rules
- **Optimistic UI**: Update local state immediately (e.g., `markAsRead` in notifications), then mutate.
- **Query invalidation**: Prefer `invalidate()` over `setQueryData` for simplicity.
- **Debounced search**: `TicketFilterBar` uses 500ms debounce on search input.
- **Filter reset**: `resetFilters()` clears all + resets page to 1.

---

## 5. Common Workflows / How-To

### 5.1 Add a New Ticket View / Page
1. **Create page**: `src/app/ticket/new-view/page.tsx` (or under `dashboard/<role>/`).
2. **Define FilterState** (if list) in `TicketsOnDash` or new component.
3. **Add tRPC procedure** in appropriate router (e.g., `dashRouter` for employee, `managerDashRouter` for manager).
   - Input: Zod schema extending `filterParamsSchema` + pagination.
   - Call backend via `fetchAndValidate`.
   - Return validated response schema.
4. **Create/Reuse UI**: Use `TicketsOnDash` + `TicketFilterBar` + `Ticket` card.
5. **Wire query** in page:
   ```tsx
   const { data, isLoading } = api.dash.getComplainsEmp.useQuery(
     { page, limit, ...filters },
     { enabled: isLoaded && isSignedIn && isEmployee }
   );
   ```
6. **Handle pagination**: Pass `pagination` + `onPageChange` to `TicketsOnDash`.
7. **Add route to Sidebar** if needed (role-gated in `Sidebar.tsx` navItems).

### 5.2 Add a New API Endpoint Integration (tRPC Router)
1. **Define Zod schemas** in `src/types/responseTypes/` (request input + response output).
2. **Add router file** (or extend existing) in `src/server/api/routers/`:
   ```ts
   export const newRouter = createTRPCRouter({
     myProc: publicProcedure
       .input(z.object({ ... }))
       .query(async ({ ctx, input }) => {
         const validated = await fetchAndValidate(
           fetch(`${BASE_URL}/path`, { headers: { Authorization: `Bearer ${ctx.token}` } }),
           ResponseSchema
         );
         return validated;
       }),
   });
   ```
3. **Register in `root.ts`**: `new: newRouter`.
4. **Client usage**: `api.new.myProc.useQuery({ ... })` (auto-typed).

### 5.3 Add a New Ticket Action (Mutation)
1. **Backend**: Add mutation procedure in `complaintsRouter` (or role-specific router).
2. **Zod input**: Validate required fields (e.g., `complaintId`, `workerId[]`, `instruction`).
3. **Frontend**: In ticket detail page (`ticket/[id]/page.tsx`):
   - Add mutation hook: `api.complaints.assignComplainToWorkers.useMutation({ onSuccess: () => utils.complaints.getComplainInfo.invalidate({ id }) })`.
   - Wire to modal/button (e.g., `EditAssignmentPopup`).
   - Show toast on success/error via `useToast()`.

### 5.4 Add a New Real-time Notification Type
1. **Backend** emits Socket.io event (e.g., `TICKET_ESCALATED`).
2. **Frontend** (`NotificationProvider.tsx`): Add `case` in `switch (notif.type)`:
   ```ts
   case 'TICKET_ESCALATED':
     addToast(notif.message, 'warning', 'Ticket Escalated');
     await utils.managerDash.getTeamComplaints.invalidate();
     break;
   ```
3. **Types**: Add to `BackendNotification` type in `NotificationProvider`.

### 5.5 Add a New User Role / Dashboard
1. **Enum**: Update `userRolesEnum` in `src/types/enums.ts`.
2. **Middleware**: Add role to `targetDashboard` mapping + role guard.
3. **Zustand**: Add `isNewRole()` selector in `user-metadata-store.ts`.
4. **Dashboard page**: Create `src/app/dashboard/newrole/page.tsx` (copy worker/manager pattern).
5. **Router**: Create `newRoleDashRouter` in `server/api/routers/`.
6. **Sidebar**: Add nav item with `roles: ['newrole']`.
7. **Types**: Extend ticket schemas if role-specific fields needed.

### 5.6 Run Quality Checks
```bash
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit
npm run check       # Both (pre-commit)
npm run format:check # Prettier
npm run format:write # Auto-fix
```

---

## 6. Key Files Reference (Quick Navigation)

| File | Purpose |
|------|---------|
| `src/middleware.ts` | Auth guard, token refresh, role redirect |
| `src/app/layout.tsx` | Providers, hydration, shell (Navbar + Sidebar) |
| `src/store/user-metadata-store.ts` | Global user state, role helpers |
| `src/trpc/react.tsx` | tRPC client, QueryClient, refreshLink, Provider |
| `src/server/api/trpc.ts` | tRPC server init, context, procedures, middleware |
| `src/server/api/routers/complaints.ts` | All ticket CRUD + actions (assign, forward, resolve, close, feedback, comments) |
| `src/server/api/routers/dash.ts` | Employee ticket list (paginated, filtered) |
| `src/server/api/routers/managerDash.ts` | Manager team tickets |
| `src/server/api/routers/workerDash.ts` | Worker assigned tickets |
| `src/server/api/routers/adminDash.ts` | Admin overview, users, teams |
| `src/app/_components/tickets/TicketsOnDash.tsx` | Reusable ticket list + pagination |
| `src/app/_components/tickets/TicketFilterBar.tsx` | Status tabs, priority, search, advanced filters |
| `src/app/_components/tickets/Ticket.tsx` | Ticket card (mobile/desktop) |
| `src/app/ticket/[id]/page.tsx` | Ticket detail (logs, comments, actions per role) |
| `src/app/newTicket/page.tsx` | Complaint creation wizard (cascading selects, uploads) |
| `src/app/_components/NotificationProvider.tsx` | Socket.io + query invalidation + toasts |
| `src/lib/statusColorMap.ts`, `PriorityColorMap.ts`, `complaintStatusLabelMap.ts` | UI label/color constants |
| `src/utils/complaintAttachmentsUpload.ts` | Cloudinary signed upload |
| `src/hooks/securityCodes.ts` | First-login security code modal logic |

---

## 7. Environment Variables (`.env`)
| Var | Description |
|-----|-------------|
| `NEXT_PUBLIC_API_BASE_URL` | Express backend base (e.g., `https://api.example.com`) |
| `NEXT_PUBLIC_SOCKET_URL` | Socket.io server URL |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk (legacy) |
| `CLERK_SECRET_KEY` | Clerk secret |
| `CLOUDINARY_*` | Cloudinary credentials for uploads |

---

## 8. Testing & CI (Current State)
- **No test suite yet** (Jest/Vitest/Playwright not configured).
- **CI**: GitHub Actions (`.github/workflows/`) — runs `npm run check` on PR.
- **Manual verification**: `npm run dev` → test flows per role.

---

*Generated from codebase analysis. Keep this file in sync with architectural changes.*
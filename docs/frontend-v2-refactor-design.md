# Frontend v2 refactor design

Status: proposal, nothing implemented. Based on this repo and `docs/NUST E-Support v2 Frontend Guide.pdf`.

## 1. The design in short

- **One app, no role dashboards.** The menu is built from the permission map. The four role dashboards and the admin ticket table become one complaint list with four views.
- **One complaint page.** Buttons come from `allowedActions`. The role and status checks in `ticket/[id]/page.tsx`, written once for desktop and again for mobile, are deleted.
- **The browser calls `/v2/api` directly.** tRPC, `middleware.ts` and the cookie route handlers are removed. React Query stays.
- **Code is grouped by feature.** Files in `src/app` only define routes. Screens, hooks and API calls live in `src/features`.
- **The look stays.** Same layout, blue accent, Tailwind and Lucide icons. Repeated markup moves into a small set of shared components.

## 2. What is wrong with today's structure

| Problem | Where | Design answer |
| --- | --- | --- |
| Access depends on role names | Sidebar, middleware, most pages | `can()` for menus and pages, `allowedActions` for complaints |
| Action buttons are written twice, for desktop and mobile | `ticket/[id]/page.tsx` (1,175 lines) | One `ComplaintActions` component |
| Dashboards repeat the same list page | `dashboard/employee`, `worker`, `manager` | One `ComplaintListScreen` with a `view` prop |
| Fixed three-level category picker | `newTicket/page.tsx` (940 lines) | `CategoryPicker` and `DynamicFields` |
| Loading and sign-in checks copied into pages | Most pages | Done once in the signed-in layout |
| Overlays built by hand in 23 files | Popups and modals | One `Dialog`, using the Radix package already installed |
| Team choice kept in a cookie, with a page reload | `navbar.tsx` | A normal team filter on the list |

## 3. Routes

`(app)` is a signed-in layout and does not appear in the URL.

```text
/signin                          sign in, or recover with a backup code
(app)/
  /                              go to the first suitable menu item
  /complaints/new                file a complaint, for yourself or someone else
  /complaints/mine
  /complaints/submitted          filed for others
  /complaints/assigned
  /complaints/team
  /complaints/[id]
  /notifications
  /profile
  /performance                   my own figures
  /analytics
  /admin/departments
  /admin/departments/[id]        tabs: Settings, Teams, Categories, Forms
  /admin/access                  tabs: Roles, Grants
  /admin/users
  /admin/audit-log
  /admin/access-review
```

Landing order for `/`: `team`, then `assigned`, then `mine`. Redirect `/ticket/:id` to `/complaints/:id` so old links keep working.

## 4. Folder structure

```text
src/
  app/                    route files only, usually under 20 lines each
  features/
    auth/                 sign in, recovery, password, backup codes, session
    permissions/          can(), RequirePermission, menu definition, 32 key names
    complaints/
      api.ts  hooks.ts  types.ts
      list/               ComplaintListScreen, ComplaintCard, ComplaintFilters
      detail/             ComplaintScreen, ComplaintActions, cards, dialogs/
      create/             CreateComplaintScreen, CategoryPicker, DynamicFields, RequesterPicker
    notifications/        socket provider, bell, list
    analytics/            filters, summary cards, charts
    departments/          settings, teams, category tree, form builder
    access/               roles, grants, access review
    users/
    audit/
  components/ui/          Button, Dialog, Field, Select, Tabs, Badge, Table,
                          Pagination, Skeleton, EmptyState, ErrorState, Toast, Confirm
  components/             AppShell, Navbar, Sidebar, AttachmentUploader,
                          DateRangeFilter, ImpactPreviewDialog
  lib/api/                client, errors, query keys
  lib/                    status and priority labels and colours, dates
```

Rules:

1. A feature keeps its `api.ts` (requests), `hooks.ts` (React Query) and `types.ts` (Zod schemas) together.
2. Screens use hooks. They never call `fetch`.
3. Shared components know nothing about complaints, users or departments.
4. Split a component once it is hard to follow; about 300 lines is the warning sign.

## 5. Data, sign-in and permissions

### API client

`lib/api/client.ts` is the only place that calls `fetch`.

```ts
request<T>(path, { method, query, body, schema }): Promise<T>   // returns `data`
class ApiError extends Error { status: number; data?: unknown }
```

- The base URL and socket path come from environment settings. In development, `next.config.js` rewrites `/v2/*` to the server.
- On a 401 from an ordinary call, it refreshes once and retries once. Calls waiting on the same refresh share one promise.
- The refresh also takes a browser lock (`navigator.locks`), because two open tabs refreshing together could invalidate each other's token.
- A failed refresh clears local state and goes to `/signin`. A 401 from the login or recovery forms is shown as a form error instead.

### Why middleware goes

v2 cookies use the paths `/v2/` and `/v2/api/auth/web`. Requests for pages such as `/complaints/mine` do not carry them, so neither middleware nor the root layout can tell who is signed in. The `(app)` layout loads `/api/auth/metadata` in the browser and shows a shell skeleton until it answers.

### Session state

React Query holds the metadata, so there is one copy to refresh. `user-metadata-store.ts` is removed. `sessionId` stays in `localStorage`, as it does today, to compare with `SESSION_REVOKED`.

### Permissions

```ts
const { can } = usePermissions();
can('analytics.view.all');            // held anywhere: menus and pages
can('complaint.view.all', team);      // held for this team
```

- `menu.ts` lists each item's label, icon, path and rule. The sidebar and the page guards both read it, so they cannot disagree.
- "File a complaint" is the exception: it shows when `/api/departments/submittable` is not empty.
- The page guards are for display. The API makes the real decision.

### Handling errors

| Status | What the user sees |
| --- | --- |
| 400 with `invalidFields` | Each bad field is marked and the first is focused |
| 403 | The API message; for grants and roles, also the missing keys |
| 404 | "This doesn't exist or you don't have access" |
| 409 stale or wrong state | The API message and reloaded data; typed text is kept |
| 409 with a preview | The impact preview dialog, showing what blocks the change |
| 429 | "Too many attempts, try again later" |

## 6. Screens

### App shell

```text
+----+-----------------------------------------------------------+
| == | NUST E-Support                  [Active v]  (bell 3)  (me) |
+----+-----------------------------------------------------------+
| +  |                                                           |
| My |                     page content                          |
| As |                                                           |
| Te |                                                           |
| An |                                                           |
+----+-----------------------------------------------------------+
Mobile: bottom bar with up to 4 items, then "More"
```

The sidebar groups items as Complaints, Insights and Administration. Mobile needs "More" because a super admin has too many items for a bottom bar. The availability switch replaces the team switcher and needs `availability.set.own`.

### Complaint list (all four views)

```text
Team queue                                    [+ File a complaint]
All 42 | Waiting 6 | Needs attention 2 | In queue 9 | In progress 12 ...
[Priority v] [Team v] [Category v] [From] [To]             Clear
+----------------------------------------------------------------+
| #1042  WiFi down in SEECS lab               HIGH   In progress  |
| Network > WiFi   Network team   Requester name   2 hours ago    |
+----------------------------------------------------------------+
                                             < 1 2 3 ... 9 >
```

- Filters and page number live in the URL, so links and the back button work.
- Tab counts come from `/api/complaints/counts` with the same view and filters. Hide "Needs attention" without `complaint.view.all`.
- `assigned` labels each row as current or past, from `myAssignment.endedAt`.
- The guide lists no text search or sorting for complaints, so both controls are removed.

### Complaint detail

```text
< Back   #1042  WiFi down in SEECS lab     [Assign] [Forward] [More v]
In progress | High | ICT > Network > WiFi
+--------------------------------------+-------------------------+
| Your instructions (assigned worker)  | Requester and location  |
| Description and custom answers       | Assigned workers        |
| Resolution summary                   | Dates                   |
| Attachments                  [Add]   | Activity log            |
| Comments                             | Rating                  |
+--------------------------------------+-------------------------+
Mobile: one column, main action fixed at the bottom, the rest in "More"
```

One table, `actions.ts`, maps each action to its label, style and dialog. `ComplaintActions` renders only those in `allowedActions`, for both desktop and mobile.

| Action | Interface |
| --- | --- |
| `assign`, `add_worker` | Worker picker, 1 to 10 people, optional instruction each |
| `change_worker` | Pick from, to and reason |
| `forward` | Pick a team in the same department, optional reason |
| `edit` | Title, description, priority, location, custom answers |
| `activate` | One click |
| `reject` | Reason |
| `resolve` | Summary and attachments |
| `rate` | Stars and optional feedback |
| `close`, `reopen`, `delete` | Confirm dialog |
| `comment`, `attach` | Inline in their cards |

Except for comments, attachments and ratings, each action sends the loaded `version`, then refetches the complaint. Buttons are disabled while a request runs. Rating and closing become separate actions; today one popup does both.

### File a complaint

```text
1 Who for?     (o) Myself   ( ) Someone else -> find by email or phone
2 Where?       Department  ->  Network > WiFi
3 Details      Title, description, priority, location
               + fields for the chosen category
4 Files        drag and drop                              [Submit]
```

- It is one page with sections that open as earlier choices are made, not a multi-page wizard.
- "Who for?" appears only when both modes are available in the user's departments. The department list then shows those that support the chosen mode.
- `CategoryPicker` shows a column per level on desktop and one level at a time on mobile. A selectable parent appears as "General issue / not sure".
- `DynamicFields` renders `text`, `number`, `date`, `select` and `yes_no`. The edit dialog reuses it.
- The form uses React Hook Form, already installed, in place of manual state and refs.
- Changing category keeps the title, description and files, and clears the custom answers.

### Analytics and My performance

Both use the same cards and charts. Analytics adds filters, a "group by" control and a trend chart. Clicking a team or worker filters the page, which replaces the team comparison and the team and worker performance pages. Show when figures were last refreshed.

### Departments

```text
ICT     [Settings] [Teams] [Categories] [Forms]
+---------------------------+------------------------------------+
| v Network       Network   | WiFi                               |
|     WiFi        inherited | Name        [WiFi            ]     |
|     Wired LAN   inherited | Selectable  [x]                    |
| > Hardware      (triage)  | Team        [Inherit from Network] |
| ! 2 coverage warnings     | [Move] [Archive]                   |
+---------------------------+------------------------------------+
```

Each tab needs its own permission. Forms uses the same split view: categories on the left, their fields on the right. Reorder with up and down buttons first; drag and drop can come later.

### Access, users and oversight

- **Roles:** choose a department or global, then edit a role as a grouped checklist of keys.
- **Grants:** table filtered by department, team or user, with grant, revoke and exclusion dialogs.
- **Users:** search, create, deactivate, reset password, set availability. The temporary password is shown once with a copy button.
- **Audit log:** filters and a table; a row opens to show before and after values.
- **Access review:** one row per user, opening to their grants, with a CSV export of the filtered results.

`ImpactPreviewDialog` is shared by every action that offers a preview. It lists people losing access, category owner changes, archived items and released complaints, then asks for confirmation.

## 7. Live updates

| Event | What the app does |
| --- | --- |
| `NOTIFICATION` | Toast and sound, refresh the unread count and lists, refetch the open complaint if it matches |
| `PERMISSIONS_CHANGED` | Refetch metadata; the menu and page guards update |
| `SESSION_REVOKED` | If it names another session, show "You were signed out" and go to sign in |
| Reconnect | Send `registerUser` again and refetch the unread count |

One mapping from notification type to what must refresh replaces the long `switch` in `NotificationProvider.tsx`. The sound uses the existing `/sounds/notification.wav`; today's code asks for a file that is not in `public`.

## 8. What happens to each existing file

| Today | Outcome |
| --- | --- |
| `server/api/**`, `trpc/**`, `app/api/**`, `middleware.ts` | Delete |
| `store/user-metadata-store.ts`, `UserStoreHydrator.tsx` | Replace with `usePermissions` and the metadata query |
| `types/**` | Replace with each feature's `types.ts` |
| `Sidebar.tsx`, `navbar.tsx`, `layout.tsx` | Rewrite, same look |
| `NotificationProvider.tsx`, `notifications.tsx` | Rewrite in `features/notifications` |
| `AuthModal.tsx` | Split into sign-in and recovery forms |
| `securityCodes/*`, `hooks/securityCodes.ts` | Adapt in `features/auth`; prompt users without codes |
| `dashboard/employee`, `worker`, `manager`, `admin/view-tickets` | Replace with `ComplaintListScreen` |
| `tickets/TicketsOnDash`, `TicketFilterBar`, `Ticket`, skeleton | Adapt into the list components and `Pagination` |
| `newTicket/page.tsx` | Rebuild in `complaints/create` |
| `ticket/[id]/page.tsx` | Rebuild in `complaints/detail` |
| `ticket/editAssignmentPopup*.tsx` | Rebuild as the worker picker and change worker dialogs |
| `ticket/` forward, edit, resolve, send back, feedback popups | Keep the ideas, rebuild on `Dialog` |
| `commentSection`, `AttachmentsDisplay`, `assignedWorkersCard`, `workerDirectives` | Adapt to the new data |
| `dashboard/admin/page`, `teamComparison`, `teamPerformance`, `workerPerformance` | Merge into `features/analytics`, reuse chart styling |
| `dashboard/admin/teams-management/*` | Replace with Departments and Access |
| `dashboard/admin/allUsers/*` | Rebuild in `features/users` |
| `MyTeam/*` | Replace with Users and Grants |
| `MyProfile/page.tsx` | Simplify; add password, codes and availability |
| `complete-profile`, `waiting-for-approval`, `userProfileForm/*` | Delete |
| `adminTicketsDisplay/*`, `statusHeader.tsx`, empty `tickets/` files | Delete; not used |
| `ToastProvider`, `ConfirmContext`, `Loader`, `PopupImageViewer`, `dateRangeFilter` | Keep, move to `components` |
| `lib/` status and priority maps | Keep; remove old statuses |
| `utils/complaintAttachmentsUpload.tsx` | Keep; remove debug logging |
| `utils/UploadProfileImage.tsx` | Delete |

Remove these packages: `@clerk/*`, `@trpc/*` and `superjson`, plus `axios`, `html2canvas` and `set-cookie-parser`, which nothing imports. Use the installed but unused `react-dropzone` in `AttachmentUploader`. `@headlessui/react` is imported in 4 files; remove it once those popups use the shared `Dialog`.

## 9. Build order

Each step ends with `npm run check` and a manual pass on desktop and mobile.

| Step | Build | Done when |
| --- | --- | --- |
| 1 | API client, sign-in, permissions, shell, shared components | Each demo user signs in and sees the right menu |
| 2 | Lists, detail page, filing for yourself, requester actions | A requester can file, follow, rate and close |
| 3 | Worker and manager actions, availability | A complaint goes from filed to resolved |
| 4 | Filing for someone else, Filed for others | The complaint cell can file for a walk-in |
| 5 | Notifications, profile, password, codes | Live updates and forced sign-out work |
| 6 | Departments, users, roles and grants | An admin can set up a department from nothing |
| 7 | Analytics, audit log, access review | Figures match the user's scope |
| 8 | Delete old code and packages, update `AGENTS.MD` | No tRPC, Clerk or role checks remain |

Old screens stop working at step 1. v1 lives in its own repo, so nothing here has to keep it running.

## 10. Choices to confirm

1. **URLs:** new `/complaints/...` paths, with a redirect from `/ticket/:id`.
2. **Look:** keep the current visual style and tidy it, with no redesign.
3. **Filing:** one page with sections instead of a step-by-step wizard.
4. **Landing page:** staff land on the team queue, workers on assigned work, everyone else on their own complaints.

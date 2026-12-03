# Frontend v2 implementation plan

Status: ready to start at phase 0. Nothing is implemented yet.

- **Requirements:** `docs/NUST E-Support v2 Frontend Guide.pdf`, called "the guide" below. Section numbers such as (5.2) refer to it.
- **Structure and screens:** `docs/frontend-v2-refactor-design.md`.
- If the two disagree, the guide wins. Exact request and response fields come from Swagger, as the guide says.

## 1. How we avoid breaking things

1. **Work in small pull requests** into `main`, one per task group.
2. **Add first, switch second, delete last.** New code is added beside the old code. Old screens are removed only after their replacement passes its checks, except those replaced at the switch (section 5).
3. **Every commit passes** `npm run check` and `npm run build`.
4. **A phase ends only when its exit checks pass.** Checks that need the live API stay open until it is available; they are not skipped.

Between the switch in task 1.10 and the end of phase 7, the app is not complete.

### Baseline, 3 December 2026

Measured on a separate copy of commit `dee618e`:

| Check | Result |
| --- | --- |
| `tsc --noEmit` | Passes |
| `next lint` | 0 errors, 122 warnings |
| `next build` | Failed here only because Google Fonts could not be reached; passes with the fonts stubbed |
| Automated tests | None exist |

New code adds no lint warnings.

## 2. Rules for every task

| # | Rule | Guide |
| --- | --- | --- |
| R1 | Branch on the HTTP status and structured `data`, never on message text. Show `message` as text. | 4 |
| R2 | Build menus from the permission map and complaint buttons from `allowedActions`. Never re-create the server's rules. | 2 |
| R3 | Send the loaded `version` with every workflow action, edit and delete. Never send it with comments, attachments or ratings. Refetch afterwards. | 4 |
| R4 | Disable submit while a request is running. There are no idempotency keys. | 4 |
| R5 | Show the status the API returns. Never work out a status in the app. | 4 |
| R6 | Send only documented parameters, and leave out empty ones. | 4 |
| R7 | Complaint, count and audit filters use full date-times with an offset. Analytics uses plain dates. Show times in local time. | 4 |
| R8 | Use `?preview=true` for every action that offers it, then confirm, then make the real call. | 4, 5.6 |
| R9 | Archived departments, teams and categories are shown as read-only. | 2 |
| R10 | Never store tokens in the page or log personal data, passwords, codes or tokens. | 3 |
| R11 | Keep the API base URL and the socket path in configuration. | 1 |

**Not in scope:** anything the guide lists as removed (8): worker points and leaderboards, escalation levels, `markAsDelivered`, user approval, team hierarchy and the `selected_team_id` cookie. The guide gives no text search or sorting for complaints, no profile editing and no profile photos, so those are not built. The mobile login endpoints are not used.

## 3. Points to settle from Swagger

The guide does not fully answer these. Settle them in phase 0. If Swagger has no answer, use the fallback and ask majid.

| # | Question | Needed for | Safe fallback |
| --- | --- | --- | --- |
| Q1 | How does a requester with no grants get `allowedPriorities` and `defaultPriority`? `GET /departments/:id` answers 404 for them. | 2.6 | Omit `priority`, which is optional |
| Q2 | Where do the options for a filed `select` answer come from when editing? The detail gives value and label only, and the category's current form may differ. | 3.5 | Show that answer read-only |
| Q3 | What fills the category filter in the team queue? The tree needs permission to file there, or `taxonomy.manage`. | 3.1 | Hide the filter when no tree can be loaded |
| Q4 | Does a user record include current availability? | 6.2 | Offer the action without showing a current value |
| Q5 | Which fields do analytics answers contain? | 7.1 | None; phase 7 waits for this |
| Q6 | Which fields does the metadata `user` contain? | 1.5 | Show only fields named in the guide |

## 4. Phases

Task sizes: S is up to half a day, M about a day, L two to three days. They are rough estimates for one developer.

| Phase | Result | Depends on |
| --- | --- | --- |
| 0 Preparation | Tooling, contract answers | None |
| 1 Foundation | Sign-in, permissions, shell | 0 |
| 2 Requester | File, follow, rate, close | 1 |
| 3 Worker and manager | Full complaint workflow | 2 |
| 4 Complaint cell | On-behalf filing | 2 |
| 5 Notifications and account | Inbox, profile, password, codes | 1; live refresh needs 2 |
| 6 Administration | Departments, users, roles, grants | 1 |
| 7 Oversight | Analytics, audit, access review | 1 |
| 8 Cleanup and release | Old code removed, v2 live | All |

This moves the socket connection into phase 1, because permission changes and forced sign-out are part of the shell. The design's step 5 keeps the notification screens.

### Phase 0: Preparation

| Task | Work | Size |
| --- | --- | --- |
| 0.1 | Delete the inherited `.github/workflows/main.yml` and `deploy.sh` | S |
| 0.2 | Add a workflow for pull requests and `main` that runs `npm ci`, `npm run check`, `npm test` and `npm run build` | S |
| 0.3 | Add Vitest, Testing Library and jsdom as development packages, plus an `npm test` script | S |
| 0.4 | Keep a copy of the Swagger schemas in `docs/api/` for reference; answer Q1 to Q6 | M |
| 0.5 | Ask majid for the demo password and to confirm our local address is an allowed origin | S |
| 0.6 | Record v1 screenshots on desktop and mobile, for the visual check | S |

**Exit:** the workflow is green before any app code changes, and Q1 to Q6 each have an answer or an accepted fallback.

### Phase 1: Foundation

Tasks 1.1 to 1.9 only add files and settings, so the existing screens are not affected. Task 1.10 switches over.

| Task | Work | Main files | Size |
| --- | --- | --- | --- |
| 1.1 | Settings for the API base, proxy target, socket URL and socket path, with v1 variables kept for now. Rewrite `/v2/:path*` in development. | `src/env.js`, `.env.example`, `next.config.js` | S |
| 1.2 | API client: credentials, response envelope, Zod parsing, `ApiError`, query building that drops empty values | `src/lib/api/client.ts`, `errors.ts`, `query-keys.ts` | M |
| 1.3 | Refresh: one shared promise, a browser lock across tabs, one retry. Public auth calls never trigger it. | `src/lib/api/refresh.ts` | M |
| 1.4 | Shared UI: Button, Dialog, Field, Select, Tabs, Badge, Table, Pagination, Skeleton, EmptyState, ErrorState. v1 components are left where they are. | `src/components/ui/*` | L |
| 1.5 | Metadata query, the 32 privilege keys as a type, `can()`, page guard, menu list | `src/features/permissions/*` | M |
| 1.6 | Sign-in form: 401 and 429 messages, keep `sessionId` | `src/features/auth/SignIn*` | M |
| 1.7 | Recovery: email and code, then new password within 10 minutes, then normal sign-in | `src/features/auth/Recovery*` | M |
| 1.8 | Socket: `registerUser` on every connect, `PERMISSIONS_CHANGED`, `SESSION_REVOKED`, disconnect on logout | `src/features/notifications/SocketProvider.tsx` | M |
| 1.9 | App shell: sidebar, navbar, mobile bar with "More", availability switch, unread count | `src/components/AppShell.tsx` and parts | L |
| 1.10 | **Switch:** new root layout, `(app)` layout, `/signin`, `/` landing. Delete `middleware.ts`. Remove v1 pages from use and delete them as listed in section 5. | `src/app/layout.tsx`, `src/app/(app)/*` | M |

Details that are easy to get wrong:

- **Own password change (1.8):** the socket may report the new session before the HTTP response gives us its `sessionId`. Hold `SESSION_REVOKED` while a sign-in or password change is running, then compare.
- **Missing `sessionId`:** check metadata instead of signing the user out.
- **`activeSessionId: null`:** always means signed out.
- **Menu rules:** "Audit log" needs `audit.view` global or with departments; a team grant is not enough. The Forms tab has the same limit. "File a complaint" depends on `/departments/submittable`.
- **Secure cookies:** test on localhost in Chrome or Firefox, not Safari.
- **Fonts:** host Geist locally with `next/font/local`, so builds do not depend on Google.

**Automated tests:** ten simultaneous 401s cause one refresh; a failed refresh signs out once; a login 401 does not refresh; `can()` for global, department, team and missing keys; the menu for each kind of demo user; `SESSION_REVOKED` with same, different and null ids.

**Exit:**

- [ ] All ten demo users sign in and see only the menu items in the 5.1 table.
- [ ] Deleting the access cookie and making a call refreshes without the user noticing, with two tabs open.
- [ ] Signing in elsewhere signs out the first browser.
- [ ] A grant change updates the menu without a reload.
- [ ] Recovery works, and a used code is refused.

### Phase 2: Requester

| Task | Work | Guide | Size |
| --- | --- | --- | --- |
| 2.1 | Complaint types, requests and hooks, with lists and counts sharing one filter object | 5.1, 6 | M |
| 2.2 | List screen with `view` prop, filters in the URL, tab counts, pagination | 5.1 | L |
| 2.3 | Detail screen: complaint, custom answers, assignments, attachments, rating, logs, comments | 5.2 | L |
| 2.4 | `ComplaintActions`, driven by `allowedActions`; delete, rate, close, reopen | 5.2 | M |
| 2.5 | Comments (add, edit own, soft delete) and attachments | 5.4, 5.8 | M |
| 2.6 | Filing for yourself: department, category tree, dynamic fields, location, files | 5.2 | L |

Details:

- Only offer departments whose `modes` include `self`, and only selectable categories. There is no "Other".
- Field types are `text`, `number`, `date`, `select` (send `value`) and `yes_no` (send a boolean).
- On `invalidFields`, mark every field by `key` and refetch the form. Keep valid answers and everything typed elsewhere.
- Prefill the location from the user's own.
- Upload files to Cloudinary first, then send `{ type, url, note? }`, at most 10 per request. If the API call fails, keep the uploaded URLs so a retry does not upload again.
- Delete sends `?version=`. Rating sends no version and happens once.
- When closing answers 409, show the message and let the user rate if `rate` is allowed. Do not predict it from department settings.
- Text limits: title 1 to 200, description 5000, comment 10 to 1000, rating feedback 2000, attachment note 500.
- A 409 refetches the complaint and keeps typed text in the open dialog.

**Automated tests:** each field type's value; `invalidFields` mapping; the buttons shown for a given `allowedActions`; which requests carry `version`; empty filters omitted.

**Exit, as `demo.requester1`:**

- [ ] File under WiFi, where "Building" is asked, with a file attached.
- [ ] Transport is not offered for self-filing.
- [ ] Delete a waiting complaint. Rate and close a resolved one.
- [ ] Reopen a resolved complaint within the window.
- [ ] The `need_attention` demo complaint shows as `in_queue` in the list, counts, detail and log.
- [ ] Opening someone else's complaint shows the "doesn't exist or no access" page.

### Phase 3: Worker and manager

| Task | Work | Guide | Size |
| --- | --- | --- | --- |
| 3.1 | Team queue filters: status, priority, team, category, created dates | 5.4 | M |
| 3.2 | Assigned to me: current and past, from `myAssignment.endedAt` | 5.5 | S |
| 3.3 | Assign and add worker: 1 to 10 people, optional instructions, `invalidUserIds` marked | 5.4 | L |
| 3.4 | Change worker and forward | 5.4 | M |
| 3.5 | Edit complaint, with answers checked against the form it was filed with | 5.4 | M |
| 3.6 | Start, send back with a reason, resolve with a summary and files | 5.5 | M |
| 3.7 | Own availability: show `effective`, set an override, clear it with `null` | 5.5 | S |

Details:

- Team filter options: teams in the permission map, plus `/departments/:id/teams` for department grants.
- Keep the order of assignable workers as the API returns it.
- Forward lists only other live teams of the same department.
- Reasons are 1 to 1000 characters and summaries 1 to 5000.
- Edit sends only changed fields plus `version`.

**Exit:**

- [ ] `demo.manager` assigns, `demo.worker1` starts and resolves, and the requester sees each step.
- [ ] With two workers assigned, one sending it back leaves the other on it.
- [ ] When the last worker sends it back, the manager sees `need_attention` and the worker sees `in_queue`.
- [ ] Forward is offered only when the API allows it.
- [ ] Two managers editing the same complaint: the second gets the stale message and loses no typed text.

### Phase 4: Complaint cell

| Task | Work | Guide | Size |
| --- | --- | --- | --- |
| 4.1 | "Someone else" mode: look up by email or phone, exactly one, and pick a candidate | 5.3 | M |
| 4.2 | New requester form when nobody is found; a 409 leads back to lookup | 5.3 | M |
| 4.3 | Filed for others list, with requester and submitter shown | 5.3 | S |

Send exactly one of `requesterId` or `newRequester`. Deactivated people cannot be chosen.

**Exit, as `demo.cell`:**

- [ ] File in Transport for an existing person and for a new walk-in.
- [ ] The category form includes "Vehicle number", and "Pickup date" under Pick and drop.
- [ ] Follow-up actions match `allowedActions`.
- [ ] Choosing yourself shows the API's refusal clearly.

### Phase 5: Notifications and account

| Task | Work | Guide | Size |
| --- | --- | --- | --- |
| 5.1 | Notification bell and page: all or unread, mark one, mark all | 5.7 | M |
| 5.2 | Live handling: toast, sound, count, and refetch by `type` for all 14 types | 5.7 | M |
| 5.3 | Profile, read-only, with the directorate instead of v1's department | 8 | S |
| 5.4 | Change password, saving the new `sessionId` | 3 | S |
| 5.5 | Backup codes: prompt when `isCodeGenerated` is false, show once, warn that new codes replace old ones | 3 | M |

Show `message` as it is. `complaint.deleted` has no link, because its `complaintId` is null. Suggest a password change on the profile page, since nothing in the API forces it.

**Exit:**

- [ ] Each workflow action updates an open detail page in another browser.
- [ ] After a dropped connection, live notifications resume.
- [ ] Changing your own password does not sign you out of the current browser.

### Phase 6: Administration

| Task | Work | Guide | Size |
| --- | --- | --- | --- |
| 6.1 | `ImpactPreviewDialog`, for previews and for a 409 with a preview in `data` | 4 | M |
| 6.2 | Users: search, create (with or without login, optional first grant), deactivate, reactivate, reset password, availability | 5.6, 3 | L |
| 6.3 | Departments: list, create, rename, full settings object, triage team, archive | 5.6 | M |
| 6.4 | Teams: create, rename, archive | 5.6 | S |
| 6.5 | Categories: tree with effective owner, coverage warnings, create, rename, selectable, map team, move, reorder, archive | 5.6 | L |
| 6.6 | Forms: create, edit, reorder, retire; options sent as the whole list | 5.6 | L |
| 6.7 | Roles: list, create, copy, edit with preview | 5.6 | M |
| 6.8 | Grants: find a person, grant at a scope with optional expiry, revoke, exclusions | 5.6 | L |

Details:

- The preview dialog shows every part: affected users and lost keys, owner changes (`to: null` means triage), archived items, released complaints and `releasedHiddenCount`. A `blocked` preview shows the reason and no confirm button.
- A temporary password appears once, is never cached, and is cleared when its dialog closes.
- Form field type cannot change, and retiring is final; say so before confirming. An option without `value` is new, and a missing one is retired.
- Reordering categories sends every live child exactly once.
- `missingKeys` on a 403 is shown as a readable list.
- Hide password reset, deactivation and the "others" availability action on your own row.
- A department role cannot include the global-only key `department.manage`.

**Exit:**

- [ ] As Super Admin: create a department, team, triage team, category, form field, role and grant. Then file a complaint there.
- [ ] As `demo.admin`: only ICT is manageable.
- [ ] Removing a department's last admin is refused with the reason shown.
- [ ] Archiving a department with open complaints shows the blocked preview.
- [ ] Revoking a worker's grant shows the released complaints first.

### Phase 7: Oversight

| Task | Work | Guide | Size |
| --- | --- | --- | --- |
| 7.1 | Analytics summary, breakdown and trend, with documented filters only | 5.4, 6 | L |
| 7.2 | My performance, with `from` and `to` only | 5.5 | M |
| 7.3 | Audit log: filters, paged table, before and after values | 5.6 | M |
| 7.4 | Access review: effective keys, exclusions, expiry, overlaps, revoke from the row | 5.6 | M |
| 7.5 | CSV of the access review, built by fetching all pages | 5.6 | S |

Durations are whole seconds and rates run from 0 to 1. `null` means nothing to measure, so show a dash, never 0. Show `refreshedAt`. Offer "group by department" only to people with a global grant. A null audit actor is "System". In the CSV, prefix cells that start with `=`, `+`, `-` or `@`, so a spreadsheet does not run them as formulas.

**Exit:**

- [ ] `demo.manager` sees only the Network team's figures; `demo.auditor` sees all.
- [ ] `demo.auditor` opens the audit log and access review and has no editing controls.
- [ ] The CSV has every user in the review, not only the first page.

### Phase 8: Cleanup and release

| Task | Work | Size |
| --- | --- | --- |
| 8.1 | Delete the remaining v1 code and packages listed in the design, then run the searches below | M |
| 8.2 | Add the `/ticket/:id` redirect; update `AGENTS.MD`, `README.md`, `auth-flow.txt` and `.env.example` | S |
| 8.3 | Full regression: every exit check, on desktop and mobile, in Chrome and Firefox | L |
| 8.4 | Agree v2 hosting and the final API address; write the v2 deployment setup | M |
| 8.5 | Release v2 | M |

These searches must find nothing in `src`:

```bash
grep -rnE "@trpc|@clerk|superjson|selected_team_id|escalated_level|issueOption" src
grep -rnE "role (===|!==) '(admin|manager|worker|employee)'" src
grep -rnE "\bfetch\(" src --include=*.ts --include=*.tsx | grep -vE "src/lib/api/|src/utils/complaintAttachmentsUpload"
```

**Release steps:**

1. Confirm the v2 API health check, the allowed origins and the Cloudinary preset.
2. Build with the final public addresses. `NEXT_PUBLIC_` values are fixed at build time.
3. Deploy, then run the short check: sign in, file, assign, resolve, close, live notification, sign out.

## 5. When each old part is deleted

| Removed in | v1 parts |
| --- | --- |
| 1.10 | `middleware.ts`, `AuthModal`, old navbar, sidebar, `NotificationProvider`, `complete-profile`, `waiting-for-approval`, `userProfileForm` |
| End of phase 2 | `newTicket`, `dashboard/employee` |
| End of phase 3 | `ticket/*`, `dashboard/manager`, `dashboard/worker`, `view-tickets`, `tickets/*` components |
| End of phase 5 | `MyProfile`, `notifications.tsx`, old security code files |
| End of phase 6 | `MyTeam`, `allUsers`, `teams-management` |
| End of phase 7 | `dashboard/admin`, `teamComparison`, `teamPerformance`, `workerPerformance` |
| 8.1 | `server/api`, `trpc`, `app/api`, old store and `types`, unused packages |

After 1.10, v1 pages not yet deleted stay only as reference. They must still build, so the new root layout keeps the old tRPC, toast and confirm providers until 8.1. No menu links to these pages and they are not expected to work. Delete any of them earlier if keeping it compiling costs effort; git history has the original.

## 6. Guide coverage

| Guide section | Covered by |
| --- | --- |
| 1 Getting started | 1.1, 8.4 |
| 2 Concepts, permission map, `allowedActions` | 1.5, 2.4, R2, R9 |
| 3 Auth and sessions | 1.3, 1.6 to 1.8, 5.4, 5.5, 6.2 |
| 4 Conventions | 1.2, R1 to R8, 6.1 |
| 5.1 App shell | 1.5, 1.9, 2.2 |
| 5.2 Requester | Phase 2 |
| 5.3 Complaint cell | Phase 4 |
| 5.4 Manager | 2.5, 3.1 to 3.5, 6.2, 7.1 |
| 5.5 Worker | 3.2, 3.6, 3.7, 7.2 |
| 5.6 Admins | Phase 6, 7.3 to 7.5 |
| 5.7 Notifications and sockets | 1.8, 5.1, 5.2 |
| 5.8 Attachments | 2.5, 2.6, 3.6 |
| 6 Endpoint reference | Each feature's `api.ts`; mobile auth is out of scope |
| 7 Demo logins | Exit checks in phases 1 to 7 |
| 8 Changes from v1 | Section 5 and the out-of-scope list |

## 7. Risks

| Risk | Response |
| --- | --- |
| The `/v2/` address or demo logins are late | Build against Swagger with mocked responses; leave the live exit checks open |
| The demo database is shared and one login ends another | Agree who uses which account; ask majid to re-run the seed when needed |
| Swagger differs from the guide | Stop that task and ask majid; do not guess |
| Two tabs refresh together | Browser lock (1.3) and a two-tab exit check |
| v2 hosting is undecided | Decide before 8.4; phases 0 to 7 do not depend on it |

# Browser test report: NUST E-Support frontend v2

| | |
| --- | --- |
| Date | 2026-12-04 |
| Build under test | Next.js dev server on `localhost:3000` (commit `7c12104` at start, `5c18497` at end) |
| Backend | Local Express/Postgres/Redis backend on `localhost:3001`, seeded with `scripts/seed-local-demo.mjs` |
| Browser | Chrome, desktop (1830 x 896). Phone layout checked with a 390 px wide frame |
| Accounts used | Local seed admin, demo manager, demo worker 1, demo worker 2, demo requester (local test data only) |

## Summary

| Result | Count |
| --- | --- |
| Passed in the browser | 76 |
| Failed, then fixed and re-verified | 8 |
| Passed only by automated test (not seen in browser) | 1 |
| Not tested | see section 4 |

Automated suite at the end: **261 tests pass** (36 files), type check clean, lint 0 errors.

This is not a full release regression. Firefox, real phones, a successful file upload, and a production build behind a reverse proxy were not tested (section 4).

## 1. Errors found and fixed

| # | Where | What happened | Cause | Fix | Re-tested |
| --- | --- | --- | --- | --- | --- |
| E1 | Sign in (all roles) | Every sign-in showed "The server sent an unexpected answer" and nobody could get in | The backend returns `sessionId` as a number (`9`); the app's response check required text | Accept text or number and store it as text; same handling for the live `SESSION_REVOKED` event (`7c12104`) | Yes: sign-in works for all five accounts |
| E2 | Backup codes (banner on every page) | Pressing "Create codes" created the codes on the server but never showed them, so they were lost | Creating codes makes the banner disappear, and the dialog that shows the codes lived inside the banner, so it vanished too | Keep the dialog mounted when the banner goes away; regression test added and confirmed to fail without the fix (`14b7b5b`) | Yes: codes stay on screen until "I have saved them" |
| E3 | Phone layout, top bar and bottom bar | "E-Support" wrapped and sat underneath the availability dropdown; the bottom bar label "More" was clipped to "Mor" | Brand text had no room on narrow screens; bottom bar cells could not shrink | Hide the written name below the `sm` width; allow cells to shrink and truncate (`56239fc`) | Yes, in the 390 px frame |
| E4 | Admin, Categories tab | After adding a category the tab showed "The server sent an unexpected answer" | A category with no owning team comes back with `owner.team: null` (it goes to triage); the app required a team | Accept null and show "Owner: triage team" (`bb51698`); the test data now uses the real shape | Yes |
| E5 | Admin, department settings | Saving worked but no "Saved" message appeared (was O1) | The form is rebuilt with the saved values after saving, which erased its own message | Keep the confirmation in the parent screen for 5 seconds (`70ab4ab`); regression test added | Yes |
| E6 | Admin, role editor | "A role with this name already exists" and "Choose at least one right" appeared far below the visible part of the dialog, so nothing seemed to happen | Messages were at the end of a long scrolling form | Show them beside the Create/Review button (`5c18497`) | Yes |
| E7 | Phone, notification toast | The live toast sat on top of the bottom navigation bar | Fixed to the bottom corner on every width | Lift it above the bar below the `md` width (`5c18497`) | Yes |
| E8 | Access screens | Raw keys (`complaint.assign`) in exclusion badges, the review filter and overlap note; global grants said "whole department" | Keys were printed as they come | Readable names for rights; "everywhere" for global grants (`70ab4ab`, `5c18497`) | Unit tests updated; seen in browser for the preview |

## 2. Test cases

Legend: **Pass** = behaved as expected in the browser. **Pass (unit only)** = covered by an automated test, not seen in the browser.

### Sign-in, sessions, recovery

| ID | Test | Result | Notes |
| --- | --- | --- | --- |
| A1 | Sign in with a valid account | Pass | After fix E1 |
| A2 | Sign in with a numeric session id from the server | Pass | This was E1 |
| A3 | Sign out, then open a protected page | Pass | Redirects to `/signin?reason=expired` with the message "Your session expired" |
| A4 | Old link `/ticket/1` | Pass | Redirects to `/complaints/1` |
| A5 | Forgot password with a wrong backup code | Pass | One generic message, form keeps what was typed |
| A6 | Forgot password with a valid backup code | Pass | Moves to the new-password step |
| A7 | New password with mismatching confirmation | Pass | "The two passwords do not match." |
| A8 | New password accepted | Pass | Returns to sign-in with "Password updated" |
| A9 | Backup codes created from the banner | Pass | After fix E2; five codes shown once |
| A10 | Signing in elsewhere replaces the other session | Pass | The API cookie of a user who signed in from the browser was revoked, as designed |

### Requester

| ID | Test | Result | Notes |
| --- | --- | --- | --- |
| R1 | Menu shows only requester items | Pass | "File a complaint", "My complaints"; no admin links |
| R2 | Admin page is refused | Pass | `/admin/users` shows "You don't have access to this page" |
| R3 | File form shows category, then subcategory fields | Pass | Subcategory "WiFi" adds Device, Preference, Building, Outage since, Whole floor |
| R4 | Submit with required fields empty | Pass | Inline "This answer is required." and "Enter a title." |
| R5 | File a complaint | Pass | Created #2 and opened its page |
| R6 | Requester sees only Delete on a waiting complaint | Pass | Actions come from the server |
| R7 | Post a comment | Pass | Appears with Edit and Delete |
| R8 | My complaints list and status counts | Pass | Counts and tabs match |
| R9 | Notifications page and unread count | Pass | Bell badge and list agree |
| R10 | Rate a resolved complaint | Pass | Four stars shown; Rate replaced by Close |
| R11 | Reopen a resolved complaint | Pass | Status "Reopened", activity updated |
| R12 | Close a resolved, rated complaint | Pass | Status "Closed", no further actions |

### Manager

| ID | Test | Result | Notes |
| --- | --- | --- | --- |
| M1 | Menu is narrower than admin's | Pass | Team queue, Analytics, Roles and access, Users |
| M2 | Team queue lists complaints with counts | Pass | |
| M3 | Assign two workers with an instruction | Pass | Status "In queue", both workers listed, instruction shown |
| M4 | Edit dialog saves a change | Pass | Title updated, "Edited" in activity |
| M5 | Page updates live when a worker acts | Pass | Status changed to "In progress" with no reload |
| M6 | 409 "someone else changed it" in the browser | Pass (unit only) | Live refresh updated the version before saving, so the 409 never occurred; covered by `workflow.test.tsx` |

### Worker

| ID | Test | Result | Notes |
| --- | --- | --- | --- |
| W1 | Worker menu | Pass | Assigned to me, My performance |
| W2 | Availability automatically shows "Busy" while working | Pass | Returns to "Active" after resolve |
| W3 | Worker actions on an in-progress complaint | Pass | Only Resolve and Send back |
| W4 | Resolve with empty summary | Pass | "Describe what was done." |
| W5 | Resolve with summary | Pass | Status "Resolved", resolution shown, assignments "Ended" |
| W6 | My performance page loads | Pass | No console errors. Figures stayed 0: the page said "refreshed 12:29 PM", before the resolve, so the backend serves a periodic snapshot (backend behaviour, not a frontend fault) |

### Administrator

| ID | Test | Result | Notes |
| --- | --- | --- | --- |
| D1 | Analytics page | Pass | Summary, chart, dashes where nothing to measure |
| D2 | Audit log | Pass | Entries listed with filters |
| D3 | Roles and access | Pass | Auditor and Super Admin roles listed |
| D4 | Departments list and department page | Pass | Settings, Teams, Categories, Forms tabs |
| D5 | Categories tab | Pass | Network, WiFi with actions |
| D6 | Forms tab | Pass | Questions grouped per category; required marker |
| D7 | Access review page | Pass | Grants listed, Revoke and Download CSV present |
| D8 | Users list | Pass | Access column per user, row actions |
| D9 | New user with an existing email | Pass | Server message "A user with this email already exists", typed values kept |
| D10 | New user with a new email | Pass | Temporary password shown once in a dialog |
| D11 | Deactivate dialog | Pass | Explains consequences; cancelled without applying |
| D12 | Archive department with open complaints | Pass | Preview shows the reason, affected people and what else is archived; no confirm button |
| D13 | Department setting "complaint cell can file for others" | Pass | Saved and persisted (but see observation O1) |
| D14 | File on behalf: choose "Someone else" | Pass | Appears only when the setting allows it |
| D15 | Look up a person that does not exist | Pass | "Nobody was found" with a register link |
| D16 | Look up an existing person and file | Pass | Complaint #3 shows Requester "Demo Requester", "Filed by Local Admin" |

### Round 2: roles, workflow actions, admin creation, access, account, live updates

| ID | Test | Result | Notes |
| --- | --- | --- | --- |
| X1 | Auditor menu | Pass | File, My complaints, Team queue, Analytics, Audit log, Access review |
| X2 | Auditor opens a complaint | Pass | Real status shown; no action buttons and no comment box |
| X3 | Auditor audit log and access review | Pass | Both load; no Revoke, no create or edit controls |
| X4 | Auditor opens Users | Pass | "You don't have access to this page" |
| X5 | Complaint-cell role: "Someone else" and "Filed for others" appear after granting the right | Pass | Appeared live without reload, see X21 |
| X6 | "Filed for others" list for that user | Pass | Empty state, correct (the earlier filing was by the admin) |
| X7 | Forward a complaint to another team | Pass | Reason and target team required |
| X8 | Change worker | Pass | |
| X9 | Send back by a worker | Pass | A reason is required; the complaint moves to "Needs attention" for the manager |
| X10 | Create a team | Pass | |
| X11 | Create a category | Pass | After E4; routes to the triage team |
| X12 | Create a form question | Pass | Appears when filing in that category |
| X13 | Create a role (duplicate name, no rights) | Pass | Messages visible after E6 |
| X14 | Grant a role with an end date and an excluded right | Pass | Shown on the grants list |
| X15 | Revoke a grant | Pass | Preview lists what the person loses in plain words |
| X16 | Edit a role: add a right | Pass | Preview says "Nothing else is affected" |
| X17 | Change password: wrong current password | Pass | Server message shown |
| X18 | Change password: correct | Pass | |
| X19 | Attachment checks (type and size) in the browser | Pass | Refused before upload with a clear message |
| X20 | Live notification toast | Pass | Appears with no reload; position fixed (E7) |
| X21 | Live permission change | Pass | Menu and form updated with no reload |
| X22 | Live "session replaced" when the same user signs in elsewhere | Pass | Toast and return to sign-in |
| X23 | On-behalf filing routes to the right team for a new category | Pass | |

### Layout

| ID | Test | Result | Notes |
| --- | --- | --- | --- |
| L1 | Phone width: team queue and complaint page | Pass | After E3: bottom navigation, stacked cards, scrollable tabs |
| L2 | Real browser window resize | Not possible | The browser ignored window resize, so a 390 px frame was used instead |

## 3. Observations (not failures)

| # | Observation | Suggestion |
| --- | --- | --- |
| O1 | Saving department settings showed no "Saved" message | Fixed, see E5 |
| O2 | The blocked archive preview lists privileges as raw keys such as `complaint.view.all` | Show readable names if the API can provide them |
| O3 | Performance and analytics figures lag behind recent actions | Show the existing "figures refreshed" time more prominently |
| O4 | The Next.js dev badge showed "1 Issue" once while reloading frames; it did not reappear on a normal page load and no console errors were recorded | Re-check in a production build |
| O6 | The backend stores `comment: null` for a rejected complaint although the app sends `reason` | Backend owner to check |
| O7 | A worker's page showed "In queue" after Send back while the manager's list showed "Needs attention" | Not investigated; may be the worker's own view of status |
| O8 | Two users with the same display name look identical in selects | Show the email next to the name |
| O9 | The role editor and the grant dialog still list rights by raw key | Show the readable name beside the key |
| O5 | Chrome pre-filled the sign-in form with a saved personal login; it was replaced with local test accounts and never submitted | None |

## 4. Not tested

- **Browsers and devices:** Firefox; real phones; Safari.
- **Files:** a successful upload (the upload goes to a fixed Cloudinary account, so it was not run without permission); removing an uploaded file.
- **Roles:** department-scoped administrator; a user with several grants.
- **Complaint flows:** editing and deleting comments; deleting a complaint; the 409 stale-version message in the browser; priority and date filters.
- **Admin:** role copy; deactivate and reactivate users; availability overrides; CSV download contents.
- **Live updates:** the notification sound (cannot be checked by looking at the page).
- **Environment:** production build behind a reverse proxy for `/v2/*`; the real backend at `esupport.nust.edu.pk`; accessibility with a screen reader.

## 5. Test data left behind

Local only: complaints #1 (closed), #2 (reopened), #3 and #4; a Hardware team, a Printers category, a Room number question, a Desk Agent role (now with the on-behalf right) granted to the demo requester, an Auditor grant for Test Person; a user "Test Person" (`browser.tester@example.com`); the ICT setting "complaint cell can file for others" turned on; temporary passwords set on the demo accounts; backup codes created for the requester and manager.

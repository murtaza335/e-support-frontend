# NUST E-Support v2: User Manual

E-Support is where people at NUST file complaints (for example "WiFi is down in the SEECS lab") and where support staff pick them up, work on them and close them. This manual shows every screen and every pop-up window (dialog) of version 2, role by role, and follows one complaint from start to finish.

Screenshots were taken on a local demo system (browser at `http://localhost:3000`, backend at `http://localhost:3001`). Names, numbers and dates are demo data.

## Contents

1. [Demo accounts](#1-demo-accounts)
2. [Signing in, signing out, recovery](#2-signing-in-signing-out-recovery)
3. [Finding your way around](#3-finding-your-way-around)
4. [The complaint flow, step by step](#4-the-complaint-flow-step-by-step)
5. [Requester guide](#5-requester-guide)
6. [Worker guide](#6-worker-guide)
7. [Manager guide](#7-manager-guide)
8. [Administrator guide](#8-administrator-guide)
9. [Auditor guide](#9-auditor-guide)
10. [Your account: profile, password, backup codes](#10-your-account-profile-password-backup-codes)
11. [Using a phone](#11-using-a-phone)
12. [Complaint statuses](#12-complaint-statuses)
13. [Troubleshooting](#13-troubleshooting)

---

## 1. Demo accounts

These accounts exist only on a local test backend. They come from the backend seed (`E_Support_Backend`, which reads `BREAK_GLASS_*` in `.env`) and from `frontend/scripts/seed-local-demo.mjs`.

| Role | Email | Password | What this account can do |
| --- | --- | --- | --- |
| Administrator (super admin) | `admin@example.com` | `LocalAdmin` | Everything: users, roles, departments, audit |
| Manager (Network team) | `demo.manager@example.com` | `Demo#Pass2026` | Team queue, assign workers, analytics |
| Worker 1 (Network team) | `demo.worker1@example.com` | `Demo#Pass2026` | Work on assigned complaints |
| Worker 2 (Network team) | `demo.worker2@example.com` | `Demo#Pass2026` | Same as worker 1 |
| Requester | `demo.requester1@example.com` | `Demo#Pass2026` | File and follow own complaints |
| Auditor | `browser.tester@example.com` | `Demo#Pass2026` | Read-only view of complaints, analytics, audit log, access review |

Notes:

- The admin password is set by `BREAK_GLASS_PASSWORD` in the backend `.env` when the database is seeded. On the database used here it reads `LocalAdmin` (the default in `seed-local-demo.mjs`), not the `.env` value. If neither works, check your own `.env` or seed a fresh database.
- The seed script gives each demo user a random temporary password, printed once. For this manual those were reset and changed to `Demo#Pass2026`.
- Both workers are named "Demo Worker". In lists, tell them apart by email, or by the order shown.
- The demo requester also holds an extra "Desk Agent" role from earlier testing, so their menu shows **Filed for others** and **Team queue**. A plain requester sees only **File a complaint** and **My complaints**.
- Never use these accounts on a shared or production server.

To build the same data yourself: start Postgres and Redis, run the backend and its seed, then `node scripts/seed-local-demo.mjs` in the frontend folder.

---

## 2. Signing in, signing out, recovery

![Sign-in page](img/01-signin.png)

1. Open the E-Support address.
2. Type your **Email** and **Password**, press **Sign in**.
3. You land on the first page your role allows.

A wrong email or password shows one message and keeps what you typed:

![Wrong password](img/signin-wrong-password.png)

**Sign out:** press the exit icon at the top right.

**Forgot your password?** Use the link under the form. You need your email and one **backup code** (see [section 10](#10-your-account-profile-password-backup-codes)). Each code works once.

![Forgot password](img/signin-forgot-password.png)

After a valid code you choose a new password (8 characters or more, typed twice) and return to sign-in with "Password updated". If you have no codes, ask an administrator to reset your password.

Good to know:

- You have **one active session**. Signing in somewhere else signs the first one out with a message.
- A timed-out session returns you to sign-in with "Your session expired".

---

## 3. Finding your way around

Every page has the same frame:

- **Left menu** (bottom bar on a phone): only what your role may use, grouped as **Complaints**, **Insights** and **Administration**.
- **Top bar**: availability selector (support staff only), the **bell** with unread count, your **profile**, and **sign out**.
- **Live updates**: when someone changes a complaint you are viewing, the page updates by itself. If your rights change, the menu changes without reloading.
- **Dialogs**: most actions open a small window. **Esc**, **Cancel** or the **x** closes it without doing anything. Messages about a mistake appear inside the dialog and what you typed stays.

If you open a page you may not see you get "You don't have access to this page".

---

## 4. The complaint flow, step by step

This is one real run on the demo system: complaint **#5**, "No WiFi in SEECS seminar hall". Each step says who does what and what status results.

```
Requester files  ->  Waiting
Manager assigns  ->  In queue
Worker starts    ->  In progress
Worker resolves  ->  Resolved
Requester rates  ->  Resolved (rated)
Requester closes ->  Closed
```

Side paths: a worker can **Send back** (manager sees "Needs attention"), a manager can **Forward** to another team or **Change worker**, and a requester can **Reopen** a resolved complaint.

### Step 1. The requester files the complaint (status: Waiting)

Requester picks a category and sub-category, answers the questions that appear, and gives a title and description.

![Step 1: filling in the form](img/flow-1-requester-fills-form.png)

After **Submit complaint** the complaint opens. It is **Waiting** for the team.

![Step 1: complaint submitted](img/flow-2-requester-submitted.png)

The requester may add comments while waiting.

![Step 1: comment added](img/flow-2b-requester-comment.png)

### Step 2. The manager sees it and assigns workers (status: In queue)

The complaint appears in the manager's **Team queue**. The manager opens it and sees the buttons **Assign**, **Forward** and **Edit**.

![Step 2: manager opens the new complaint](img/flow-3-manager-new-complaint.png)

The manager presses **Assign**, ticks one or more workers and optionally writes an instruction for each:

![Step 2: assign dialog with a worker and instruction](img/dlg-manager-assign-filled.png)

The worker is listed with the instruction and the complaint becomes **In queue**:

![Step 2: assigned](img/flow-4-manager-assigned.png)

### Step 3. The worker starts the work (status: In progress)

The assigned worker sees it under **Assigned to me** and opens it. The buttons are **Start** and **Send back**.

![Step 3: worker opens the complaint](img/flow-5-worker-assigned.png)

**Start** asks for confirmation, then the status becomes **In progress** and the requester is told. The worker's availability shows **Busy** automatically.

![Step 3: in progress](img/flow-6-worker-in-progress.png)

### Step 4. The worker resolves it (status: Resolved)

**Resolve** needs a short summary of what was done. The requester is notified.

![Step 4: resolved](img/flow-7-worker-resolved.png)

### Step 5. The requester rates and closes (status: Closed)

The requester sees the resolution and the buttons **Rate**, **Reopen** and **Close**.

![Step 5: requester sees the resolution](img/flow-8-requester-resolved.png)

After rating (stars and optional feedback) and **Close**, the complaint is **Closed**, with the rating and no further actions.

![Step 5: closed](img/flow-9-requester-closed.png)

Each dialog used in this flow is explained in the role guides below.

---

## 5. Requester guide

Sign in as `demo.requester1@example.com`. Menu: **File a complaint**, **My complaints** (plus **Filed for others** and **Team queue** if you hold the extra role).

### File a complaint

![File a complaint form](img/requester-file-complaint.png)

1. Choose **Myself**. **Someone else** appears only for staff allowed to file on behalf of others; they look the person up by email, and an unknown person shows "Nobody was found" with a link to register them.
2. Pick a **Category**, then **More specific**. Extra questions for that category appear. A red star means required.
3. Enter a **Title** and optionally a **Description** (up to 5000 characters). Choose your **Location**.
4. **Add files** attaches up to 10 files. Wrong types or too-large files are refused with a message before upload.
5. **Submit complaint**. Missing answers show "This answer is required." or "Enter a title."

### My complaints

![My complaints](img/requester-my-complaints.png)

Tabs show counts per status. Click a complaint to open it.

### Your complaint page

![Complaint as the requester sees it](img/requester-complaint-detail.png)

Buttons shown are only those allowed right now. Comments can be added, edited and deleted (your own) at the bottom.

### Dialogs for requesters

**Delete this complaint?** Only while nobody has been assigned. It cannot be undone.

![Delete dialog](img/dlg-requester-delete.png)

**Rate this resolution.** Appears once the complaint is Resolved. Pick 1 to 5 stars and optionally write feedback (up to 1000 characters), then **Submit rating**. If your department requires feedback before closing, you must rate before you can close.

![Rate dialog](img/dlg-requester-rate.png)

**Reopen this complaint?** Use it if the problem is not solved. The team is notified and the status becomes Reopened.

![Reopen dialog](img/dlg-requester-reopen.png)

**Close this complaint?** Ends the complaint. It cannot be reopened afterwards.

![Close dialog](img/dlg-requester-close.png)

---

## 6. Worker guide

Sign in as `demo.worker1@example.com` (or worker 2). Menu: **Assigned to me** and **My performance**.

### Assigned to me

![Assigned to me](img/worker-worker-assigned.png)

Use the tabs, priority and date filters. A "Past" tag means you were once assigned but are not now.

### A complaint assigned to you

![Complaint as the worker sees it](img/worker-complaint-detail.png)

### Dialogs for workers

**Start work on this complaint?** Confirms you are beginning. The requester is told.

![Start dialog](img/dlg-worker-start.png)

**Resolve complaint.** Write a summary of what was done (required, with a character counter) and optionally add files. With an empty summary you get "Describe what was done." When you are the last worker, the complaint becomes Resolved and every assignment ends.

![Resolve dialog](img/dlg-worker-resolve.png)

**Send back.** Use this if you cannot do the work. A reason is required. If you are the last worker, the complaint goes back to the managers ("Needs attention").

![Send back dialog](img/dlg-worker-send-back.png)

### Availability

The selector at top right (**Automatic (Active)**) tells managers whether you can take work. Automatic changes to **Busy** while you work on a complaint. You can also set it by hand.

### My performance

![My performance](img/worker-worker-performance.png)

Your own figures. They are refreshed periodically, not instantly; the page shows when.

---

## 7. Manager guide

Sign in as `demo.manager@example.com`. The menu adds **Team queue**, **Analytics**, **Roles and access** and **Users**, limited to your team.

### Team queue

![Team queue](img/manager-manager-queue.png)

All complaints for your team with a tab per status. **Needs attention** holds complaints sent back by a worker.

### Complaint page

![Complaint page for the manager](img/manager-complaint-detail.png)

The buttons shown depend on the status. If someone else changed the complaint while you were editing, a message asks you to reload.

### Dialogs for managers

**Assign workers.** Tick one or more people (each shows Active or Busy) and optionally write an instruction per person, then **Assign**.

![Assign dialog](img/dlg-manager-assign.png)

**Add workers.** Same layout, for a complaint that already has workers. People already on it are marked "Already on it".

![Add workers dialog](img/dlg-manager-add-worker.png)

**Change worker.** Choose who to **Replace**, who to put **With**, give a reason and optionally an instruction for the new worker.

![Change worker dialog](img/dlg-manager-change-worker.png)

**Forward to another team.** Choose the **Team** and optionally a reason. The complaint returns to Waiting for that team.

![Forward dialog](img/dlg-manager-forward.png)

**Edit complaint.** Change title, description, priority, location and the answers to the category questions, then **Save changes**. The activity list records "Edited".

![Edit dialog](img/dlg-manager-edit.png)

Managers can also see and use **Delete**, **Close** and **Reopen** when the process allows (see section 5 for those dialogs).

### Notifications

![Notifications](img/manager-notifications.png)

The bell shows unread items and a small pop-up appears when something new arrives. Use **Mark all as read** on this page.

### Analytics

Open **Analytics** for your team's figures (the administrator section shows an example).

---

## 8. Administrator guide

Sign in as `admin@example.com`. Administrators see every menu group.

### Analytics

![Analytics](img/admin-analytics.png)

Counts, trends and averages. A dash means nothing to measure yet. Figures lag a little behind live activity.

### Team queue (all complaints)

![Team queue as administrator](img/admin-team-queue.png)

### Users

![Users](img/admin-admin-users.png)

Search by name, email or phone. Each row has **Deactivate**/**Reactivate**, **Reset password** and **Availability**.

**New user.** Enter first name, last name, phone, email and optionally directorate, designation, office, location. Keep "Can sign in" ticked to create a temporary password, and optionally "Give a first role" with department, role and team.

![New user dialog](img/dlg-admin-new-user.png)
![New user dialog, filled in](img/dlg-admin-new-user-filled.png)

**Temporary password.** Shown **once**. Copy it (**Copy**) and give it to the person safely, then **I have passed it on**.

![Temporary password dialog](img/dlg-admin-temp-password.png)

**Deactivate this user?** They are signed out and cannot sign in; their access is kept and returns if you reactivate them.

![Deactivate dialog](img/dlg-admin-deactivate.png)

**Reset this password?** A new temporary password is created and the person is signed out. Backup codes are kept. The temporary password dialog follows.

![Reset password dialog](img/dlg-admin-reset-password.png)

**Set availability.** Force a worker to Active, Busy or Inactive, or choose "Back to automatic".

![Availability dialog](img/dlg-admin-availability.png)

### Departments

![Departments list](img/admin-admin-departments.png)

**New department.** Type the name and press **Create**.

![New department](img/dlg-admin-new-department.png)

Open a department to find the tabs **Settings**, **Teams**, **Categories** and **Forms**.

![Department settings](img/admin-department-settings.png)

- **Rename** changes the name in place.
- **Settings tab**: resolution window (1 to 30 days), allowed priorities, default priority, whether feedback is required before closing, who can file (people for themselves, the complaint cell for others) and the **Triage team** that receives complaints in categories with no team. Press **Save settings**; a "Saved" message confirms.

![Rename department](img/dlg-admin-rename-department.png)

**Archive this department?** Shows a preview first: the people who lose access, categories and teams that are archived with it. If it still has open complaints it says so in red and cannot be confirmed (only **Close**).

![Archive department preview](img/dlg-admin-archive-department.png)

#### Teams tab

![Teams](img/admin-department-teams.png)

**Add team** shows an inline form (name, description).

![Add team](img/dlg-admin-add-team.png)

**Archive this team?** Preview lists categories that change owner (they fall back to triage) and what else is archived.

![Archive team preview](img/dlg-admin-archive-team.png)

#### Categories tab

![Categories](img/admin-department-categories.png)

Each category has actions to move up/down, **Add under**, **Edit**, **Team for**, **Move elsewhere** and **Archive**.

**Add category** and **Add under.** Name, plus a tick for "People can file a complaint in this category" (untick for a group-only heading).

![Add category](img/dlg-admin-add-category.png)
![Add sub-category](img/dlg-admin-add-subcategory.png)

**Edit category.**

![Edit category](img/dlg-admin-edit-category.png)

**Team for.** Choose which team owns complaints of this category. "No team" sends them to triage. **Save mapping** shows a preview first.

![Category team](img/dlg-admin-category-team.png)

**Move.** Choose the new parent or Top level; **Review** shows the effect.

![Move category](img/dlg-admin-move-category.png)

**Archive this category?** Preview of what else is affected.

![Archive category](img/dlg-admin-archive-category.png)

#### Forms tab

![Forms](img/admin-department-forms.png)

Questions are grouped per category and can be reordered.

**Add a question.** Choose where it is asked, the question, help text, type (text, choice, date, yes/no and others) and whether an answer is required. The type cannot be changed afterwards.

![Add question](img/dlg-admin-add-question.png)

**Edit question.** Change wording, help text and required.

![Edit question](img/dlg-admin-edit-question.png)

**Retire question?** People will no longer be asked it; answers already given are kept. This is final.

![Retire question](img/dlg-admin-retire-question.png)

### Roles and access

Menu: **Roles and access**. Choose **Global** or a department at the top. Tabs: **Roles** and **Who has access**.

![Roles](img/admin-roles.png)

**New role.** Name, description and a list of rights to tick. A duplicate name or no rights shows a message beside **Create role**.

![New role](img/dlg-admin-new-role.png)

**Edit role.** Same form; **Review changes** shows who is affected before **Save changes**.

![Edit role](img/dlg-admin-edit-role.png)

**Copy a role.** Copy from an existing role into a department (or Global), with a new name.

![Copy role](img/dlg-admin-copy-role.png)

![Who has access](img/admin-grants.png)

**Grant a role.** Look up a person by email (**Find**), choose the role, optionally a team and an end date.

![Grant role](img/dlg-admin-grant-role.png)

**Held-back rights (Exclusions).** Remove single rights from one person's role without changing the role. **Hold back** adds one, **Restore** takes it away.

![Exclusions](img/dlg-admin-exclusions.png)

**Take this role away? (Revoke).** Shows in plain words what the person will lose, then **Revoke**.

![Revoke](img/dlg-admin-revoke.png)

### Access review

![Access review](img/admin-admin-access-review.png)

All grants with filters, **Revoke** and **Download CSV**. Revoke shows the same preview:

![Revoke from review](img/dlg-admin-review-revoke.png)

### Audit log

![Audit log](img/admin-admin-audit-log.png)

Every important action: who, what, which record, when. Filter by department, action, record type and dates. Click a row for the full entry:

![Audit entry](img/dlg-admin-audit-entry.png)

---

## 9. Auditor guide

Sign in as `browser.tester@example.com`. An auditor can **see** complaints, the team queue, analytics, the audit log and the access review, but cannot change anything.

![Auditor home](img/auditor-home.png)

A complaint page shows the real status but has no action buttons and no comment box:

![Complaint as the auditor sees it](img/auditor-complaint.png)

Users and role editing are refused:

![No access](img/auditor-no-access.png)

The audit log and access review look the same as the administrator's, without **Revoke**.

---

## 10. Your account: profile, password, backup codes

Press the profile icon at the top right.

![Profile](img/profile-page-full.png)

- **Your details** are read-only. Contact an administrator to change them.
- **Password**: enter the current and the new password. Changing it signs out your other devices. A wrong current password shows the server's message.
- **Backup security codes**: press **Create codes** (or **Create new codes**, which replaces the old ones). The yellow banner on every page offers the same.

![Backup codes start](img/dlg-backup-codes-start.png)

You get five codes **shown only once**. Press **Copy all** or write them down, then **I have saved them**. Each code recovers your account once through **Forgot your password?**

![Backup codes shown](img/dlg-backup-codes-shown.png)

### Notifications

![Notifications page](img/notifications-page.png)

The bell shows the unread count; new items also appear live as a pop-up. **Mark all as read** clears them.

---

## 11. Using a phone

On a narrow screen the menu becomes a bottom bar with up to four items and **More** for the rest. Lists become stacked cards and tabs scroll sideways.

![My complaints on a phone](img/phone-my-complaints.png)

---

## 12. Complaint statuses

| Status | Meaning |
| --- | --- |
| Waiting | Filed, not yet given to anyone |
| In queue | Assigned to a worker who has not started |
| In progress | A worker is on it |
| Needs attention | Sent back, the manager should decide |
| Resolved | Worker finished; the requester can rate, close or reopen |
| Closed | Finished, no more actions |
| Reopened | Requester said it is not fixed |

---

## 13. Troubleshooting

| Problem | What to do |
| --- | --- |
| "Wrong email or password" | Check the account in section 1; passwords are case sensitive |
| "Your session expired" | Sign in again |
| "You don't have access to this page" | Your role does not include it; ask an administrator |
| A menu item is missing | Your rights differ from what you expect; ask an administrator to check your access |
| Figures look old | Analytics and performance refresh periodically; see "refreshed" on the page |
| Forgot password and no backup codes | Ask an administrator to reset it |
| An upload is refused | Check file type and size; at most 10 files |
| "Someone else changed this" | Reload the complaint and try again |

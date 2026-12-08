# PROGRESS.md: DispatchPro handoff file

Last updated: 2026-11-26. Owner: Julia.

Any AI tool (Claude, ChatGPT, OpenCode, Cursor, Claude Code) must read this file after AGENTS.md at the start of every session, and update it after every finished step.

## How to start a new AI session (copy this)

> I am Julia, a beginner building DispatchPro (a logistics platform for Nigerian delivery companies) as a real business. Read AGENTS.md first, then PROGRESS.md, then PRD.md, ARCHITECTURE.md and DESIGN_SYSTEM.md. Explain things in very simple English, work in small steps, and stop at each checkpoint. Do not repeat steps already marked done in PROGRESS.md. After each finished step, give me the updated lines to put in PROGRESS.md. Tell me what the current step is and what I must do next. First ask me to run `git log --oneline -5` and `git status`, and trust the real state over any note. Never ask me for passwords, secret keys, tokens or the contents of .env files. I use Windows, PowerShell and VS Code.

## Current status
- Current phase: **Phase 6: driver mobile view**
- Current step: Phase 6 works on the laptop. Next: upgrade Next.js to 16.4.6 (security), then test the driver screens online and on a real phone.
- Last checkpoint passed: Phase 5 Step 9: the whole dispatcher flow works on staging (Neon, Render, Vercel), 14 Nov 2026. Phase 3 done. Figma exports are in `docs/design/`.

## Phase 2 steps (backend)

- [x] Step 1: Created `backend/apps/` (with `__init__.py`) and the `companies` app at `backend/apps/companies/`. Set `name = "apps.companies"` in its `apps.py`. Added `"apps.companies"` to `INSTALLED_APPS`. No migration run.
- [x] Step 2: Wrote the `Company` model (name, slug, phone, address, is_active, created_at, updated_at).
- [x] Step 3: Created the `accounts` app and the custom `User` model (email login, full_name, phone, role, company).
- [x] Step 4: Ran `makemigrations` (companies 0001, accounts 0001) and the FIRST `migrate`. Migration files are committed to Git.
- [x] Step 5: Created a superuser. Added `UserAdmin` with custom forms for email login. Created a demo company and a demo dispatcher in the admin. The database refused a non-superuser with no company.
- [x] Step 6: JWT login (`/api/v1/auth/login/`, `/auth/refresh/`) and `GET /api/v1/auth/me/`. All endpoints require login by default. Access token 30 minutes, refresh token 7 days.
- [x] Step 7: Role permission classes, `CompanyScopedMixin` (tenant isolation), read-only `GET /api/v1/users/` for admins, pagination (25 per page), standard error shape. (Marked done on 2026-10-23 because the 14 tests in Step 8 prove roles and tenant isolation. Julia reported the backend as done.)
- [x] Step 8: Tests with pytest-django (`conftest.py`, `tests/test_auth.py`, `tests/test_users.py`). 14 passed. They prove: login works, wrong password refused, /auth/me/ needs a token, database refuses a non-superuser with no company, an admin sees only their own company's users, another company's user returns 404, only admins may list users, superuser has no API access, users of a deactivated company are refused.
- [x] Step 9: Committed and pushed.

## Phase 2B steps (frontend login)

- [x] Step 1: Checked the frontend. Next 16.4.2, React 19.3.0, Tailwind 4, TypeScript. At the start only `app/layout.tsx`, `app/page.tsx` and `app/globals.css` existed.
- [x] Step 2: Colour tokens from DESIGN_SYSTEM.md section 2.1 are already in `globals.css`. Job status colours (section 2.2) were added later (Phase 5, Step 2). Fixed the test page so button text uses `text-on-primary`.
- [x] Step 3: Installed react-hook-form, zod, @hookform/resolvers (pinned to v5), @tanstack/react-query, lucide-react in `frontend/`. `package-lock.json` is committed.
- [x] Step 4: Login page at `/login`: `Button`, `FormField`, Zod rules (`lib/schemas/auth.ts`), validated form. Tested in the browser. Committed as e89adb0.
- [x] Step 5: Connect the form to the server. Done 2026-10-27.
  - [x] Part 1: backend runs and returns 401 at /auth/me/. `frontend/.env.local` exists and is ignored by Git (checked 2026-10-23, contents never shown). Confirmed 2026-10-24: login works in the browser, so the frontend reads .env.local. `npm run dev` was restarted after `.env.local` was made.
  - [x] Part 2: wrote `frontend/lib/api.ts` (ApiError, apiFetch, login). It was first saved in `lib/schemas/` by mistake and moved to `lib/api.ts` with `git mv`. `npx tsc --noEmit` and `npm run lint` pass. Committed and pushed.
    - [x] Part 2b: backend login contract verified: field `email`, default SimpleJWT view, returns `access` and `refresh`. api.ts matches.
  - [x] Part 3: login form works with secure cookies, friendly errors, and redirect by role. Done 2026-10-27.
    - [x] Piece 1: `onSubmit` calls `login()`. Red message on error, green message on success. Tokens are NOT kept yet.
    - [x] Piece 1b: browser test passed (2026-10-24). Right password shows the green message. Wrong password shows the server's red message ("No active account found with the given credentials"). Login now ignores capitals in the email.
    - [x] Piece 2: friendly messages (2026-10-27). The server sends `{code, message, details}`. `friendlyLoginError` in `app/login/page.tsx` shows: "Wrong email or password. Please try again." for `authentication_failed`, "Cannot reach the server..." for `network_error`, and a general message for anything else. Tested in the browser.
    - [x] Piece 3: `getCurrentUser()` and `requireUser()` in `lib/server/session.ts` call `/auth/me/` with the access cookie. (Written there, not in `lib/api.ts`.)
    - [x] Piece 4: redirect by role. The login route returns `redirectTo` from `lib/roles.ts` (admin and dispatcher to `/dispatch`, driver to `/driver`). A customer is refused with `no_access_area` because there is no customer area yet. Placeholder pages `app/dispatch/page.tsx` and `app/driver/page.tsx` check the role. Tested 2026-10-27: login, log out, guard without login, and wrong role all work.
- [x] Step 6: Tokens are kept in httpOnly cookies (`dp_access` 30 minutes, `dp_refresh` 7 days), set by Next.js route handlers `app/api/session/login` and `app/api/session/logout`. Log out button in `components/logout-button.tsx`. Checked: `document.cookie` does not show the tokens.
- [x] Step 7: Automatic renewal of the access token (2026-10-27). `lib/server/session.ts` sends the person to `app/api/session/refresh` when the access cookie is missing but a refresh cookie exists. The route asks Django for a new token, checks it with `/auth/me/`, and returns to `/dispatch` or `/driver` (only those two are allowed). On any failure, cookies are cleared and the person goes to `/login`. Tested in the browser: renewal works (the backend showed `POST /api/v1/auth/refresh/ 200`). Cookie settings live in `lib/server/cookies.ts` (`setAuthCookies`, `clearAuthCookies`). The login page shows a friendly message for HTTP 429.

## Phase 3 steps (jobs and status workflow, backend)

- [x] Step 1: `fleet` app with `DriverProfile` (the user must be a driver of the same company). 3 tests. Migration `fleet 0001`.
- [x] Step 2: `jobs` app with `DeliveryJob` (random tracking code `DP-XXXXXX`, database rules for weight, driver and creator in the same company) and `JobEvent` (append-only ledger). Read-only in the Django admin. 8 tests. Migration `jobs 0001`. 28 tests pass in total (2026-10-28).
- [x] Step 3: `workflow.py` (the one table of allowed moves, mirrors PRD section 5), `services.py` with `create_job()` and `change_status()` (locks the job, checks the move and the person, writes the event, updates driver availability), and the `FailedDelivery` model (migration `jobs 0002`). 141 tests pass in total (2026-10-28). Decisions: admin can do everything a dispatcher can; only people of the job's own company can touch it; a driver who is off duty cannot be assigned; a driver becomes "on job" at pick-up and "available" again when nothing is in their hands; `change_status()` has one extra input, `driver`, used only when assigning.
- [x] Step 4: jobs API: `GET, POST /jobs/`, `GET /jobs/{id}/` (with timeline), `POST /jobs/{id}/assign/`, `POST /jobs/{id}/transition/`, `GET /driver/jobs/`. Company scoping on every query, a driver sees only their own jobs, another company's job gives 404, errors use the standard shape (409 illegal move, 403 wrong person, 400 missing driver or reason). Tests pass (date).
- [x] Step 5: `python manage.py seed_demo --company-slug <slug> --driver-email <email>` adds a demo driver and 3 demo jobs (pending, assigned, in transit) through `create_job` and `change_status`. Only works when DEBUG is on, adds only, never deletes. Checked in the admin: jobs, 5 events on one job, driver shows on_job, admin refuses edits. PHASE 3 DONE (date).

## Phase 5 steps (dispatcher dashboard)

- [x] Step 1 (backend): `GET /drivers/` (name, phone, availability, active_jobs; own company only, active users only), job list filters `driver`, `created_from`, `created_to`, `search` (Lagos dates), and `GET /jobs/summary/` (total, in_transit, delivered_today, failed_today). Tests pass (date).
- [x] Step 2: `lib/status.ts` (the nine statuses, labels, `isJobStatus`), `components/ui/status-badge.tsx` (`StatusBadge`: icon + label + colour, unknown status shown neutral) and the `--status-*` colours in `globals.css`. Contrast checked: all 9 pairs pass 4.5:1 on the card surface (lowest: failed 4.9). `tsc` and lint pass.
- [x] Step 3: `app/dispatch/layout.tsx` (Suspense + `DispatchShell`), `components/dispatch/` (`dispatch-shell` with the role guard, `sidebar-nav` showing only Jobs, `tracking-search` sending to `/dispatch?search=`). `getCurrentUser` now uses React `cache` so the backend is asked once per page load. `dispatch/page.tsx` and `loading.tsx` rewritten to fit the frame. tsc and lint pass; checked in the browser (date).
- [x] Step 4: the pipe `/api/backend/[...path]` (`app/api/backend/[...path]/route.ts`, `lib/server/backend.ts`). Allow-list jobs, drivers, driver; GET and POST only; JSON-only POST; safe path pieces; adds the token on the server; on 401 renews once with the refresh cookie and retries. Checked in the browser console: summary returns real numbers, `/users/` is refused with not_found (date). Renewal inside the pipe is NOT yet tested.
- [x] Step 5: jobs board. 5a: stat cards, table, 15-second refresh, loading/empty/error states, outage handling (backend off no longer signs the person out). 5b: filters (status, driver, date; date defaults to All time so an old Pending job never disappears), search from the top bar, page buttons, state kept in the address bar (`lib/job-filters.ts`, `job-filter-bar.tsx`, `pagination.tsx`). Checked in the browser (date). Page buttons NOT tested (needs more than 25 jobs). Outage fix: `app/api/session/refresh/route.ts` signs out only on a clear 400/401/403 and otherwise sends the person to `/unavailable` with the cookies kept (checked in the browser, date).
- [x] Step 6: "New job" form at `/dispatch/jobs/new` (`components/dispatch/new-job-form.tsx`, `lib/schemas/job.ts`, `lib/phone.ts`, `createJob` and `useCreateJob`). First version written by OpenCode, then reviewed and rewritten (it forgot `method: "POST"`, used a wrong loading flag, rejected an empty optional distance, made the required description optional, and accepted only 08... numbers). Phones are saved as +234XXXXXXXXXX. Server field errors show under the fields. Checked in the browser (date).
- [x] Step 7: job detail page at `/dispatch/jobs/[id]` (`components/dispatch/job-detail.tsx`, `fetchJob`, `useJob`, `JobEvent` and `JobDetail` types). Shows pickup, drop-off, package, driver and the status timeline. Tracking codes on the board link to it. Unknown or non-numeric ids show "not found". Checked in the browser (11 Nov 2026).
- [x] Backend phone check: `apps/jobs/validators.py` (`normalize_ng_phone`) used by `JobCreateSerializer`. Written by OpenCode, reviewed and fixed by Claude (digits from other scripts and extra "+" signs were accepted). The same rules live in `frontend/lib/phone.ts`; keep the two in step.
- [x] Step 8: action buttons on the job detail page (`components/dispatch/job-actions.tsx`, `components/ui/modal.tsx`, `lib/job-actions.ts`, `assignJob`, `changeJobStatus`, `useAssignJob`, `useChangeJobStatus`). Assign driver, Unassign driver and Cancel job, each with a confirm box (the browser's own `<dialog>`). Buttons shown follow TRANSITIONS; the backend is still the guard. Checked in the browser (13 Nov 2026).
- [x] Step 8b: Retry delivery (failed to pending) and Mark returned (failed to returned) buttons for failed jobs, in the same `job-actions.tsx`. Tested locally with a failed job made by a one-off script (not in the repo) that uses the real `change_status`. After a retry the attempt number goes up (checked in the database). Checked in the browser (13 Nov 2026).
- [x] Step 8c: "Create a copy" button on cancelled jobs. Opens `/dispatch/jobs/new?copy=<id>`, which loads that job and fills the New job form (`components/dispatch/new-job-from-copy.tsx`). Only the delivery facts are copied; the old job stays cancelled and the new job gets its own tracking code. Checked in the browser (13 Nov 2026).
- [x] Step 9: tested the dispatcher flow on staging (Vercel + Render + Neon): sign in, create job, detail page, assign, unassign, cancel, create a copy, sign out and in. All worked (14 Nov 2026). The online driver profile had to be made by hand (see Deployment Step 6). Failed-job buttons were tested only on the laptop.

## Phase 6 steps (driver mobile view)

- [x] Step 1: driver job list at `/driver` (`components/driver/driver-job-list.tsx`, `driver-job-card.tsx`, `hooks/use-driver-jobs.ts`, `fetchDriverJobs`). Phone-first cards in "Active" and "Earlier" groups, 15-second refresh. The card was drafted by OpenCode and reviewed by Claude. `app/driver/layout.tsx` adds the TanStack Query provider (it was missing at first, and the page crashed with "No QueryClient set"). Checked in the browser on the laptop (17 Nov 2026).
- [x] Step 2: driver job page `/driver/jobs/[id]` (`components/driver/driver-job-detail.tsx`, `driver-job-view.tsx`). Pickup and drop-off with tap-to-call phones, package, history, 15-second refresh, "not found" message. `driver-job-view.tsx` was drafted by OpenCode and rewritten by Claude (History spacing, text colours, row keys). Checked in the browser on the laptop (17 Nov 2026). Not tested on a real phone or online yet.
- [x] Step 3: driver action buttons on the job page (`components/driver/driver-job-actions.tsx`, `lib/driver-actions.ts`, `lib/driver-api.ts`, `useDriverMove`). A bar at the bottom of the screen shows only the moves the workflow allows: Accept or Reject (assigned), Picked up (accepted), Start trip (picked up), Delivered or Failed with a reason (in transit). Each move has a confirm box. Reject returns the driver to the list. Written by Claude. Checked in the browser on the laptop (17 Nov 2026). Not tested on a real phone or online yet.
- Step 4: Online and real-phone test passed (2026-11-20): admin assigned a job on the laptop, the driver on a phone accepted, picked up, started the trip and delivered it; a second job was marked failed (phone unreachable) and the dispatcher could retry or return it and assign another rider.

## Phase 4 steps (accounts: invite and password reset)

- Step 1a: Invitation table and logic (create, find, accept; hash only stored; 3 day expiry; single use). Done 2026-11-19, 10 new tests, 187 in total.
- Step 1b: Invitation web endpoints (create for admins, public look-up and accept), invite_admin command for the platform owner, throttles. Done 2026-11-19, 13 new tests.
- Step 2: Forgot password and reset password (link works once, expires in 1 hour, same answer for known and unknown emails, limited to 3 a hour per email). Emails are printed in the backend terminal for now. Done 2026-11-20, 10 new tests, 210 in total.
- Step 3a: Public doors in the Next.js server (invitation look-up and accept, forgot password, reset password) and the browser functions in lib/api.ts. Only allowed fields are forwarded, no cookies set. Tested on the laptop: fake link gives 400, reset email printed in the backend terminal. Done 2026-11-20.
- Step 3b: Forgot password page, reset password page (/reset-password/<uid>/<token>), "Forgot password?" link on login. Tested by hand on the laptop: bad email, mismatch, weak password, good password, login with the new one. Note: the console email cuts long lines with "=", so a copied link was incomplete; in dev the backend now also prints the whole link. Done 2026-11-20.
- Step 3c: Retry limits: 5 reset emails an hour per email, 5 tries an hour per reset link (a new link starts fresh), 20 a minute per address. Done 2026-11-20.
- Step 4: Accept invite page (/accept-invite/<token>): checks the link, shows company, role and email, creates the account, never signs the person in. Tested by hand on the laptop: look-up, mismatch, weak password, bad phone, good form, sign in, reused link, nonsense link. Done 2026-11-20.
- Step 5: Team page (/dispatch/team, admins only): an admin invites a dispatcher or driver by email and gets a link to copy and send. The Next.js pipe allows exactly one extra address, auth/invitations. A "Team" link shows in the sidebar for admins only. Tested by hand on the laptop. Done 2026-11-20.
Last updated: 2026-11-20. Owner: Julia.
- Step 6: Online (staging) database migrated (accounts.0002_invitation, Invitation table). First online admin for Billy Logistics created with the invite_admin command and the accept-invite page on the online site. Connection string removed from the terminal afterwards. Done 2026-11-20.
- Step 7: Tested online: the admin invited a driver from the Team page, the driver created an account from the link and signed in. The Team link in the sidebar was missing at first because the change was not committed; fixed. Done 2026-11-20.
- Step 9: Phone menu for admins and dispatchers (three-line button in the top bar below md width, same links as the sidebar, closes on link tap, Escape or tap outside; Team shown to admins only). Tested on a phone. Done 2026-11-20.
- Step 10a: Homepage images (hero rider and handover) made with an AI image generator and saved in frontend/public/images. Placeholders only: check the generator's commercial-use terms before launch. Done 2026-11-21.
- Step 10b: Contact form backend. New app apps/inquiries: ContactMessage model, public POST /api/v1/contact/, honeypot field "website", limit 10 per hour per IP, messages read in Django admin. 218 tests passed. Done 2026-11-21.
- Step 10c: Homepage built in Next.js with Tailwind (hp- tokens), responsive layout, contact form wired to /api/public/contact. Checked tsc, lint, build. Done 2026-11-21 (online check still to do).
- Step 11a: Public tracking door. GET /api/v1/public/track/<code>/ returns only status, company name, support phone and timeline. No phones, addresses, names or package details. Wrong guesses limited to 60 per hour per IP (only wrong guesses are counted because of the shared-IP issue). 6 tests passed. Done 2026-11-21.
- Step 11b: Customer tracking pages /track and /track/<code> (Next.js, BFF route /api/public/track/[code]). tsc, lint and build passed. Done 2026-11-21 (online test with a real code still to do).
- Step 11c: "Track delivery" link added to the homepage menu (desktop and phone). Done 2026-11-21.
- Step 12a: Email notice for the contact form. New apps/inquiries/notify.py sends an email through Resend's web API (Render free blocks normal SMTP ports). Needs RESEND_API_KEY and CONTACT_NOTIFY_EMAIL in Render's environment. No key means no email. A failed email never loses the message. 9 contact tests passed. Code pushed 2026-11-21 (key and online test still to do).
- Step 12b: Public health address GET /api/v1/health/ (returns {"status":"ok"}, no database, no private data). 2 tests passed. Online check passed 2026-11-21. Used for a free uptime monitor (UptimeRobot, 5 minute checks) to stop the Render free server sleeping. Render free allows 750 hours per month for ALL free web services together, so only one can be kept awake.
- Step 12c: Online safety check. A non-existent page on the backend shows a plain "Not Found" (DEBUG is off). Settings reviewed: DEBUG default False, secure cookies on, HTTPS redirect on, HSTS 3600 (low on purpose, raise before real customers). Done 2026-11-21.
- Step 12d: Online data check (read-only). 5 users, 3 test jobs, 4 contact messages. Decision: keep company 1 (Billy Logistics) as the demo company. Do not delete test jobs, because history is permanent and companies are separate. Each real customer gets a NEW company. Done 2026-11-21.
- Step 13a: Team management backend. Admin-only addresses under /api/v1/team/: list people, deactivate and reactivate, list pending invitations, make a new invitation link (old link stops working). Rules: cannot deactivate yourself; cannot deactivate a driver with a job in progress; only own company. Deactivated people cannot log in and old access tokens are rejected. 12 new tests, 242 passed in total. Done 2026-11-22.
- Step 13b: Team page screen. The website pipe now allows the word "team" (Django still checks admin). New components team-members.tsx (people list with Active/Deactivated, Deactivate with "Are you sure?", Reactivate) and pending-invitations.tsx (waiting invitations, New link, Copy link). tsc, lint and build passed. Done 2026-11-22 (online test still to do).
- Step 14a: Rate limits cannot be faked. New middleware config/client_ip.py trusts only the LAST address in X-Forwarded-For (added by Render) and ignores the rest, so a visitor cannot dodge limits by writing fake addresses in that header. 3 new tests. Done 2026-11-22.
- Step 14b: Real visitor address for the limits. The website adds X-Client-IP and X-BFF-Secret to calls on the three public doors (login, public forms, tracking). Django trusts the address only if the secret matches BFF_SHARED_SECRET (set in Render and Vercel, never in git). With no secret set, the old behaviour stays. 3 new tests. Code pushed 2026-11-22. Secret set in Render and Vercel. Online check passed 2026-11-22: the saved contact message address matched the phone's real address.
- Step 13c: Team page online test passed 2026-11-22 (people list, deactivate and reactivate, driver message, waiting invitations and New link, deactivated person cannot log in).
- Step 15a: Privacy notice page /privacy (plain language, describes what the service really does: contact form, accounts, deliveries, tracking page, IP address for abuse limits, providers outside Nigeria). The owner name is the OPERATOR line in app/privacy/page.tsx. Read and approved by Julia 2026-11-22. A Nigerian lawyer must check it, and whether DispatchPro must register with the Nigeria Data Protection Commission, before real customers.
- Step 16: Practice run with a pretend company ("Practice Express Ltd") passed 2026-11-22: company created in admin, admin invited with invite_admin, admin accepted, invited a dispatcher and a driver, a full delivery with tracking, and separation from Billy Logistics confirmed. Checklist saved in docs/NEW_CUSTOMER_CHECKLIST.md.
- Step 17: Admin "Reset password link" for dispatchers and drivers. Backend POST /api/v1/team/<id>/reset-link/ (admin only, own company, not self, not admins, not deactivated people, limited per hour; 6 tests) and a button on the Team page with a link box and Copy link. The link is the same kind as the forgot-password link: works once, expires in 1 hour. Pushed 2026-11-22. Online test still to do.
- Step 17b: Reset refuses the old password. In the confirm step of password reset (forgot-password links and admin reset links), a new password equal to the current one is refused with "You cannot use your old password. Please choose a different one." (code weak_password, so the page already shows it). The link stays valid for another try. 2 new tests. Found by Julia in the online test 2026-11-22. Pushed 2026-11-22.
Online test passed 2026-11-22: reset with the old password shows "You cannot use your old password...", then a different password works.
- Step 18a: Change my password, backend. POST /api/v1/auth/change-password/ (any signed-in person): checks the current password, refuses the same password, applies the strength rules, limited to 10 tries per hour per person. A wrong current password gives 400 (not 401, so the website does not sign the person out). 6 tests. Pushed 2026-11-22. Screen still to do.
- Step 18b: Change-my-password screen (website). Page at /dispatch/account for admins and dispatchers, form with current, new and repeat password, "My account" link in the menu, pipe allow-list now includes auth/change-password. Tested online: password change works.
- Step 18c: Driver "My account" link on My jobs page, and /driver/account now checks the role (drivers only). Tested online.
- Step 19a done online: Neon migrated (token_blacklist tables). Login works again after the migration. Lesson: migrate Neon BEFORE pushing code that needs new tables.
- Step 19b: Website logout now cancels the long ticket in Django (waits 4 seconds at most, then signs out anyway). Changing the password shows a message, signs you out and opens the login page. Tested online: logout, password change, new password works, old password fails, wrong current password does not sign out. Login-ticket work finished.
- Step 20a: Privacy note under the contact form (one sentence with a link to /privacy). Only the note and one import were added; the form itself is unchanged.
- Step 21a: Reports backend. GET /api/v1/reports/summary/ (admin only, own company only, optional date_from/date_to, default last 7 days, max 1 year). Returns total jobs, count per status, delivery rate, per-driver counts, failure reasons, delivered distance. 11 tests. No money yet: jobs have no fee field. Report screen (website) still to do.
- Step 21b: Reports screen (website). Admin-only page /dispatch/reports with date range (empty = last 7 days), number cards, jobs by status, jobs per driver, failure reasons, friendly empty messages. "Reports" menu item for admins only; pipe allow-list includes reports. Tested online as admin and dispatcher. No money yet (jobs have no fee field).
- Step 22b: Delivery fee (website). Optional "Delivery fee (naira)" box in the new-job form (at most 2 decimals, never negative, friendly errors), fee copied by "copy a job", fee shown on the job page ("Not set" when empty), "Fees from delivered jobs" card on Reports with a note when delivered jobs have no fee. New lib/money.ts formats naira. Drivers and the public tracking page never show the fee. Tested online. Known limit: jobs cannot be edited after creation, so a wrong fee cannot be fixed yet.
- Step 23a: Edit a job (backend). POST /api/v1/jobs/<id>/edit/ for admins and dispatchers of the same company, only while the job is Pending or Assigned (409 job_locked otherwise). Only the facts of a job can change (addresses, contacts, phones, package, weight, distance, scheduled time, delivery fee), never status, driver, tracking code or company. Every real change writes one history line "Edited: ..." in the same transaction. Also fixed: the fee was visible to drivers in the answers of status changes and job creation (now hidden everywhere). 14 new tests. Website edit screen still to do.
- Step 23b: Edit job screen (website). "Edit job" button on the job page while the job is Pending or Assigned; box with all editable facts (addresses, contacts, phones, description, weight, distance, fee), same checks as the new-job form, Django errors shown under the boxes. Timeline shows edits as "Details edited" and the first line as "Job created". The edit address is a POST (like assign and transition), so the pipe needed no change. Tested online.
- Step 24a: Report CSV download. "Download spreadsheet (CSV)" button on the Reports page; the file is built in the browser from the loaded report (summary with fees, jobs by status, per driver, failure reasons), cells starting with = + - @ are made safe for Excel, UTF-8 marker for Excel. No backend change. Tested online.
- Step 24b: Project folder moved to Documents\JULIA_TECH_PROJECTS\dispatchpro (venv checked: runs from the new folder; backend check and 20 tests pass). ARCHITECTURE.md updated with a new section 0 (what changed since v1) and 10 decision rows.
- Step 25a: Maintenance note (docs/MAINTENANCE.md): once a month run flushexpiredtokens against Neon (same careful Neon routine) to delete expired login ticket rows. Tried locally first.
- Step 26a: Homepage "How it works" (4 steps with titles) and "Questions" (6 separate click-to-open answers) sections added in components/site/how-it-works-faq.tsx. Built by OpenCode, reviewed and rewritten by hand (the first version had all six questions inside one box, and no step titles). Checked on screen: cards, open/close, Tab key, phone width, Privacy link. Old HowItWorks in home-sections.tsx is now unused.
- Step 26b: Fixed Step 23a wording: edit job is POST /api/v1/jobs/<id>/edit/ (not PATCH), because the pipe only allows GET and POST.
- Step 26c: Removed the old unused HowItWorks and its STEPS list from home-sections.tsx (32 lines). tsc clean. Lint shows 1 known warning in change-password-form.tsx (window.location.assign, kept on purpose for a full reload after a password change).
- Step 27a: Backup restore test PASSED. Neon backup of 2026-11-26 restored into a throwaway local database: all 19 tables, with right row counts (jobs 5, users 9, job events 35). First try failed because Neon adds a Neon-only column setting (pg_attver) that local PostgreSQL rejects; fix is to remove those lines from the SQL text before loading. Written into docs/MAINTENANCE.md. Throwaway database deleted.
- Step 28a: Practice day with a fresh company "Day One Logistics Ltd" (company id 3) PASSED. Created the company in the online admin, invited the admin from the Neon terminal, admin invited a dispatcher and a driver. Checked: Team and Jobs show only that company's data; dispatcher sees only Jobs and My account and is sent away from /dispatch/team; driver moved jobs to delivered and failed on a phone-size screen with nothing confusing or slow; Billy Logistics admin gets "not found" for a Day One job (and Day One job 7 shows for its own dispatcher); public /track shows only status and company name.
- Step 28b: Operator name for the privacy page: Chiamaka Julia Kenneth.
- Step 28c: Privacy page now names the operator (Chiamaka Julia Kenneth) and its "updated" date is 8 December 2026. Old placeholder comment replaced. Still to do later: lawyer check of the privacy notice and the NDPC registration decision.
- Step 29a: Fixed the backups line in docs/NEW_CUSTOMER_CHECKLIST.md, added docs/PILOT_NOTE.md (honest one-page note for a pilot company), and switched off the 3 old Practice Express test users in the admin (not deleted). Left for later by choice: Sentry error monitoring and everything that needs a real client (paid hosting, own domain and email, lawyer check, NDPC decision, search and paging, notifications, live map).

## Phase checklist

- [x] Planning, PRD, design system, architecture
- [x] 1A Backend skeleton
- [x] 1B Frontend skeleton
- [x] Figma wireframes (dispatcher board, driver job view, job detail)
- [x] 2 Auth, roles, companies (backend and frontend login done, 2026-10-27)
- [x] 3 Jobs and status workflow
- [x] First deployment (staging)
- [ ] 4 Drivers and vehicles (create staff and drivers from the website, password reset, vehicles)
- [x] 5 Dispatcher dashboard (done 14 Nov 2026)
- [ ] 6 Driver mobile view
- [ ] 7 Fees and failed deliveries
- [ ] 8 Reports
- [ ] 9 Maps and customer tracking
- [ ] 10 Notifications, hardening, real-time

## Deployment steps (staging)

- [x] Step 1: settings read `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, `DATABASE_URL` and `USE_HTTPS` from the environment (the old DB_* values still work on the laptop). Added gunicorn, whitenoise, dj-database-url. `requirements.txt` saved with `Out-File -Encoding ascii` (plain `>` in PowerShell makes a file pip cannot read). 160 tests pass.
- [x] Step 2: Neon project `dispatchpro-staging`, region AWS Frankfurt, direct (non-pooled) connection. Checked from the laptop with `showmigrations` (all boxes empty, as expected). The connection string is saved only in a private place, NEVER in Git, chat or any file in the project. Render must use the same region (Frankfurt).
- [x] Step 3: Render backend is live (free plan, gunicorn, whitenoise). Settings come from environment variables in Render, never from Git.
- [x] Step 4: ran `migrate` against Neon from the laptop by setting DATABASE_URL in that terminal only, then clearing it (a running `runserver` keeps the old value, so close the window). Created the online superuser (password typed by Julia, never shared) and, in the online admin, a staging company, a dispatcher and a driver. Local and online are two separate databases. Online API check: /api/v1/auth/me/ returns our standard not_authenticated error. Address: https://dispatchpro-api-zgvp.onrender.com
- [x] Step 5: Vercel project from `frontend` (Root Directory `frontend`), one variable `NEXT_PUBLIC_API_URL` = the Render address + `/api/v1`. `npm run lint` and `npm run build` pass. Address: https://dispatchpro-one.vercel.app . Tested on a laptop browser: wrong password message, online dispatcher and driver sign in and land on their pages. NOT tested on a phone yet (do it in Phase 6).
- [x] Step 6 (14 Nov 2026): the online dispatcher's password was reset and the online driver profile was created with commands run against Neon from the laptop (DATABASE_URL set only in that terminal, checked it was the DispatchPro database, then removed and the terminal closed). Online users: one admin superuser, one dispatcher, one driver.

## Decisions made

- Cancelled jobs are final (no reopen, no Retry, no Mark returned): they never left the sender. To redo one, use "Create a copy". Failed jobs get Retry and Mark returned. Decided 13 Nov 2026.
- Proposed 14 Nov 2026, NOT yet confirmed by Julia: no open public sign-up at first. The platform owner creates each company and its first admin; the company admin invites dispatchers and drivers by email link; password reset works by email; self-service company sign-up (with email check and approval) comes later.
- Multi-tenant from day one (Company model).
- Stack: Next.js + TypeScript, Django + DRF, PostgreSQL (see ARCHITECTURE.md).
- Do NOT run `python manage.py migrate` until the custom `accounts.User` is written and `AUTH_USER_MODEL` is set (done in Phase 2). Do not reset the database without asking Julia.
- Repository is private on GitHub (chiamaka-pixel/dispatchpro). Push at the end of every session.
- Windows laptop, PowerShell, VS Code. Database name: `dispatchpro`.
- Design system v2: dark theme, charcoal and amber, no blue, text on amber is always dark. Tokens live in `frontend/app/globals.css`.
- Figma file "DispatchPro" (wireframes: dispatcher board, job detail, driver job view): https://www.figma.com/design/quU3Ibqts8PtB28N3enMst/DispatchPro?node-id=0-1&t=7FUgCrb7m8aGh3Nm-1 . Exported pictures are in `docs/design/`.
- The login page has no Figma frame. It follows DESIGN_SYSTEM.md only. Design it in Figma and polish it after the login flow works.
- shadcn/ui is NOT installed on purpose. `shadcn init` rewrites `globals.css` and could overwrite our tokens, so for now `Button`, `FormField` and `Modal` are small hand-written components in `frontend/components/ui/`.
- Frontend imports use relative paths (the `@/` alias was not confirmed).
- The API client lives at `frontend/lib/api.ts`. The `lib/schemas/` folder is only for Zod form rules.
- Token storage decision (2026-10-27, chosen by Julia): keep tokens in httpOnly cookies set by Next.js route handlers (`app/api/session/...`). Not localStorage. The access token lasts 30 minutes.
- Placeholder areas use plain folders `app/dispatch` and `app/driver` for now, not route groups. Each protected page has a `loading.tsx` because `next.config.ts` has `cacheComponents: true` (pages that read cookies need a waiting sign, or Next.js warns "Blocking Route").
- Screens show ONLY the actions the workflow allows for the job's status (for example no Cancel or Reassign once a job is In transit). Fee, vehicle and map are hidden until their phases (7, 4, 9); no fake numbers on screen. The Figma wireframe shows Cancel and Reassign on an In transit job; that was only sample data and is not the rule.
- The browser never talks to Django. Client-side data (job board polling, actions) goes through our own pipe `/api/backend/...`, which adds the token on the server.
- OpenCode may build self-contained pieces, but every change is reviewed line by line by Claude and tested by hand before commit. It never edits PROGRESS.md. Security code (login, passwords, tokens, permissions) is written by Claude, not OpenCode.
- Julia wants every file creation given as a copy-and-paste terminal command (PowerShell), with full paths.

## Open questions

- Is the sign-up model above (platform owner creates companies, company admin invites staff) what Julia wants?
- Which comes first: Phase 6 (driver mobile view), Phase 4 (create staff, password reset) or the public homepage?
- Can a seller use more than one logistics company? For v1, a customer or seller belongs to one company. Decide with the pilot company.
- Pilot company's real fee rules (zones, extra charges, cash on delivery).
- Julia's real weekly hours, to rescale the time estimate.

## To do when there is time

- Public homepage: `/` still shows the "Design token test page". Build a real homepage (hero, what it does, how it works, contact) with only true statements, no fake numbers or logos. Until then it can redirect to `/login`.
- Check which virtual environment is active: the prompt shows `(.venv)`, but the one made in the guide is `backend\venv`. Add `.venv/` to the root `.gitignore`.
- Read the pytest warnings (about 34 so far, never checked).

## What to give a new AI

For a coding tool that works inside the folder (Claude Code, OpenCode, Cursor): open the `dispatchpro` folder in it, then paste the starter message from the top of this file.

For a chat AI (Claude, ChatGPT): attach AGENTS.md, PROGRESS.md, PRD.md, ARCHITECTURE.md and DESIGN_SYSTEM.md, paste the starter message, and also attach or paste the files that the current step mentions and any error text.

Never give an AI: `.env`, `.env.local`, passwords, tokens or secret keys.

Figma: link is under Decisions made.

## Session log (newest first)

- 2026-11-19: Upgraded Next.js 16.4.2 to 16.4.6 (security fix). tsc, lint and `npm run build` pass. Phase 6 (driver mobile view) works on the laptop; online and real-phone tests still to do.
- 2026-11-14: Phase 5 finished. Step 9 passed on staging. Online dispatcher password reset and online driver profile created with Neon commands run from the laptop.
- 2026-11-13: Steps 8, 8b and 8c done (assign, unassign, cancel, retry, mark returned, create a copy).
- 2026-11-11: Step 7 (job detail page) and the backend phone check done. OpenCode wrote the phone check; Claude reviewed it and fixed three weak points.
- 2026-10-27: Phase 2 finished. Added automatic token renewal (`app/api/session/refresh`), cookie helpers, and a friendly message for too many login attempts. Renewal tested in the browser (refresh 200). Next: Phase 3.
- 2026-10-27: OpenCode added login rate limiting (5/min per IP) and lowercase emails for new users. Reviewed with `git diff` and `pytest` (17 passed). Committed. Known problem: the limit is per IP, to fix before deployment (later changed to per email).
- 2026-10-27: Phase 2B, Steps 5 and 6 done. Login works with httpOnly cookies set by Next.js route handlers. Role redirect, guard and log out tested in the browser. Added `loading.tsx` for `/dispatch` and `/driver`. Next: automatic token renewal.
- 2026-10-24: Phase 2B, Step 5 part 3 piece 1b done. Login failed because the email was compared exactly (users stored with capitals). Fixed with an `__iexact` lookup in `UserManager.get_by_natural_key`, plus a test. 15 tests pass. Login works in the browser.
- 2026-10-23: Phase 2B, Step 5 part 3 piece 1 written and saved. Lesson: the browser showed the OLD page because the new code was not saved into the file. Always check the file on disk with `Select-String` before testing. Next: browser test (piece 1b).
- 2026-10-23: Phase 2B, Step 5 part 2 done: api.ts was in `lib/schemas/` by mistake and was moved to `lib/api.ts`. Type check and lint pass. `.env.local` exists and is git-ignored. Backend login contract verified (email in, access and refresh out).
- 2026-10-23: Phase 2B, Step 4 done: login form validates in the browser. Committed as e89adb0.
- 2026-10-23: Phase 2B, Step 3 done and saved: packages installed (resolvers pinned to v5).
- 2026-10-23: Phase 2 backend finished (14 tests pass, including tenant isolation). Phase 2B started: frontend checked, tokens confirmed, test page fixed.
- 2026-10-23: Phase 2, Step 6 done: JWT login and /auth/me/ work.
- 2026-10-23: Phase 2, Step 5 done: superuser and Django admin work.
- 2026-10-23: Phase 2, Step 4 done: first migrate ran on an empty database with the custom User in place.
- 2026-10-23: Phase 2, Step 3 done: accounts app and custom User written and pushed.
- 2026-10-23: Phase 2, Step 2 done: Company model and admin written and pushed.
- 2026-10-23: Phase 2, Step 1 done: `companies` app created and registered.
- 2026-10-23: Pushed Figma link and cleaned PROGRESS.md to GitHub.
- 2026-10-23: Figma wireframes done: dispatcher board, job detail, driver job view (Figma file DispatchPro). Design system updated to v2 (dark, charcoal and amber, no blue).
- 2026-10-22: Finished Phase 1B. Frontend runs at localhost:3000.
- 2026-10-22: Finished Phase 1A. settings.py edited, runserver showed the Django welcome page, code pushed to the private GitHub repo. Fixed a missing backend/.env on the way.
- 2026-10-22: Planning finished.

## Known problems

Accounts and security (fix before real users):
- There is no "forgot password" yet. A forgotten online password needs the Neon command route. Build password reset by email.
- `POST /api/v1/users/` (create staff) is not built. Staff, driver users and driver profiles are made in the Django admin or with commands run against Neon from the laptop. Build "create staff / driver" before a real company uses it. Customers cannot log in to the web app yet (`no_access_area`).
- Log out deletes the cookies but does not cancel the refresh token on the backend, and refresh tokens are not rotated. A stolen refresh token works until it expires after 7 days. Add refresh-token blacklisting.
- Login limit: counted per email (5 a minute) plus a loose 60 a minute per address. Django still sees the front desk's address, not the visitor's. Before real users, pass the real visitor address in `X-Forwarded-For` and set `NUM_PROXIES` to match the host's proxy chain, with a test.
- The login counters live in the memory of one server process. That works with 1 gunicorn worker (staging). With more workers or servers, move the counters to a shared cache (database cache or Redis) before real traffic.
- `ALLOWED_HOSTS` and `CSRF_TRUSTED_ORIGINS` are loose on staging. Set the exact domains before real users.
- The renewal failure path (a fake or expired refresh cookie) and renewal inside the pipe were not tested in the browser. Outage handling was not tested with a real sleeping Render server either.

Hosting and data:
- Neon free tier puts the database to sleep when idle; the first request after a pause is slower. Vercel's free Hobby plan is for personal, non-commercial use. Render's free tier sleeps and has no shell. Move to paid plans (or other hosts) before the pilot company depends on the site. Also set up backups and crash alerts then.
- Staging data is small: one company, one dispatcher, one driver (with a driver profile since 14 Nov) and test jobs from Step 9. Delete the test jobs before the pilot. `seed_demo` works against Neon only when DEBUG is on.
- Phone test of the login and the driver page is still to do (Phase 6).

Dispatcher screens:
- The button list in `lib/job-actions.ts` is a copy of the dispatcher moves in `TRANSITIONS` (backend). If `TRANSITIONS` changes, change both. Later, let the API send the allowed actions with each job.
- Not checked: after Retry, does a Pending job still hold its old driver? (The attempt number does go up.)
- Failed-job buttons (Retry, Mark returned) were tested only on the laptop. A failed job cannot be made online until the driver screen exists.
- The driver filter and the Assign driver list show only the first 25 drivers (one page). Replace with a search box or load all pages when a company has more.
- Pagination is untested until a company has more than 25 jobs. Test with generated jobs before the pilot.
- The sidebar is hidden below tablet width (md) and there is no drawer or phone navigation for dispatchers yet. Dispatcher screens are desktop first. The sidebar lists only Jobs; Drivers, Vehicles, Reports and Settings (admin only) are added when their pages exist.
- Status badge contrast: `picked_up` (4.4) and `failed` (4.3) fall just below 4.5:1 on the lighter grey `#27272A`. Keep badges on card and table surfaces; check them on the amber-tinted selected table row.

Code and documents:
- `lib/driver-actions.ts` is a copy of the driver moves in `TRANSITIONS` and of `FailedDelivery.Reason` (the 7 failure reasons) in the backend. If either changes, change both. Later, let the API send them.
- `app/error.tsx` says "We cannot reach the server" for ANY crash, even a coding mistake (it hid the missing provider on `/driver`). Make it tell the truth: a network message only for network errors, and a general "Something went wrong" otherwise.
- ARCHITECTURE.md is out of date: `DeliveryJob` leaves out `customer`, `pickup_lat/lng`, `dropoff_lat/lng`, `fee_amount`, `fee_breakdown` and `vehicle` on purpose (Phases 7, 4 and 9); `change_status()` has a `driver` input; section 9 should mention the pipe `/api/backend/...` (the browser never talks to Django), the drivers list, the summary and the filters. Update before Phase 4.
- `CurrentUser` in `lib/server/session.ts` and `lib/types/jobs.ts` are hand-written. Replace them with types generated from the API schema (`drf-spectacular`) before the screens multiply.
- Role checks read `user.company` on every request (one extra database query). Fine for now.
- Emails are saved in lowercase for NEW users (since 2026-10-27, done by OpenCode, reviewed by Julia). Old users keep their capitals, and login ignores capitals. Later: add a case-insensitive unique rule after checking for duplicates.
- `@hookform/resolvers` is pinned to version 5. Version 6.0.0 fails to install (`ERESOLVE`). Do not upgrade without testing.
- VS Code once showed "Cannot find name 'process'" in the Problems panel while `tsc` passed. Likely a stale TS server (fix: `Ctrl + Shift + P`, then "TypeScript: Restart TS Server"). Check `npm ls @types/node` if it comes back. Do not install a package just because of that message.
- Prompt shows `(.venv)` but the guide made `backend\venv`. Check which one is active. Add `.venv/` to the root `.gitignore`.
- OpenCode (free model) made several real mistakes in Step 6 that `tsc` and lint did not catch, and its summary said everything passed. Always review its diff and test the feature by hand. Never trust "tsc passes" as proof.
- No real email service yet: reset emails are printed in the backend terminal (Django `MAILERS` with the console backend). On the online staging site they would only appear in Render's logs. Choose an email service and set `MAILERS` before real users. Note: Django 6.1 replaced `EMAIL_BACKEND` with `MAILERS`, so do not use `EMAIL_*` settings.
- After a password reset, refresh tokens already issued still work until they expire (7 days). This goes with the "refresh tokens are not blacklisted" problem above.
- The "forgot password" answer is the same for every email, but it may be a little slower when the email exists, because the email is sent. Not a risk for now, so look at it before real users.
- The public doors (invitation look-up/accept, password reset) are limited per address, but Django sees one shared address from the Next.js server. All visitors share the 20 a minute limit. Pass the real visitor address (X-Forwarded-For with NUM_PROXIES) before real traffic. Same fix as the login limit.
- Team page can only invite. There is no list of team members or pending invitations yet, no way to switch a user off, and no way to resend or cancel an invitation (inviting the same email again replaces the old link). Invitation links are shared by hand (WhatsApp or email); no email is sent automatically yet.
- Contact form messages are only visible in Django admin. There is no email notification until an email service is chosen.
- The contact door uses the same shared-IP limit as the other public doors (all visitors can look like one IP behind the proxy).
- Homepage images are about 2 MB each and are AI placeholders. Compress them and check the licence before launch.
- Homepage shows a public phone number, a WhatsApp card and an email. Confirm that 08105164653 is on WhatsApp, or remove the card.
- Tracking pages are reachable only by typing the address. There is no link on the homepage yet.
- Tracking codes are DP- plus 6 characters (about 887 million possibilities). Fine for now. The wrong-guess limit is shared by all visitors until the real client IP is used behind the proxy.
- Contact notice emails go through Resend's free test sender, which can only deliver to the Resend account's own email. Password-reset and invitation emails to other people need our own domain verified in Resend. Render free also blocks normal SMTP.
- Render free sleeps after 15 minutes with no traffic and takes about 1 minute to wake up. If more than one free Render web service is kept awake, the 750 free hours per month can run out and all free services are suspended.
- Free-plan hosting is for a demo or pilot only. Paid hosting and backups are needed before depending on it every day.
- Team list is not paged (fine for small companies). The invitations list does not refresh by itself after the invite form creates one: press Refresh.
- Privacy notice is a plain starting point, not legal advice. Before real customers: lawyer check, decide whether registration with the Nigeria Data Protection Commission is needed, and set the OPERATOR name in app/privacy/page.tsx.
- No in-app way to reset or change a password for people whose email cannot receive reset mail. For now the owner runs changepassword in the Neon terminal (see the checklist). Planned: admin "reset link" button on the Team page, and a change-password screen.
- Admins can make reset links for dispatchers and drivers. Admin passwords are still reset by the platform owner (changepassword in the Neon terminal). There is no "change my password" screen yet for signed-in people.
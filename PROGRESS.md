# PROGRESS.md: DispatchPro handoff file

Last updated: 2026-10-23. Owner: Julia.

Any AI tool (Claude, ChatGPT, OpenCode, Cursor, Claude Code) must read this file after AGENTS.md at the start of every session, and update it after every finished step.

## How to start a new AI session (copy this)

> I am Julia, a beginner building DispatchPro (a logistics platform for Nigerian delivery companies) as a real business. Read AGENTS.md first, then PROGRESS.md, then PRD.md, ARCHITECTURE.md and DESIGN_SYSTEM.md. Explain things in very simple English, work in small steps, and stop at each checkpoint. Do not repeat steps already marked done in PROGRESS.md. After each finished step, give me the updated lines to put in PROGRESS.md. Tell me what the current step is and what I must do next. I use Windows, PowerShell and VS Code.

## Current status

-- Current phase: **Phase 2: auth, roles and companies**
- Current step: **Phase 2, Step 5: superuser and Django admin** (in progress)
- Last checkpoint passed: Phase 2, Step 4 (first migrate done, `accounts_user` and `companies_company` tables exist)

## Phase 2 steps

- [x] Step 1: Created `backend/apps/` (with `__init__.py`) and the `companies` app at `backend/apps/companies/`. Set `name = "apps.companies"` in its `apps.py`. Added `"apps.companies"` to `INSTALLED_APPS`. No migration run.
- [x] Step 2: Write the `Company` model (name, slug, phone, address, is_active, created_at, updated_at)
- [x] Step 3: Create the `accounts` app and the custom `User` model (email login, full_name, phone, role, company)
- [x] Step 4: Ran `makemigrations` (companies 0001, accounts 0001) and the FIRST `migrate`. Migration files are committed to Git.
- [ ] Step 5: Create a superuser and check the Django admin
- [ ] Step 6: Login with tokens (`/api/v1/auth/login/`, `/auth/refresh/`) and `GET /auth/me/`
- [ ] Step 7: Role permission classes and the shared tenant-scoped base viewset
- [ ] Step 8: Tests, including "company A cannot see company B's data"
- [ ] Step 9: Commit, push, update this file

## Phase checklist

- [x] Planning, PRD, design system, architecture
- [x] 1A Backend skeleton
- [x] 1B Frontend skeleton
- [x] Figma wireframes (dispatcher board, driver job view, job detail)
- [ ] 2 Auth, roles, companies (in progress, at Step 2)
- [ ] 3 Jobs and status workflow
- [ ] First deployment (staging)
- [ ] 4 Drivers and vehicles
- [ ] 5 Dispatcher dashboard
- [ ] 6 Driver mobile view
- [ ] 7 Fees and failed deliveries
- [ ] 8 Reports
- [ ] 9 Maps and customer tracking
- [ ] 10 Notifications, hardening, real-time

## Decisions made

- Multi-tenant from day one (Company model).
- Stack: Next.js + TypeScript, Django + DRF, PostgreSQL (see ARCHITECTURE.md).
- Do NOT run `python manage.py migrate` until the custom `accounts.User` is written and `AUTH_USER_MODEL` is set (Phase 2, Step 4).
- Repository is private on GitHub (chiamaka-pixel/dispatchpro). Push at the end of every session.
- Windows laptop, PowerShell, VS Code. Database name: `dispatchpro`.
- Design system v2: dark theme, charcoal and amber, no blue. Tokens live in `frontend/app/globals.css`.
- Figma file "DispatchPro" (wireframes: dispatcher board, job detail, driver job view): https://www.figma.com/design/quU3Ibqts8PtB28N3enMst/DispatchPro?node-id=0-1&t=7FUgCrb7m8aGh3Nm-1 . Exported pictures should be in docs/design/ (not yet pushed).

## Open questions

- Can a seller use more than one logistics company? For v1, a customer or seller belongs to one company. Decide with the pilot company.
- Pilot company's real fee rules (zones, extra charges, cash on delivery).
- Julia's real weekly hours, to rescale the time estimate.

## To do when there is time

- Export the three Figma frames as PNG into `docs/design/` and push them.
- Check which virtual environment is active: the prompt showed `(.venv)`, but the one made in the guide is `backend\venv`. Add `.venv/` to the root `.gitignore`.

## Session log (newest first)

- 2026-10-23: Phase 2, Step 4 done: first migrate ran on an empty database with the custom User in place.
- 2026-10-23: Phase 2, Step 3 done: accounts app and custom User written and pushed.
- 2026-10-23: Phase 2, Step 2 done: Company model and admin written and pushed.
- 2026-10-23: Phase 2, Step 1 done: `companies` app created and registered. Next: the Company model.
- 2026-10-23: Pushed Figma link and cleaned PROGRESS.md to GitHub.
- 2026-10-23: Figma wireframes done: dispatcher board, driver job view, job detail (Figma file DispatchPro). Design system updated to v2 (dark, charcoal and amber, no blue).
- 2026-10-22: Finished Phase 1B. Frontend runs at localhost:3000.
- 2026-10-22: Finished Phase 1A. settings.py edited, runserver showed the Django welcome page, code pushed to the private GitHub repo. Fixed a missing backend/.env on the way.
- 2026-10-22: Planning finished.


## Known problems

- Prompt shows `(.venv)` but the guide made `backend\venv`. Check which one is active. Add `.venv/` to the root `.gitignore`.
- Figma PNG exports are not yet in `docs/design/`.
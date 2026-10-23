# PROGRESS.md: DispatchPro handoff file

Last updated: 2026-10-23. Owner: Julia.

Any AI tool (Claude, ChatGPT, OpenCode, Cursor, Claude Code) must read this file after AGENTS.md at the start of every session, and update it at the end of every session.

## How to start a new AI session (copy this)

> I am Julia, a beginner building DispatchPro (a logistics platform for Nigerian delivery companies) as a real business. Read AGENTS.md first, then PROGRESS.md, then PRD.md, ARCHITECTURE.md and DESIGN_SYSTEM.md. Explain things in very simple English, work in small steps, and stop at each checkpoint. Do not repeat steps already marked done in PROGRESS.md. Tell me what the current step is and what I must do next. I use Windows, PowerShell and VS Code.

## Current status

- Current phase: **Phase 2: auth, roles and companies**
- Current step: **Create the custom User model** (not started)
- Last checkpoint passed: Figma wireframes approved

## Phase checklist

- [x] Planning, PRD, design system, architecture
- [x] 1A Backend skeleton
- [x] 1B Frontend skeleton
- [x] Figma wireframes (dispatcher board, driver job view, job detail)
- [ ] 2 Auth, roles, companies (first `migrate` happens here, after the custom User model)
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
- Do NOT run `python manage.py migrate` until the custom `accounts.User` exists (Phase 2).
- Repository is private on GitHub (chiamaka-pixel/dispatchpro). Push at the end of every session.
- Windows laptop, PowerShell, VS Code. Database name: `dispatchpro`.
- Design system v2: dark theme, charcoal and amber, no blue. Tokens live in `frontend/app/globals.css`.
- Figma file "DispatchPro" (wireframes: dispatcher board, job detail, driver job view): https://www.figma.com/design/quU3Ibqts8PtB28N3enMst/DispatchPro?node-id=0-1&t=7FUgCrb7m8aGh3Nm-1 . Exported pictures are in docs/design/.
## Open questions

- Can a seller use more than one logistics company? For v1, a customer or seller belongs to one company. Decide with the pilot company.
- Pilot company's real fee rules (zones, extra charges, cash on delivery).

## Session log (newest first)

- 2026-10-23: Figma wireframes done: dispatcher board, driver job view, job detail (Figma file DispatchPro). Design system updated to v2 (dark, charcoal and amber, no blue).
- 2026-10-22: Finished Phase 1B. Frontend runs at localhost:3000.
- 2026-10-22: Finished Phase 1A. settings.py edited, runserver showed the Django welcome page, code pushed to the private GitHub repo. Fixed a missing backend/.env on the way. Julia also installed Claude Code in VS Code.
- 2026-10-22: Planning finished.

## Known problems

None.
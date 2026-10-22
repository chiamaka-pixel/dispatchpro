# AGENTS.md

Instructions for AI coding agents (Claude Code, OpenCode, Cursor, or any other) working on DispatchPro. Read this file first in every session, then read the documents it points to.

## 1. Project in one paragraph

DispatchPro is a multi-tenant logistics management platform for Nigerian delivery companies. Dispatchers create and assign delivery jobs, drivers update status from their phones, customers track orders, and admins see reports. It is for a real business, so correctness, security and reliability matter more than speed or cleverness.

## 2. Source of truth

| Question | File |
| --- | --- |
| What does it do, for whom, and why? | `PRD.md` |
| How should it look? | `DESIGN_SYSTEM.md` |
| How is it built, what are the models and endpoints? | `ARCHITECTURE.md` |
| Which phase are we in? | The build plan doc and the phase notes in this file's section 10 |

If the documents disagree with the code, stop and ask. Do not silently pick one. If you change behavior, update the matching document in the same change.

## 3. Stack

- Frontend: Next.js (App Router), TypeScript (strict), Tailwind CSS, shadcn/ui, TanStack Query, React Hook Form, Zod
- Backend: Python, Django, Django REST Framework, SimpleJWT, django-filter, drf-spectacular
- Database: PostgreSQL
- Tests: pytest-django, Vitest

Do not add a new dependency without saying why and getting approval.

## 4. Commands

Backend (from `backend/`, virtual environment active on Windows with `venv\Scripts\activate`):

```
python manage.py runserver
python manage.py makemigrations
python manage.py migrate
pytest
python manage.py spectacular --file schema.yml
```

Frontend (from `frontend/`):

```
npm run dev
npm run lint
npm run build
npm test
```

Run the relevant tests and the linter before saying a task is done.

## 5. Non-negotiable rules

1. **Tenant isolation.** Every query on tenant data is scoped to `request.user.company`. Use the shared base viewset and queryset. Never write an unscoped query on a tenant model in a view. Every new endpoint gets a test proving company A cannot touch company B's data.
2. **Status changes only through `change_status`.** Never set `job.status` directly in a view, serializer, signal or script. Never edit or delete a `JobEvent`.
3. **Rules live on the server.** Permissions, transitions and fee math are enforced in the backend. The frontend may hide buttons, but must never be the only guard.
4. **Money uses `Decimal`.** Never `float`. Amounts are naira, returned as strings.
5. **No secrets in Git.** Read configuration from environment variables. Never commit `.env`, tokens, keys or real customer data. Never print secrets in logs or replies.
6. **Personal data.** Customer names, phones and addresses are personal data. Do not log them, do not put them in error messages, do not return them to roles that do not need them.
7. **Migrations.** Create a migration for every model change, one logical change per migration. Never edit a migration that has been applied elsewhere. Ask before any change that deletes or rewrites data.
8. **Custom User model first.** The custom `accounts.User` must exist before any other app's first migration.
9. **Never bypass checks.** No `--no-verify`, no disabling tests or lint rules to make something pass, no `force` pushes to `main`.
10. **Ask before destructive actions.** Dropping tables, resetting the database, deleting files, or rewriting Git history all need explicit approval.

## 6. Code conventions

### Backend
- Each app has `models.py`, `serializers.py`, `views.py`, `permissions.py`, `services.py` (business logic) and `tests/`.
- Views stay thin. Business logic lives in `services.py` or a pure module such as `calculator.py`.
- Use DRF permission classes for roles. Reuse them, do not copy role checks into views.
- Return the standard error shape from `ARCHITECTURE.md` section 7.
- Add type hints to new functions. Format with `black` and sort imports with `isort` if configured.
- Use `select_related` and `prefetch_related` on list endpoints to avoid N+1 queries.

### Frontend
- TypeScript strict mode. No `any`. No `@ts-ignore` without a comment explaining why.
- Use generated API types from the OpenAPI schema. Do not hand-write types for API payloads.
- Components never call `fetch` directly. Use the API client in `lib/api.ts` and the hooks in `hooks/`.
- Display statuses only with `StatusBadge`. Never recreate status colors.
- Use design tokens from `DESIGN_SYSTEM.md`. No hard-coded hex colors, pixel sizes or one-off shadows in components.
- Every list has loading, empty and error states. Every form has validation and error messages.
- Driver screens are designed for a 375px wide phone first.

### Both
- Name things after the domain: job, driver, dispatcher, dropoff, tracking code. Use the same words as the PRD.
- Prefer small, readable functions over clever ones. Comment the why, not the what.
- Keep files focused. If a file passes about 300 lines, consider splitting it.

## 7. Testing expectations

- New behavior ships with tests in the same change.
- Required backend tests: tenant isolation, role permissions, every allowed and forbidden status transition, fee calculations with example tables.
- A bug fix starts with a test that reproduces the bug.
- Do not delete or weaken a test to get green. If a test is wrong, explain why and fix it.

## 8. How to work with the owner

The owner, Julia, is a university student learning to build this system while running it as a real business. Work in a way that helps her understand the code.

- Work in small steps. Finish one thing, show how to verify it, then stop at a checkpoint before starting the next.
- Before a non-trivial change, say in plain language what you will change and why. After it, say what changed and how to test it.
- Explain new concepts briefly the first time they appear.
- Do not dump large amounts of code without explanation. No skipped steps: if a step needs a file or setting, say so.
- If a request is ambiguous or touches money, permissions or data deletion, ask before acting.
- When something fails, show the error, explain the likely cause, and fix the cause rather than hiding the symptom.
- Report honestly. If something is not finished, not tested or uncertain, say so.

## 9. Git workflow

- Repository is private. Never make it public.
- Work on `main` early on; move to short-lived feature branches (`feature/jobs-api`) once there is a deployed version.
- Commit small and often with clear messages in the imperative mood: `Add job status transition service`.
- Push at the end of every working session.
- Never commit: `.env`, `venv/`, `node_modules/`, `.next/`, database dumps, `__pycache__/`.

## 10. Phases and current status

Update this list as work is finished. The detailed tracker lives in the DispatchPro build plan doc.

- [x] Planning, PRD, design system, architecture
- [ ] 1A Backend skeleton (Django, PostgreSQL, settings, Git)
- [ ] 1B Frontend skeleton (Next.js, TypeScript, Tailwind, shadcn/ui)
- [ ] Figma wireframes (dispatcher board, driver job view, job detail)
- [ ] 2 Auth, roles, companies
- [ ] 3 Jobs and status workflow
- [ ] First deployment (staging)
- [ ] 4 Drivers and vehicles
- [ ] 5 Dispatcher dashboard
- [ ] 6 Driver mobile view
- [ ] 7 Fees and failed deliveries
- [ ] 8 Reports
- [ ] 9 Maps and customer tracking
- [ ] 10 Notifications, hardening, real-time

Only work on the current phase. Do not start a later phase, add features not in the PRD, or refactor unrelated code without asking.

## 11. Definition of done

A task is done when:

1. It meets the acceptance criteria in `PRD.md`.
2. Tests pass and new tests cover the change.
3. Lint and type checks pass.
4. No secrets or personal data were added to the repo or logs.
5. Documents are updated if behavior, models or endpoints changed.
6. You told the owner what changed, how to check it, and what is next.

## 12. Things to flag instead of deciding

Stop and ask the owner when you find: a rule missing from the PRD (for example how a fee zone works), a security concern, a change that would alter existing data, a new third-party service or paid dependency, or any conflict between the documents.

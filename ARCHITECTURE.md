# DispatchPro: Architecture

How DispatchPro is built. Status: draft v1 (2026-10-22), updated 2026-11-26: read section 0 first. Product behavior lives in `PRD.md`, visual rules in `DESIGN_SYSTEM.md`.

## 0. What changed since v1 (updated 2026-11-26)

Where this section and the older sections below disagree, this section is right.

### Where it runs
- Database: Neon PostgreSQL (Frankfurt). API: Render free web service, prefix `/api/v1`. Website: Vercel. A free uptime monitor pings `/api/v1/health/`.
- Free hosting is for the pilot only. Render sleeps after about 15 minutes idle (the first request takes about a minute).

### Sign-in and the browser (replaces the "bearer token in the browser" idea in sections 7 and 9)
- The browser talks only to Next.js. Tokens live in httpOnly cookies (`dp_access`, `dp_refresh`), so page code can never read them.
- One pipe, `/api/backend/[...path]`, forwards calls to Django with the token. It has an allow-list of first path words (`jobs`, `drivers`, `driver`, `team`, `reports`) plus exact paths (`auth/invitations`, `auth/change-password`). A POST needs a JSON body. An upstream 401 signs the person out.
- Login tickets: access 30 minutes, refresh 7 days. The simplejwt blacklist is on: the long ticket is cancelled on logout (`/auth/logout/`), on password change, reset or owner change, and when a person is deactivated. One watcher does this (`apps/accounts/signals.py`). Short tickets cannot be cancelled. Tickets issued before 2026-11-25 are not covered and run out within 7 days.
- Accounts are invite-only: no public sign-up and no Google sign-in. The owner creates a company and its first admin; the admin invites dispatchers and drivers. There are one-time password reset links (an admin can make one for a dispatcher or driver), a change-my-password screen, and a Team page (deactivate or reactivate, never delete).

### Built differently from the plan
- There is no `pricing` app and no fee calculator yet. The fee is an optional `delivery_fee` on the job (naira, 2 decimals, never negative, checked in the API and the database). It is hidden from drivers and from public tracking. `fee_amount` and `fee_breakdown` in section 5 are not built.
- Reports are one address: `GET /reports/summary/` (admin only, own company only, optional `date_from` and `date_to`, default last 7 days, at most one year). It returns counts per status, delivery rate, jobs per driver, failure reasons, delivered distance and delivered fees (and how many delivered jobs have no fee). The page is `/dispatch/reports`, with a CSV download built in the browser. `/reports/failures/` and `/reports/drivers/` were not built separately.
- Jobs can be edited with `POST /jobs/{id}/edit/` only while Pending or Assigned, by admins and dispatchers of the same company. Every real change writes one history line (a `JobEvent` whose from and to status are equal). Status, driver, tracking code and company can never be edited.
- Not built yet: vehicles, maps, live rider location, customer notifications, the customer role.

### Public doors (no login, each with a rate limit)
- Contact form `POST /contact/` (10 an hour per visitor, a hidden spam-trap field). It is saved, then an email notice is sent through Resend.
- Tracking `GET /public/track/<code>/` (only wrong guesses are counted, 60 an hour). It shows the tracking code, status, company name, support phone and timeline only.
- Invitation lookup and accept, and password reset request and confirm.
- The real visitor address: `config/client_ip.py` trusts only the last `X-Forwarded-For` entry. Next.js proves it is the caller with a shared secret (`X-BFF-Secret`) and passes the real visitor address. The secret lives only in the hosting settings, never in git.

### Email
- Render free blocks SMTP, so email goes through Resend over HTTPS. Until a domain is verified it only reaches the owner's own address. So reset and invitation links are copied from the Team page and sent by hand.

### Running it
- Neon migrations: set `DATABASE_URL` by hand in one terminal, check it points to Neon, run `migrate`, remove the variable. Migrate Neon before pushing code that needs new tables.
- New customer steps: `docs/NEW_CUSTOMER_CHECKLIST.md`.

### Known limits
- Rate-limit counters are in memory, so they reset when the server restarts.
- The Team list is not paged. Expired blacklist rows need cleaning from time to time (`flushexpiredtokens`).
- No own domain yet. Free hosting only.
## 1. Overview

```
Browser (Next.js + TypeScript)
        |  HTTPS, JSON, JWT
        v
Django REST API (Django + DRF)  --->  PostgreSQL
        |
        +--> Background jobs (later: Celery + Redis) --> SMS / email provider
        +--> Maps and geocoding (later: Leaflet + OpenStreetMap data)
```

- One repository, two apps: `backend/` and `frontend/`.
- The frontend never touches the database. It only calls the API.
- All business rules (permissions, status transitions, fee calculation) live in the backend. The frontend hides buttons for convenience, but the backend is what enforces rules.

## 2. Tech stack

| Layer | Choice | Why |
| --- | --- | --- |
| Frontend | Next.js (App Router), TypeScript | Routing, layouts, good developer experience |
| UI | Tailwind CSS, shadcn/ui, lucide-react | Fast, accessible, easy to theme with tokens |
| Data fetching | TanStack Query | Caching, refetching, optimistic updates |
| Forms | React Hook Form + Zod | Typed validation |
| Maps | react-leaflet | Free, no billing account |
| Charts | Recharts | Simple report charts |
| Backend | Python, Django, Django REST Framework | Mature, batteries included |
| Auth | djangorestframework-simplejwt | Stateless JWT login |
| Filtering | django-filter | Job board filters |
| API schema | drf-spectacular | OpenAPI schema, generates TypeScript types |
| Database | PostgreSQL | Relational data, transactions |
| Tests | pytest-django (backend), Vitest + Testing Library (frontend) | |
| Hosting | Vercel (frontend), Render or Railway (API), Neon or managed Postgres | Simple first deployment |

## 3. Repository layout

```
dispatchpro/
├── PRD.md
├── DESIGN_SYSTEM.md
├── ARCHITECTURE.md
├── AGENTS.md
├── backend/
│   ├── manage.py
│   ├── requirements.txt
│   ├── .env                  (never committed)
│   ├── config/               (settings, urls, wsgi)
│   └── apps/
│       ├── accounts/         (User, auth, roles)
│       ├── companies/        (Company, tenant helpers)
│       ├── fleet/            (DriverProfile, Vehicle)
│       ├── jobs/             (DeliveryJob, JobEvent, FailedDelivery, status service)
│       ├── pricing/          (FeeRule, fee calculator)
│       └── reports/          (report queries and endpoints)
└── frontend/
    ├── app/                  (routes: (auth), (dispatch), (driver), track/[code])
    ├── components/           (ui/ from shadcn, plus app components)
    ├── lib/                  (api client, auth helpers, formatters)
    ├── hooks/                (TanStack Query hooks per resource)
    └── types/                (generated API types)
```

## 4. Multi-tenancy

- Every tenant-owned table has a `company` foreign key.
- Every API view filters by `request.user.company`. This is enforced in a shared base viewset and base queryset, not repeated by hand in each view.
- A user belongs to exactly one company, except the platform superuser (used only through Django admin).
- Public tracking looks up a job by tracking code and returns only safe fields (status, timeline, company name, support phone).
- Automated tests must prove that company A cannot list, read, update or delete company B records.

## 5. Data model

Fields shown are the essentials. All tables also have `id`, `created_at` and `updated_at`.

### accounts.User (custom, created before the first migration)
`email` (unique, login), `full_name`, `phone`, `role` (`admin`, `dispatcher`, `driver`, `customer`), `company` (FK, null only for superuser), `is_active`.

### companies.Company
`name`, `slug`, `phone`, `address`, `is_active`.

### fleet.Vehicle
`company`, `plate_number` (unique per company), `type` (`bike`, `car`, `van`, `truck`), `capacity_kg`, `is_active`.

### fleet.DriverProfile
`user` (one to one, role must be `driver`), `company`, `license_number`, `availability` (`available`, `on_job`, `off_duty`), `current_vehicle` (FK, nullable).

### pricing.FeeRule
`company`, `name`, `base_fee`, `per_km`, `per_kg`, `minimum_fee` (all decimals, naira), `is_active`. One active rule per company at first.

### jobs.DeliveryJob
`company`, `tracking_code` (unique), `status`, `created_by`, `customer` (FK to User, nullable), `pickup_address`, `pickup_contact_name`, `pickup_phone`, `pickup_lat/lng` (nullable until maps), `dropoff_address`, `dropoff_contact_name`, `dropoff_phone`, `dropoff_lat/lng` (nullable), `package_description`, `weight_kg`, `distance_km`, `fee_amount`, `fee_breakdown` (JSON), `driver` (FK to DriverProfile, nullable), `vehicle` (FK, nullable), `attempt_number`, `scheduled_for` (nullable), `delivered_at` (nullable).

### jobs.JobEvent (append-only)
`job`, `from_status`, `to_status`, `actor` (FK to User), `note`, `lat/lng` (nullable), `created_at`. Rows are never updated or deleted.

### jobs.FailedDelivery
`job`, `event` (FK to JobEvent), `attempt_number`, `reason` (choices from PRD section 6.7), `notes`, `recorded_by`.

### Indexes
`DeliveryJob(company, status)`, `DeliveryJob(company, created_at)`, `DeliveryJob(driver, status)`, `DeliveryJob(tracking_code)`, `JobEvent(job, created_at)`.

## 6. Status workflow implementation

- The allowed transitions and who may perform them are defined once in `apps/jobs/workflow.py` as a table that mirrors PRD section 5.
- Status changes happen only through `jobs.services.change_status(job, to_status, actor, note=None, reason=None)`.
- That function, in a single database transaction: locks the job row (`select_for_update`), checks the transition and the actor's role, applies side effects (set driver availability, set `delivered_at`, create `FailedDelivery`), writes the `JobEvent`, and saves the job.
- Views never assign `job.status` directly. Serializers expose `status` as read-only.
- Illegal transitions raise a domain error that the API returns as `409 Conflict` with a clear message.

## 7. API design

- Base path `/api/v1/`. JSON only. Plural nouns. Pagination on every list (page size 25).
- Auth: `Authorization: Bearer <access token>`. Access token lifetime 30 minutes, refresh token 7 days, refresh through `/api/v1/auth/refresh/`.
- Error shape: `{ "code": "invalid_transition", "message": "Human readable text", "details": { ... } }`. Validation errors use field names as keys inside `details`.
- Money is returned as a string decimal (`"4500.00"`). Dates are ISO 8601 with offset.

| Method and path | Purpose | Roles |
| --- | --- | --- |
| `POST /auth/login/`, `/auth/refresh/` | Sign in, refresh token | Public |
| `GET /auth/me/` | Current user and company | Any |
| `GET, POST /users/` | Staff accounts | Admin |
| `GET, POST, PATCH /drivers/` | Driver profiles | Admin, dispatcher |
| `GET, POST, PATCH /vehicles/` | Vehicles | Admin, dispatcher |
| `GET, POST /jobs/` | List with filters, create | Admin, dispatcher |
| `GET /jobs/{id}/` | Job detail with events | Admin, dispatcher, assigned driver |
| `POST /jobs/{id}/assign/` | Assign driver and vehicle | Admin, dispatcher |
| `POST /jobs/{id}/transition/` | Change status (body: `to_status`, `note`, `reason`) | Per workflow table |
| `GET /driver/jobs/` | Jobs assigned to the current driver | Driver |
| `POST /pricing/quote/` | Calculate fee for distance and weight | Admin, dispatcher |
| `GET, PUT /pricing/rule/` | View or change the fee rule | Admin |
| `GET /reports/summary/`, `/reports/failures/`, `/reports/drivers/` | Report data with date range | Admin, dispatcher |
| `GET /public/track/{code}/` | Public tracking data | Public, rate limited |

The OpenAPI schema is served at `/api/schema/`. The frontend generates its TypeScript types from it, so field names never drift.

## 8. Fee calculation

`apps/pricing/calculator.py` exposes a pure function:

```
fee = max(minimum_fee, base_fee + distance_km * per_km + weight_kg * per_kg)
```

It returns the total and a breakdown dictionary. The result is stored on the job at creation. It is a pure function so it is easy to test with tables of inputs and expected outputs. Use `Decimal`, never `float`.

## 9. Frontend architecture

- Route groups by role: `(auth)` for login, `(dispatch)` for admin and dispatcher screens, `(driver)` for the mobile driver app, and `track/[code]` for the public page.
- A middleware and a layout guard redirect users to the area that matches their role.
- One typed API client in `lib/api.ts` handles the base URL, the bearer token, token refresh and error parsing.
- One TanStack Query hook file per resource (`useJobs`, `useJob`, `useAssignJob`, `useTransitionJob`). Components never call `fetch` directly.
- Server state lives in TanStack Query. Only UI state (open dialogs, filters in the URL) lives in components.
- Job board filters are kept in URL search params so views can be shared and survive refresh.
- Until real-time is added, the job board refetches every 15 seconds and when the window regains focus.

## 10. Security

- Passwords hashed by Django's default hashers. Minimum length 8.
- Secrets only in environment variables. `.env` is in `.gitignore`.
- CORS allows only the known frontend origins.
- Rate limiting on login and the public tracking endpoint (DRF throttling).
- Public tracking uses long random tracking codes and exposes no phone numbers or full addresses.
- Role checks implemented as DRF permission classes, one per role, reused across views.
- Customer addresses and phones are personal data: never log them and never return them to roles that do not need them.
- Production: `DEBUG=False`, HTTPS only, secure cookies, `ALLOWED_HOSTS` set.

## 11. Testing

- Backend: pytest-django. Required test groups: tenant isolation, every allowed and every forbidden status transition, fee calculator tables, permission matrix per role, report numbers.
- Frontend: component tests for `StatusBadge`, `StatusActionBar` and forms. A few end-to-end flows later with Playwright (create job, assign, driver completes it).
- Tests run on every push through GitHub Actions once the repo is on GitHub.

## 12. Environments and configuration

| Variable | Used by | Example |
| --- | --- | --- |
| `SECRET_KEY`, `DEBUG`, `ALLOWED_HOSTS` | Backend | |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` (or `DATABASE_URL` in production) | Backend | |
| `CORS_ALLOWED_ORIGINS` | Backend | `http://localhost:3000` |
| `NEXT_PUBLIC_API_URL` | Frontend | `http://127.0.0.1:8000/api/v1` |

- Local: Django on port 8000, Next.js on port 3000, local PostgreSQL.
- Production: Vercel (frontend), Render or Railway (API), managed PostgreSQL with automated backups. Free tiers are acceptable for testing only, not for a paying company.
- Deploy to a staging environment right after Phase 3 and keep it running for the pilot.

## 13. Later additions

- **Maps (Phase 9):** geocode addresses (Nominatim at first), compute distance for fee quotes, show jobs on a Leaflet map. Store coordinates on the job.
- **Notifications (Phase 10):** Celery + Redis workers send SMS or email on status changes. Status changes publish an event, so adding channels does not change the workflow code.
- **Real-time:** Django Channels (WebSockets) pushing job updates to the dispatcher board. Replaces polling without changing the API.
- **Monitoring:** Sentry for errors, uptime check on the API, daily database backup verification.

## 14. Decisions log

| Date | Decision | Reason |
| --- | --- | --- |
| 2026-10-22 | Multi-tenant from day one | Painful to retrofit later |
| 2026-10-22 | JWT auth with SimpleJWT | Works well with a separate Next.js frontend |
| 2026-10-22 | Append-only `JobEvent` log | Powers timeline, audit trail and reports |
| 2026-10-22 | Leaflet instead of Google Maps first | No billing account needed to start |
| 2026-10-22 | Polling before WebSockets | Simpler, good enough for the pilot |
| 2026-10-27 | Browser talks only to Next.js, tokens in httpOnly cookies | Page code can never read the tokens |
| 2026-11-19 | Invite-only accounts, no open sign-up | The owner controls who gets a company |
| 2026-11-20 | Email and password only, no Google sign-in | Fewer moving parts |
| 2026-11-21 | Email through Resend over HTTPS | Free Render blocks SMTP |
| 2026-11-21 | Real visitor address through a shared-secret handshake | Rate limits must not be fooled by fake headers |
| 2026-11 | Cancelled jobs are final; people are deactivated, never deleted | History must stay |
| 2026-11-25 | Cancel long login tickets with the simplejwt blacklist | Logout, password change and deactivation must really end old logins |
| 2026-11-25 | Delivery fee is a manual optional field, no calculator yet | Money in reports first; rules can come later |
| 2026-11-26 | Job edits only while Pending or Assigned, each change in the history | Fix typos without hiding who changed money |
| 2026-11-26 | CSV built in the browser | No new server address and no new data exposure |

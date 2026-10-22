# DispatchPro: Product Requirements Document

Status: draft v1 (2026-10-22). Owner: Julia.

## 1. What we are building and why

DispatchPro is a web platform that lets delivery companies manage orders, drivers, dispatchers and customers in one place. Many small Nigerian logistics companies and online sellers still dispatch through WhatsApp messages, phone calls and notebooks. That causes lost jobs, no proof of what happened, unclear fees and no way to measure performance.

DispatchPro replaces that with a single system where every delivery has an owner, a status and a history.

## 2. Users

| Role | Description | Primary device |
| --- | --- | --- |
| Company admin | Owner or manager of a logistics company. Manages staff, vehicles, fee rules, reports. | Desktop |
| Dispatcher | Creates jobs, assigns drivers, monitors all deliveries. | Desktop |
| Driver | Receives jobs, updates status, records failed deliveries. | Phone (often on slow data) |
| Customer / seller | Receives deliveries, or sends them (online seller). | Phone |

Each delivery company is a separate tenant. Its data is never visible to another company.

## 3. Goals

1. A dispatcher can create a job and assign a driver in under one minute.
2. A driver can move a job through its statuses with one tap per step on a phone.
3. Every job has a complete, timestamped history from creation to completion or failure.
4. Delivery fees are calculated automatically from the company's own rules.
5. Admins can see how the business is performing without a spreadsheet.

## 4. Non-goals for the first release

- Online payments and driver payouts
- Automatic route optimization
- Native mobile apps (the driver view is a mobile-friendly web app)
- Continuous live GPS tracking
- Multi-country support (Nigeria, NGN, +234 phone numbers only)

## 5. Delivery status workflow

Statuses: `pending`, `assigned`, `accepted`, `picked_up`, `in_transit`, `delivered`, `failed`, `returned`, `cancelled`.

| From | To | Who can do it |
| --- | --- | --- |
| pending | assigned | Dispatcher, admin |
| assigned | accepted | Assigned driver |
| assigned | pending | Assigned driver (reject), dispatcher (unassign) |
| accepted | picked_up | Assigned driver |
| picked_up | in_transit | Assigned driver |
| in_transit | delivered | Assigned driver |
| in_transit | failed | Assigned driver (reason required) |
| failed | pending | Dispatcher (reschedule, starts a new attempt) |
| failed | returned | Dispatcher |
| pending, assigned, accepted | cancelled | Dispatcher, admin |

Any other change is rejected by the server. Every change is recorded in the job's event log.

## 6. Features and acceptance criteria

### 6.1 Accounts, companies and roles
- A company has its own admin, dispatchers, drivers and data.
- Users sign in with email and password. Each user has exactly one role.
- Users only see screens and data allowed for their role and company.
- Acceptance: a dispatcher from company A cannot read or change any record of company B, tested automatically.

### 6.2 Delivery jobs
- Create a job with pickup and drop-off details (address, contact name, phone), package description and weight.
- The system generates a short unique tracking code.
- Dispatchers can filter the job board by status, driver and date, and search by tracking code or customer.
- Acceptance: a new job appears as `pending` with a first entry in its event log.

### 6.3 Assignment
- A dispatcher assigns an available driver, who is paired with an active vehicle.
- The driver sees the job in their list immediately and can accept or reject it.

### 6.4 Driver interface
- Mobile-first list of "my jobs" with large status buttons.
- One tap per status step; the server confirms the change.
- Failure flow asks for a reason from a fixed list and optional notes.

### 6.5 Drivers and vehicles
- Driver profile: name, phone, licence number, availability (available, on job, off duty).
- Vehicle record: plate number, type, capacity in kg, active flag.
- A driver can be linked to a vehicle at a time.

### 6.6 Delivery fee calculation
- Each company defines a fee rule: base fee, price per km, price per kg, minimum fee. Amounts are in naira.
- Fee = max(minimum fee, base fee + distance in km x per-km + weight in kg x per-kg).
- The fee and its breakdown are stored on the job when it is created, so later rule changes do not alter old jobs.
- Until maps are added (Phase 9), the dispatcher enters the distance by hand.

### 6.7 Failed deliveries
- Reasons: customer unavailable, wrong address, customer refused, phone unreachable, vehicle breakdown, package damaged, other (notes required).
- Each failure stores the reason, notes, attempt number, who recorded it and when.
- A failed job can be rescheduled (new attempt) or marked returned.

### 6.8 Reports
- Success rate, failed rate and failures by reason
- Average delivery time (accepted to delivered)
- Jobs per day and per driver
- Date range filter; admins and dispatchers only

### 6.9 Customer tracking (Phase 9)
- Public page by tracking code showing current status and timeline, with no login.
- Seller accounts with a self-service order form.

### 6.10 Notifications (Phase 10)
- SMS or email to customers on key status changes.

## 7. Success metrics

- A pilot company runs its real daily deliveries on DispatchPro for two consecutive weeks.
- Over 90 percent of jobs have a complete status history.
- Dispatchers report creating and assigning jobs faster than their current method.

## 8. Release plan

| Release | Contents |
| --- | --- |
| MVP (pilot) | Phases 1 to 7 and first deployment |
| v1 | Reports, maps, customer tracking page |
| v1.1 | Notifications, hardening, live updates |

## 9. Open questions

- What are the pilot company's real fee rules (zones, extra charges, cash on delivery)?
- Do drivers have reliable data, or do we need offline-friendly behavior early?
- Which SMS provider and price fits the budget?
- Will sellers pay per delivery, per month, or per user? (Affects billing later.)

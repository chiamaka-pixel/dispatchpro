# DispatchPro: Design System

How DispatchPro should look and feel. Status: draft v1 (2026-10-22).

## 1. Principles

1. **Clarity over decoration.** Dispatchers watch dozens of jobs at once. Every screen should answer "what needs my attention now?" in a glance.
2. **Status is the hero.** The status of a job is the most important piece of information, so it is always visible, always the same color, and never shown by color alone.
3. **Built for the phone in the driver's hand.** Driver screens use big touch targets, high contrast and very little text. Assume sunlight, one hand and slow data.
4. **Calm and trustworthy.** This software handles other people's goods and money. Use restrained color, generous spacing and no playful gimmicks.
5. **One system.** Every screen is assembled from the same tokens and components. No one-off colors, sizes or shadows.

## 2. Design tokens

All values live in one place (`frontend/tailwind.config.ts` and `frontend/app/globals.css` as CSS variables). Components never hard-code colors or spacing.

### 2.1 Color

Neutrals (slate scale)

| Token | Hex | Use |
| --- | --- | --- |
| `--bg` | `#F8FAFC` | Page background |
| `--surface` | `#FFFFFF` | Cards, tables, panels |
| `--border` | `#E2E8F0` | Dividers, input borders |
| `--text-muted` | `#64748B` | Secondary text |
| `--text` | `#0F172A` | Primary text |

Brand

| Token | Hex | Use |
| --- | --- | --- |
| `--primary` | `#1D4ED8` | Primary buttons, links, active nav |
| `--primary-hover` | `#1E40AF` | Hover and pressed |
| `--primary-soft` | `#DBEAFE` | Selected rows, subtle highlights |
| `--focus-ring` | `#2563EB` | Keyboard focus outline |

Feedback

| Token | Hex | Use |
| --- | --- | --- |
| `--success` | `#15803D` | Success messages |
| `--warning` | `#B45309` | Warnings |
| `--danger` | `#B91C1C` | Errors, destructive actions |

### 2.2 Job status colors

Each status has a text color, a soft background, an icon and a label. The label and icon are always shown with the color.

| Status | Label | Text | Background | Icon (lucide) |
| --- | --- | --- | --- | --- |
| `pending` | Pending | `#475569` | `#F1F5F9` | `Clock` |
| `assigned` | Assigned | `#1D4ED8` | `#DBEAFE` | `UserCheck` |
| `accepted` | Accepted | `#4338CA` | `#E0E7FF` | `ThumbsUp` |
| `picked_up` | Picked up | `#6D28D9` | `#EDE9FE` | `Package` |
| `in_transit` | In transit | `#B45309` | `#FEF3C7` | `Truck` |
| `delivered` | Delivered | `#15803D` | `#DCFCE7` | `CheckCircle2` |
| `failed` | Failed | `#B91C1C` | `#FEE2E2` | `XCircle` |
| `returned` | Returned | `#C2410C` | `#FFEDD5` | `Undo2` |
| `cancelled` | Cancelled | `#475569` | `#E2E8F0` | `Ban` |

All text and background pairs must meet WCAG AA contrast (4.5:1). Check any new pair before using it.

### 2.3 Typography

- Font: **Inter** via `next/font/google`, with the system font stack as fallback.
- Numbers in tables (fees, weights, counts) use tabular figures (`font-variant-numeric: tabular-nums`).

| Token | Size / line height | Weight | Use |
| --- | --- | --- | --- |
| `text-xs` | 12 / 16 | 500 | Badges, table meta |
| `text-sm` | 14 / 20 | 400 | Dense tables, secondary text |
| `text-base` | 16 / 24 | 400 | Body text, form inputs |
| `text-lg` | 18 / 28 | 600 | Card titles |
| `text-xl` | 20 / 28 | 600 | Section headings |
| `text-2xl` | 24 / 32 | 700 | Page titles |

Inputs on mobile are never smaller than 16px, so iOS does not zoom.

### 2.4 Spacing, radius, shadow

- Spacing scale: 4, 8, 12, 16, 24, 32, 48 px (Tailwind `1, 2, 3, 4, 6, 8, 12`).
- Radius: `6px` inputs and buttons, `12px` cards, `9999px` badges.
- Shadow: one subtle card shadow (`0 1px 2px rgb(15 23 42 / 0.06)`) and one overlay shadow for dialogs and popovers. Nothing else.

### 2.5 Money and dates

- Money: Nigerian naira with the symbol and thousands separators, for example `₦4,500`. No decimals unless the value has kobo.
- Dates: `22 Oct 2026, 5:44 PM` in the user's time zone (Africa/Lagos). Relative time ("5 min ago") only in activity feeds, with the exact time on hover.
- Phone numbers are stored as `+234XXXXXXXXXX` and shown as `0801 234 5678`.

## 3. Components

Built on **shadcn/ui** (Radix primitives + Tailwind). Customize through tokens, not by editing every instance.

| Component | Notes |
| --- | --- |
| `Button` | Variants: primary, secondary, ghost, destructive. Sizes: sm, md, lg. Loading state with spinner and disabled click. |
| `StatusBadge` | The only way a status is displayed. Takes a status value, renders icon, label and colors from section 2.2. |
| `JobCard` | Mobile summary: tracking code, status, pickup to drop-off, fee. Whole card is tappable. |
| `DataTable` | Sortable, filterable, paginated. Sticky header. Row click opens the job. |
| `StatusTimeline` | Vertical list of job events with time, actor and note. Failed events show the reason. |
| `StatusActionBar` | Driver screen. Shows only the next legal action as one large button (min height 56px). |
| `FormField` | Label, input, helper text, error message, wired to React Hook Form and Zod. |
| `EmptyState` | Icon, one sentence, one action. Every list has one. |
| `ConfirmDialog` | Required for cancel, unassign and mark failed. |
| `Toast` | Short confirmations and errors, auto-dismiss after 5 seconds, errors stay until closed. |
| `StatCard` | Number, label, optional change. Used on reports. |

## 4. Layout and navigation

### 4.1 Dispatcher and admin (desktop first)

- Left sidebar: Jobs, Drivers, Vehicles, Reports, Settings (admin only). Collapses to icons under 1280px and to a drawer on tablets.
- Top bar: company name, search by tracking code, user menu.
- Jobs page: filter bar (status, driver, date), then the table. A right-hand panel shows job details without leaving the board.
- Assign flow: a dialog listing available drivers with their current load.

### 4.2 Driver (mobile first)

- Single column, bottom navigation with two tabs: Active, History.
- Active tab lists jobs as `JobCard`s, with the current one pinned on top.
- Job detail shows pickup, drop-off, contact buttons (call, copy address) and the `StatusActionBar` fixed to the bottom of the screen.
- Failure flow: a full-screen sheet with a reason list and optional note.

### 4.3 Customer tracking (public)

- Single page, no navigation. Tracking code, big status, timeline, company name and a support phone number.

### 4.4 Breakpoints

Mobile under 640px, tablet 640 to 1023px, desktop 1024px and up. Design driver and customer screens at 375px wide first.

## 5. Interaction and feedback

- Every button that calls the API shows a loading state and prevents double submission.
- Status changes update the screen right away and roll back with an error toast if the server rejects them.
- Destructive or hard-to-undo actions ask for confirmation.
- Forms validate on blur and on submit, with messages that say how to fix the problem ("Enter a Nigerian phone number like 0801 234 5678").
- Lists load with skeleton rows, not spinners.

## 6. Accessibility

- Contrast: WCAG AA minimum for all text and interactive elements.
- Never rely on color alone. Status always has an icon and a label.
- All interactive elements work with the keyboard and show the focus ring.
- Touch targets are at least 44 x 44px, driver action buttons at least 56px tall.
- Form inputs have visible labels, not placeholders alone.
- Respect `prefers-reduced-motion`.

## 7. Icons and imagery

- Icons: `lucide-react`, 20px default, stroke width 1.75.
- No decorative illustrations on working screens. Empty states may use a simple icon.
- The only photography belongs on a future marketing page, not in the app.

## 8. Dark mode

Not in the first release. Tokens are defined as CSS variables so a dark theme can be added later by redefining them.

## 9. Figma

- Wireframe first: dispatcher job board, driver job view, job detail with timeline.
- Mirror these tokens in Figma as variables (colors, spacing, radius, text styles), using the same names as in code.
- Build Figma components that match section 3 one to one.
- When Figma and code disagree, update the tokens, then both.

# DispatchPro: Design System

How DispatchPro should look and feel. Status: draft v2 (2026-10-23). Dark theme, charcoal and amber, no blue.

## 1. Principles

1. **Clarity over decoration.** Dispatchers watch dozens of jobs at once. Every screen should answer "what needs my attention now?" in a glance.
2. **Status is the hero.** The status of a job is the most important piece of information, so it is always visible, always the same color, and never shown by color alone.
3. **Built for the phone in the driver's hand.** Driver screens use big touch targets, high contrast and very little text. Assume sunlight, one hand and slow data. Dark screens can be hard to read in strong sun, so driver screens use the highest contrast text and the biggest buttons, and we test them outdoors with real drivers before the pilot.
4. **Calm, premium and trustworthy.** This software handles other people's goods and money. The look is dark, minimal and confident: restrained color, generous spacing, rounded cards. Amber is used sparingly, for the main action on a screen and nothing else.
5. **Effects stay quiet.** No neon glows, heavy blur, loud gradients or decorative animation. Readability always wins over effects.
6. **One system.** Every screen is assembled from the same tokens and components. No one-off colors, sizes or shadows.

## 2. Design tokens

All values live in one place: `frontend/app/globals.css`, as CSS variables in `:root`, exposed to Tailwind in the `@theme inline` block. Components never hard-code colors or spacing. (This project uses a Tailwind version that is configured in CSS, so there is no `tailwind.config.ts`.)

### 2.1 Color

Dark is the only theme in the first release. There is no blue anywhere in the interface.

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#0E0E10` | Page background |
| `--surface` | `#18181B` | Cards, tables, panels |
| `--border` | `rgb(244 244 245 / 0.12)` | Dividers, input borders, card outlines |
| `--text` | `#F4F4F5` | Primary text |
| `--text-muted` | `#A1A1AA` | Secondary text |
| `--primary` | `#F59E0B` | Primary buttons, active navigation, key actions |
| `--primary-hover` | `#D97706` | Hover and pressed |
| `--on-primary` | `#0E0E10` | Text and icons on amber (never white) |
| `--accent-soft` | `rgb(245 158 11 / 0.15)` | Selected rows, subtle highlights |
| `--focus-ring` | `#FBBF24` | Keyboard focus outline |
| `--success` | `#22C55E` | Success messages |
| `--warning` | `#FACC15` | Warnings |
| `--danger` | `#EF4444` | Errors, destructive actions |

Rules:
- Text on an amber background is always `--on-primary`.
- Amber is the brand and action color. Do not use it for decoration or large areas.
- Check the contrast of any new color pair before using it (see section 6).

### 2.2 Job status colors

Each status has a text color, a soft background, an icon and a label. The label and icon are always shown with the color. The background is the text color at 15% opacity over the surface, written `rgb(R G B / 0.15)`.

| Status | Label | Text | Background | Icon (lucide) |
| --- | --- | --- | --- | --- |
| `pending` | Pending | `#D4D4D8` | `#27272A` | `Clock` |
| `assigned` | Assigned | `#C4B5FD` | `rgb(196 181 253 / 0.15)` | `UserCheck` |
| `accepted` | Accepted | `#E879F9` | `rgb(232 121 249 / 0.15)` | `ThumbsUp` |
| `picked_up` | Picked up | `#F472B6` | `rgb(244 114 182 / 0.15)` | `Package` |
| `in_transit` | In transit | `#2DD4BF` | `rgb(45 212 191 / 0.15)` | `Truck` |
| `delivered` | Delivered | `#22C55E` | `rgb(34 197 94 / 0.15)` | `CheckCircle2` |
| `failed` | Failed | `#F87171` | `rgb(248 113 113 / 0.15)` | `XCircle` |
| `returned` | Returned | `#FB923C` | `rgb(251 146 60 / 0.15)` | `Undo2` |
| `cancelled` | Cancelled | `#A1A1AA` | `#27272A` | `Ban` |

These status colors are a proposal for the dark theme. Before the `StatusBadge` is built, check every pair with a contrast checker (target 4.5:1 or better) and adjust any that fail. Statuses must stay clearly different from each other and from the amber brand color.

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

### 2.4 Spacing, radius, elevation

- Spacing scale: 4, 8, 12, 16, 24, 32, 48 px (Tailwind `1, 2, 3, 4, 6, 8, 12`).
- Radius: `6px` inputs and buttons, `12px` cards, `9999px` badges.
- Elevation: on a dark theme, shadows are barely visible, so cards are separated by the `--surface` color and a 1px `--border`. The only shadow is one overlay shadow for dialogs and popovers: `0 8px 24px rgb(0 0 0 / 0.5)`.
- Glass effects (a slightly transparent panel with a soft blur) are allowed only on overlays, such as the sidebar drawer or a floating panel over the map, and used rarely.

### 2.5 Money and dates

- Money: Nigerian naira with the symbol and thousands separators, for example `₦4,500`. No decimals unless the value has kobo.
- Dates: `22 Oct 2026, 5:44 PM` in the user's time zone (Africa/Lagos). Relative time ("5 min ago") only in activity feeds, with the exact time on hover.
- Phone numbers are stored as `+234XXXXXXXXXX` and shown as `0801 234 5678`.

## 3. Components

Built on **shadcn/ui** (Radix primitives + Tailwind). Customize through tokens, not by editing every instance.

| Component | Notes |
| --- | --- |
| `Button` | Variants: primary (amber, dark text), secondary, ghost, destructive. Sizes: sm, md, lg. Loading state with spinner and disabled click. |
| `StatusBadge` | The only way a status is displayed. Takes a status value, renders icon, label and colors from section 2.2. |
| `JobCard` | Mobile summary: tracking code, status, pickup to drop-off, fee. Whole card is tappable. |
| `DataTable` | Sortable, filterable, paginated. Sticky header. Row click opens the job. |
| `StatusTimeline` | Vertical list of job events with time, actor and note. Failed events show the reason. |
| `StatusActionBar` | Driver screen. Shows only the next legal action as one large button (min height 56px). |
| `FormField` | Label, input, helper text, error message, wired to React Hook Form and Zod. |
| `EmptyState` | Icon, one sentence, one action. Every list has one. |
| `ConfirmDialog` | Required for cancel, unassign and mark failed. |
| `Toast` | Short confirmations and errors, auto-dismiss after 5 seconds, errors stay until closed. |
| `StatCard` | Number, label, optional change. Used on the dispatcher overview and on reports. Laid out as bento-style cards of different sizes. |

Every visible button or control must do something real. No decorative buttons.

## 4. Layout and navigation

### 4.1 Dispatcher and admin (desktop first)

- Left sidebar: Jobs, Drivers, Vehicles, Reports, Settings (admin only). Collapses to icons under 1280px and to a drawer on tablets.
- Top bar: company name, search by tracking code, user menu.
- Overview: a row of `StatCard`s (for example total jobs, in transit, delivered, pending, failed) in a bento layout. Keep enough space for the table and the map area below them.
- Map area: a large central panel for job routes and driver positions. Until the maps phase, the wireframe shows a clearly labelled placeholder, and the app must not pretend that live tracking works.
- Jobs page: filter bar (status, driver, date), then the table. A right-hand panel shows job details without leaving the board.
- Assign flow: a dialog listing available drivers with their current load.
- Any screen that shows demonstration data says so clearly on the screen.

### 4.2 Driver (mobile first)

- Single column, bottom navigation with two tabs: Active, History.
- Active tab lists jobs as `JobCard`s, with the current one pinned on top.
- Job detail shows pickup, drop-off, contact buttons (call, copy address) and the `StatusActionBar` fixed to the bottom of the screen.
- Failure flow: a full-screen sheet with a reason list and optional note.

### 4.3 Customer tracking (public)

- Single page, no navigation. Tracking code, big status, timeline, company name and a support phone number.

### 4.4 Public website (planned for after the pilot)

A marketing homepage with a navigation bar, a hero with "Track Shipment" and a tracking-number input, a short "how it works", business solutions, and a footer. It uses the same tokens and components. It is not built until a pilot company is using the core system.

### 4.5 Breakpoints

Mobile under 640px, tablet 640 to 1023px, desktop 1024px and up. Design driver and customer screens at 375px wide first. No screen may scroll sideways on a small phone.

## 5. Interaction and feedback

- Every button that calls the API shows a loading state and prevents double submission.
- Status changes update the screen right away and roll back with an error toast if the server rejects them.
- Destructive or hard-to-undo actions ask for confirmation.
- Forms validate on blur and on submit, with messages that say how to fix the problem ("Enter a Nigerian phone number like 0801 234 5678").
- Lists load with skeleton rows, not spinners.
- Motion is small and short, and it respects `prefers-reduced-motion`.

## 6. Accessibility

- Contrast: WCAG AA minimum for all text and interactive elements (4.5:1 for normal text, 3:1 for large text and icons). Test every new color pair on the dark background.
- Never rely on color alone. Status always has an icon and a label.
- All interactive elements work with the keyboard and show the focus ring.
- Touch targets are at least 44 x 44px, driver action buttons at least 56px tall.
- Form inputs have visible labels, not placeholders alone.
- Respect `prefers-reduced-motion`.

## 7. Icons and imagery

- Icons: `lucide-react`, 20px default, stroke width 1.75.
- No decorative illustrations on working screens. Empty states may use a simple icon.
- The only photography belongs on the future public website, not in the app.

## 8. Theme

Dark is the only theme in the first release. Light mode is not planned. Tokens are CSS variables, so a second theme could be added later by redefining them.

## 9. Figma

- Wireframe first: dispatcher job board (with a map placeholder), driver job view, job detail with timeline.
- Mirror these tokens in Figma as variables (colors, spacing, radius, text styles), using the same names as in code.
- Build Figma components that match section 3 one to one.
- When Figma and code disagree, update the tokens, then both.

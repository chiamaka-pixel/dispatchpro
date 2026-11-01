const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Africa/Lagos",
});

// "23 Oct 2026, 9:40 AM" in Lagos time (DESIGN_SYSTEM.md section 2.5).
export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso)).replace(/\b(am|pm)\b/i, (m) => m.toUpperCase());
}
import { isJobStatus } from "./status";

// The backend sends 25 jobs per page (PAGE_SIZE in settings.py).
export const PAGE_SIZE = 25;

export type DateRange = "all" | "today" | "week";

export type JobFilters = {
  status: string; // "" means all
  driver: string; // "" means all
  date: DateRange;
  search: string;
  page: number;
};

// Reads the filters from the address bar. Anything odd falls back to "all".
export function readFilters(params: URLSearchParams): JobFilters {
  const status = params.get("status") ?? "";
  const driver = params.get("driver") ?? "";
  const date = params.get("date");
  const page = Number.parseInt(params.get("page") ?? "1", 10);
  return {
    status: isJobStatus(status) ? status : "",
    driver: /^\d+$/.test(driver) ? driver : "",
    date: date === "today" || date === "week" ? date : "all",
    search: (params.get("search") ?? "").trim().slice(0, 40),
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

// What goes in the address bar: only what differs from the defaults.
export function toUrlQuery(filters: JobFilters): string {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.driver) params.set("driver", filters.driver);
  if (filters.date !== "all") params.set("date", filters.date);
  if (filters.search) params.set("search", filters.search);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.toString();
}

const lagosDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" });

// "2026-11-01" for the day that is `daysAgo` days back, as seen in Lagos.
function lagosDate(daysAgo: number): string {
  return lagosDay.format(new Date(Date.now() - daysAgo * 86_400_000));
}

// What we ask the backend (see JobFilter in backend/apps/jobs/filters.py).
export function toApiQuery(filters: JobFilters): string {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.driver) params.set("driver", filters.driver);
  if (filters.search) params.set("search", filters.search);
  if (filters.date === "today") params.set("created_from", lagosDate(0));
  if (filters.date === "week") params.set("created_from", lagosDate(6));
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.toString();
}

export function hasActiveFilters(filters: JobFilters): boolean {
  return Boolean(
    filters.status || filters.driver || filters.search || filters.date !== "all",
  );
}
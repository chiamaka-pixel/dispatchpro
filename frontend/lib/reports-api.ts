import { apiFetch } from "./api";

export type ReportStatusRow = { status: string; label: string; count: number };

export type ReportDriverRow = {
  driver_id: number;
  driver_name: string;
  total: number;
  delivered: number;
  failed: number;
};

export type ReportReasonRow = { reason: string; label: string; count: number };

export type ReportSummary = {
  date_from: string;
  date_to: string;
  total_jobs: number;
  by_status: ReportStatusRow[];
  // Percent. null means no job has finished yet.
  delivery_rate: number | null;
  by_driver: ReportDriverRow[];
  failure_reasons: ReportReasonRow[];
  delivered_distance_km: number;
  // Money of delivered jobs, like "3000.50", and how many of them have no fee.
  delivered_fees: string;
  delivered_without_fee: number;
};

export type ReportRange = { from: string; to: string };

// With no range, Django shows the last 7 days.
export function getReportSummary(
  range: ReportRange | null,
): Promise<ReportSummary> {
  const query = range
    ? `?date_from=${encodeURIComponent(range.from)}&date_to=${encodeURIComponent(range.to)}`
    : "";
  return apiFetch<ReportSummary>(`/api/backend/reports/summary/${query}`, {
    baseUrl: "",
  });
}
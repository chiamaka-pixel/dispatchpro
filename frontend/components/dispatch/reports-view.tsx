"use client";

import { useEffect, useState, type FormEvent } from "react";

import { ApiError } from "../../lib/api";
import { formatNaira } from "../../lib/money";
import { downloadCsv, reportToCsv } from "../../lib/report-csv";
import {
  getReportSummary,
  type ReportRange,
  type ReportSummary,
} from "../../lib/reports-api";

type State =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "done"; report: ReportSummary };

function friendlyError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "invalid_dates") return error.message;
    if (error.status === 403) return "Only company admins can see reports.";
    if (error.status === 401) return "Please sign in again.";
    if (error.code === "network_error") {
      return "Cannot reach the server. Check your internet and try again.";
    }
  }
  return "Something went wrong. Please try again.";
}

function countOf(report: ReportSummary, status: string): number {
  return report.by_status.find((row) => row.status === status)?.count ?? 0;
}

function Card({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="text-sm text-text-muted">{label}</p>
      <p className="mt-1 text-2xl font-bold text-text">{value}</p>
    </div>
  );
}

const DATE_INPUT =
  "min-h-11 rounded-md border border-border bg-bg px-3 text-base text-text";

function feeNote(count: number): string {
  const what = count === 1 ? "job has" : "jobs have";
  return `${count} delivered ${what} no fee entered, so the money total may be lower than the real amount.`;
}

export function ReportsView() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [range, setRange] = useState<ReportRange | null>(null);
  const [version, setVersion] = useState(0);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [formProblem, setFormProblem] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getReportSummary(range).then(
      (report) => {
        if (!cancelled) setState({ kind: "done", report });
      },
      (error: unknown) => {
        if (!cancelled) setState({ kind: "error", message: friendlyError(error) });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [range, version]);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if ((from && !to) || (!from && to)) {
      setFormProblem("Choose both dates, or leave both empty for the last 7 days.");
      return;
    }
    setFormProblem(null);
    setState({ kind: "loading" });
    setRange(from && to ? { from, to } : null);
    setVersion((value) => value + 1);
  }

  return (
    <section className="max-w-3xl space-y-6">
      <form
        onSubmit={onSubmit}
        noValidate
        className="flex flex-col gap-3 sm:flex-row sm:items-end"
      >
        <label className="flex flex-col gap-1 text-sm text-text">
          From
          <input
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            className={DATE_INPUT}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-text">
          To
          <input
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            className={DATE_INPUT}
          />
        </label>
        <button
          type="submit"
          className="min-h-11 rounded-md bg-primary px-4 text-base font-semibold text-on-primary hover:bg-primary-hover"
        >
          Show report
        </button>
      </form>
      <p className="-mt-3 text-sm text-text-muted">
        Leave both dates empty to see the last 7 days. Jobs are counted by the day
        they were created.
      </p>
      {formProblem && (
        <p role="alert" className="text-sm text-danger">
          {formProblem}
        </p>
      )}

      {state.kind === "loading" && (
        <p className="text-sm text-text-muted">Loading the report...</p>
      )}

      {state.kind === "error" && (
        <p role="alert" className="text-sm text-danger">
          {state.message}
        </p>
      )}

      {state.kind === "done" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-text">
              {state.report.date_from} to {state.report.date_to}
            </h2>
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  `report-${state.report.date_from}-to-${state.report.date_to}.csv`,
                  reportToCsv(state.report),
                )
              }
              className="min-h-11 rounded-md border border-border px-4 text-sm text-text hover:bg-surface"
            >
              Download spreadsheet (CSV)
            </button>
          </div>

          {state.report.total_jobs === 0 && (
            <p className="text-sm text-text-muted">
              No jobs were created in this period.
            </p>
          )}

          {state.report.delivered_without_fee > 0 && (
            <p className="text-sm text-text-muted">
              {feeNote(state.report.delivered_without_fee)}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Card label="Total jobs" value={String(state.report.total_jobs)} />
            <Card
              label="Delivered"
              value={String(countOf(state.report, "delivered"))}
            />
            <Card label="Failed" value={String(countOf(state.report, "failed"))} />
            <Card
              label="Delivery rate"
              value={
                state.report.delivery_rate === null
                  ? "No finished jobs yet"
                  : `${state.report.delivery_rate}%`
              }
            />
            <Card
              label="Delivered distance"
              value={`${state.report.delivered_distance_km} km`}
            />
            <Card
              label="Fees from delivered jobs"
              value={formatNaira(state.report.delivered_fees)}
            />
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-semibold text-text">Jobs by status</h3>
            <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
              {state.report.by_status.map((row) => (
                <li
                  key={row.status}
                  className="flex items-center justify-between px-4 py-2 text-sm text-text"
                >
                  <span>{row.label}</span>
                  <span className="font-semibold">{row.count}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-semibold text-text">Jobs per driver</h3>
            {state.report.by_driver.length === 0 ? (
              <p className="text-sm text-text-muted">
                No jobs were given to a driver in this period.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-border bg-surface">
                <table className="w-full text-left text-sm text-text">
                  <thead>
                    <tr className="border-b border-border text-text-muted">
                      <th className="px-4 py-2 font-medium">Driver</th>
                      <th className="px-4 py-2 font-medium">Jobs</th>
                      <th className="px-4 py-2 font-medium">Delivered</th>
                      <th className="px-4 py-2 font-medium">Failed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.report.by_driver.map((row) => (
                      <tr
                        key={row.driver_id}
                        className="border-b border-border last:border-b-0"
                      >
                        <td className="px-4 py-2">{row.driver_name}</td>
                        <td className="px-4 py-2">{row.total}</td>
                        <td className="px-4 py-2">{row.delivered}</td>
                        <td className="px-4 py-2">{row.failed}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-semibold text-text">Why deliveries failed</h3>
            {state.report.failure_reasons.length === 0 ? (
              <p className="text-sm text-text-muted">
                No failed deliveries in this period.
              </p>
            ) : (
              <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
                {state.report.failure_reasons.map((row) => (
                  <li
                    key={row.reason}
                    className="flex items-center justify-between px-4 py-2 text-sm text-text"
                  >
                    <span>{row.label}</span>
                    <span className="font-semibold">{row.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
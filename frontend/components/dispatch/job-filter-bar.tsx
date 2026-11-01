"use client";

import {
  hasActiveFilters,
  type DateRange,
  type JobFilters,
} from "../../lib/job-filters";
import { JOB_STATUSES, STATUS_LABELS } from "../../lib/status";
import type { Driver } from "../../lib/types/jobs";

// 16px text on the inputs would be too big for a dense bar, but the dispatcher
// works on a desktop. Driver screens use bigger controls.
const SELECT_CLASS =
  "h-10 rounded-md border border-border bg-bg px-3 text-sm text-text [color-scheme:dark]";

type Props = {
  filters: JobFilters;
  drivers: Driver[];
  onChange: (patch: Partial<JobFilters>) => void;
  onClear: () => void;
};

export function JobFilterBar({ filters, drivers, onChange, onClear }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-border px-6 py-4">
      <select
        aria-label="Filter by status"
        value={filters.status}
        onChange={(event) => onChange({ status: event.target.value })}
        className={SELECT_CLASS}
      >
        <option value="">Status: All</option>
        {JOB_STATUSES.map((status) => (
          <option key={status} value={status}>
            {STATUS_LABELS[status]}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter by driver"
        value={filters.driver}
        onChange={(event) => onChange({ driver: event.target.value })}
        className={SELECT_CLASS}
      >
        <option value="">Driver: All</option>
        {drivers.map((driver) => (
          <option key={driver.id} value={String(driver.id)}>
            {driver.full_name || `Driver ${driver.id}`}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter by date"
        value={filters.date}
        onChange={(event) => onChange({ date: event.target.value as DateRange })}
        className={SELECT_CLASS}
      >
        <option value="all">Date: All time</option>
        <option value="today">Date: Today</option>
        <option value="week">Date: Last 7 days</option>
      </select>

      {filters.search && (
        <span className="inline-flex items-center gap-2 rounded-md border border-border bg-bg px-3 py-2 text-sm text-text">
          Search: {filters.search}
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => onChange({ search: "" })}
            className="text-text-muted hover:text-text"
          >
            ×
          </button>
        </span>
      )}

      {hasActiveFilters(filters) && (
        <button
          type="button"
          onClick={onClear}
          className="text-sm font-medium text-primary hover:underline"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
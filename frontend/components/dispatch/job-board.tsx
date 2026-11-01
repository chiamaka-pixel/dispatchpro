"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo } from "react";

import { useDrivers, useJobSummary, useJobs } from "../../hooks/use-jobs";
import { ApiError } from "../../lib/api";
import {
  hasActiveFilters,
  readFilters,
  toApiQuery,
  toUrlQuery,
  type JobFilters,
} from "../../lib/job-filters";
import { Button } from "../ui/button";
import { EmptyState } from "../ui/empty-state";
import { StatCard } from "../ui/stat-card";
import { JobFilterBar } from "./job-filter-bar";
import { JobsTable } from "./jobs-table";
import { Pagination } from "./pagination";

function TableSkeleton() {
  return (
    <div className="space-y-3 p-6" aria-busy="true" aria-label="Loading jobs">
      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="h-10 animate-pulse rounded-md bg-bg" />
      ))}
    </div>
  );
}

export function JobBoard() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // The filters live in the address bar, so a reload or a shared link keeps them.
  const urlQuery = searchParams.toString();
  const filters = useMemo(
    () => readFilters(new URLSearchParams(urlQuery)),
    [urlQuery],
  );

  const summary = useJobSummary();
  const jobs = useJobs(toApiQuery(filters));
  const drivers = useDrivers();

  function go(next: JobFilters) {
    const query = toUrlQuery(next);
    router.replace(query ? `/dispatch?${query}` : "/dispatch", {
      scroll: false,
    });
  }

  // Changing a filter always goes back to page 1.
  function change(patch: Partial<JobFilters>) {
    go({ ...filters, page: 1, ...patch });
  }

  // If the sign-in is gone for good, go back to the login page.
  const signedOut = [summary.error, jobs.error].some(
    (error) => error instanceof ApiError && error.status === 401,
  );
  useEffect(() => {
    if (signedOut) router.replace("/login");
  }, [signedOut, router]);

  // A page number past the last page (for example after jobs were removed
  // by a filter): go back to page 1.
  const pageGone =
    jobs.error instanceof ApiError &&
    jobs.error.status === 404 &&
    filters.page > 1;
  useEffect(() => {
    if (!pageGone) return;
    const params = new URLSearchParams(urlQuery);
    params.delete("page");
    const query = params.toString();
    router.replace(query ? `/dispatch?${query}` : "/dispatch", {
      scroll: false,
    });
  }, [pageGone, urlQuery, router]);

  return (
    <div className="space-y-6">
      <section
        aria-label="Totals"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard label="Total jobs" value={summary.data?.total} />
        <StatCard
          label="In transit"
          value={summary.data?.in_transit}
          tone="in-transit"
        />
        <StatCard
          label="Delivered today"
          value={summary.data?.delivered_today}
          tone="delivered"
        />
        <StatCard
          label="Failed today"
          value={summary.data?.failed_today}
          tone="failed"
        />
      </section>

      <section
        aria-label="Jobs"
        className="rounded-xl border border-border bg-surface"
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-lg font-semibold text-text">All jobs</h2>
          {jobs.data && (
            <p className="text-sm text-text-muted">
              {jobs.data.count} {jobs.data.count === 1 ? "job" : "jobs"}
            </p>
          )}
        </div>

        <JobFilterBar
          filters={filters}
          drivers={drivers.data?.results ?? []}
          onChange={change}
          onClear={() => go({ ...filters, status: "", driver: "", date: "all", search: "", page: 1 })}
        />

        {jobs.data ? (
          jobs.data.results.length === 0 ? (
            <EmptyState
              message={
                hasActiveFilters(filters)
                  ? "No jobs match these filters."
                  : "No jobs yet."
              }
            />
          ) : (
            <>
              <div
                className={
                  jobs.isPlaceholderData ? "opacity-60 transition-opacity" : ""
                }
              >
                <JobsTable jobs={jobs.data.results} />
              </div>
              <Pagination
                page={filters.page}
                total={jobs.data.count}
                onPage={(page) => go({ ...filters, page })}
              />
            </>
          )
        ) : jobs.isError ? (
          <div className="px-6 py-10 text-center">
            <p className="text-base text-danger" role="alert">
              {jobs.error instanceof ApiError
                ? jobs.error.message
                : "Something went wrong. Please try again."}
            </p>
            <Button className="mt-4" onClick={() => jobs.refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <TableSkeleton />
        )}
      </section>
    </div>
  );
}
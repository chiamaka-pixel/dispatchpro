"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useJobSummary, useJobs } from "../../hooks/use-jobs";
import { ApiError } from "../../lib/api";
import { Button } from "../ui/button";
import { EmptyState } from "../ui/empty-state";
import { StatCard } from "../ui/stat-card";
import { JobsTable } from "./jobs-table";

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
  const summary = useJobSummary();
  const jobs = useJobs("");

  // If the sign-in is gone for good, go back to the login page.
  const signedOut = [summary.error, jobs.error].some(
    (error) => error instanceof ApiError && error.status === 401,
  );
  useEffect(() => {
    if (signedOut) router.replace("/login");
  }, [signedOut, router]);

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

        {jobs.data ? (
          jobs.data.results.length === 0 ? (
            <EmptyState message="No jobs yet." />
          ) : (
            <JobsTable jobs={jobs.data.results} />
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
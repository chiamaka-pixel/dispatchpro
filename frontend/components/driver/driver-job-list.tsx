"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useDriverJobs } from "../../hooks/use-driver-jobs";
import { ApiError } from "../../lib/api";
import type { Job } from "../../lib/types/jobs";
import { DriverJobCard } from "./driver-job-card";

// Jobs the driver still has to work on. Everything else goes under "Earlier".
const ACTIVE = new Set(["assigned", "accepted", "picked_up", "in_transit"]);

function Section({ title, jobs }: { title: string; jobs: Job[] }) {
  if (jobs.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-text">{title}</h2>
      <ul className="space-y-3">
        {jobs.map((job) => (
          <li key={job.id}>
            <DriverJobCard job={job} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function DriverJobList() {
  const router = useRouter();
  const { data, error, isPending } = useDriverJobs();

  const signedOut = error instanceof ApiError && error.status === 401;
  useEffect(() => {
    if (signedOut) router.replace("/login");
  }, [signedOut, router]);

  // Once we have the list we keep showing it, even if a refresh fails.
  if (!data) {
    if (isPending) {
      return <p className="text-text-muted">Loading your jobs...</p>;
    }
    return (
      <p role="alert" className="text-danger">
        Could not load your jobs. Check your internet and try again.
      </p>
    );
  }

  if (data.results.length === 0) {
    return (
      <p className="rounded-xl border border-border bg-surface p-6 text-text-muted">
        No jobs assigned to you yet. When a dispatcher gives you a job, it
        appears here.
      </p>
    );
  }

  return (
    <div className="space-y-8">
      <Section
        title="Active"
        jobs={data.results.filter((job) => ACTIVE.has(job.status))}
      />
      <Section
        title="Earlier"
        jobs={data.results.filter((job) => !ACTIVE.has(job.status))}
      />
    </div>
  );
}
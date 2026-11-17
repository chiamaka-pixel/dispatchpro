"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useJob } from "../../hooks/use-jobs";
import { ApiError } from "../../lib/api";
import { DriverJobActions } from "./driver-job-actions";
import { DriverJobView } from "./driver-job-view";

export function DriverJobDetail({ id }: { id: number }) {
  const router = useRouter();
  const { data: job, error, isPending } = useJob(id);

  const signedOut = error instanceof ApiError && error.status === 401;
  useEffect(() => {
    if (signedOut) router.replace("/login");
  }, [signedOut, router]);

  // Once we have the job we keep showing it, even if a refresh fails.
  if (job) {
    return (
      <>
        <DriverJobView job={job} />
        <DriverJobActions job={job} />
      </>
    );
  }

  if (isPending) {
    return <p className="text-text-muted">Loading job...</p>;
  }
  if (error instanceof ApiError && error.status === 404) {
    return (
      <p role="alert" className="text-text">
        This job was not found. It may have been given to another driver.
      </p>
    );
  }
  return (
    <p role="alert" className="text-danger">
      Could not load this job. Check your internet and try again.
    </p>
  );
}
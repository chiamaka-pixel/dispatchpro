"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useJob } from "../../hooks/use-jobs";
import { ApiError } from "../../lib/api";
import type { JobFormValues } from "../../lib/schemas/job";
import type { JobDetail } from "../../lib/types/jobs";
import { NewJobForm } from "./new-job-form";

// Only the facts about the delivery are copied. Status, driver, tracking
// code and history are never copied: the new job gets its own.
function toFormValues(job: JobDetail): JobFormValues {
  return {
    pickup_address: job.pickup_address,
    pickup_contact_name: job.pickup_contact_name,
    pickup_phone: job.pickup_phone,
    dropoff_address: job.dropoff_address,
    dropoff_contact_name: job.dropoff_contact_name,
    dropoff_phone: job.dropoff_phone,
    package_description: job.package_description,
    weight_kg: job.weight_kg,
    distance_km: job.distance_km ?? "",
    delivery_fee: job.delivery_fee ?? "",
  };
}

export function NewJobFromCopy({ id }: { id: number }) {
  const router = useRouter();
  const { data: job, error, isPending } = useJob(id);

  const signedOut = error instanceof ApiError && error.status === 401;
  useEffect(() => {
    if (signedOut) router.replace("/login");
  }, [signedOut, router]);

  // The form reads its starting values once, when it first appears, so a
  // refresh in the background never wipes what the person is typing.
  if (job) return <NewJobForm initialValues={toFormValues(job)} />;

  if (isPending) {
    return <p className="text-text-muted">Loading the job to copy...</p>;
  }

  return (
    <p role="alert" className="text-text">
      Could not load that job to copy.{" "}
      <Link href="/dispatch/jobs/new" className="text-primary hover:underline">
        Start a blank form
      </Link>
    </p>
  );
}
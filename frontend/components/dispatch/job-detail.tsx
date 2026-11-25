"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { useJob } from "../../hooks/use-jobs";
import { ApiError } from "../../lib/api";
import { formatDateTime } from "../../lib/format";
import { formatNaira } from "../../lib/money";
import { STATUS_LABELS, isJobStatus } from "../../lib/status";
import type { JobEvent } from "../../lib/types/jobs";
import { StatusBadge } from "../ui/status-badge";
import { JobActions } from "./job-actions";

function statusLabel(status: string): string {
  return isJobStatus(status) ? STATUS_LABELS[status] : status;
}

// "customer_unavailable" becomes "Customer unavailable".
function humanize(code: string): string {
  const text = code.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-surface p-6">
      <h2 className="mb-4 text-lg font-semibold text-text">{title}</h2>
      {children}
    </section>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-text-muted">{label}</dt>
      <dd className="mt-1 text-text">{children}</dd>
    </div>
  );
}

function Phone({ number }: { number: string }) {
  return (
    <a href={`tel:${number}`} className="text-primary hover:underline">
      {number}
    </a>
  );
}

function Timeline({ events }: { events: JobEvent[] }) {
  // Oldest first, so the story reads from the top down.
  const ordered = [...events].sort((a, b) =>
    a.created_at.localeCompare(b.created_at),
  );

  if (ordered.length === 0) {
    return <p className="text-text-muted">No history yet.</p>;
  }

  return (
    <ol className="space-y-6 border-l border-border pl-6">
      {ordered.map((event) => (
        <li key={event.id} className="relative">
          <span
            aria-hidden="true"
            className="absolute -left-[1.9rem] top-1.5 h-3 w-3 rounded-full bg-primary"
          />
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={event.to_status} />
            <span className="text-sm text-text-muted">
              {!event.from_status
                ? "Job created"
                : event.from_status === event.to_status
                  ? "Details edited"
                  : `from ${statusLabel(event.from_status)}`}
            </span>
          </div>
          <p className="mt-1 text-sm text-text-muted">
            {formatDateTime(event.created_at)}
            {event.actor_name ? ` by ${event.actor_name}` : ""}
          </p>
          {event.failure_reason && (
            <p className="mt-1 text-sm text-danger">
              Reason: {humanize(event.failure_reason)}
            </p>
          )}
          {event.note && <p className="mt-1 text-text">{event.note}</p>}
        </li>
      ))}
    </ol>
  );
}

export function JobDetail({ id }: { id: number }) {
  const router = useRouter();
  const { data: job, error, isPending } = useJob(id);

  const signedOut = error instanceof ApiError && error.status === 401;
  useEffect(() => {
    if (signedOut) router.replace("/login");
  }, [signedOut, router]);

  // Once we have the job we keep showing it, even if a refresh fails.
  if (!job) {
    if (isPending) {
      return <p className="text-text-muted">Loading job...</p>;
    }
    if (error instanceof ApiError && error.status === 404) {
      return (
        <p role="alert" className="text-text">
          This job was not found. It may belong to another company or may not
          exist.
        </p>
      );
    }
    return (
      <p role="alert" className="text-danger">
        Could not load this job. Check your internet and try again.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-text">{job.tracking_code}</h1>
        <StatusBadge status={job.status} />
      </div>
      <p className="text-sm text-text-muted">
        Created {formatDateTime(job.created_at)}
        {job.attempt_number > 1 ? ` · Attempt ${job.attempt_number}` : ""}
      </p>
      <JobActions job={job} />
      <div className="grid gap-6 md:grid-cols-2">
        <Section title="Pickup">
          <dl className="space-y-3">
            <Fact label="Address">{job.pickup_address}</Fact>
            <Fact label="Contact">{job.pickup_contact_name}</Fact>
            <Fact label="Phone">
              <Phone number={job.pickup_phone} />
            </Fact>
          </dl>
        </Section>

        <Section title="Drop-off">
          <dl className="space-y-3">
            <Fact label="Address">{job.dropoff_address}</Fact>
            <Fact label="Contact">{job.dropoff_contact_name}</Fact>
            <Fact label="Phone">
              <Phone number={job.dropoff_phone} />
            </Fact>
          </dl>
        </Section>

        <Section title="Package">
          <dl className="space-y-3">
            <Fact label="Description">{job.package_description}</Fact>
            <Fact label="Weight">{job.weight_kg} kg</Fact>
            <Fact label="Delivery fee">
              {job.delivery_fee ? formatNaira(job.delivery_fee) : "Not set"}
            </Fact>
            <Fact label="Distance">
              {job.distance_km ? `${job.distance_km} km` : "Not set"}
            </Fact>
          </dl>
        </Section>

        <Section title="Driver">
          {job.driver ? (
            <dl className="space-y-3">
              <Fact label="Name">{job.driver.full_name}</Fact>
              <Fact label="Availability">{humanize(job.driver.availability)}</Fact>
            </dl>
          ) : (
            <p className="text-text-muted">No driver assigned yet.</p>
          )}
        </Section>
      </div>

      <Section title="Timeline">
        <Timeline events={job.events} />
      </Section>
    </div>
  );
}
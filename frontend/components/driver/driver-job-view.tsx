import type { JobDetail } from "../../lib/types/jobs";
import { StatusBadge } from "../ui/status-badge";
import { formatDateTime } from "../../lib/format";


export function DriverJobView({ job }: { job: JobDetail }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center space-x-2">
        <h1 className="text-2xl font-bold text-text">{job.tracking_code}</h1>
        <StatusBadge status={job.status} />
      </div>
      <p className="text-sm text-text-muted">
        Created {formatDateTime(job.created_at)}
      </p>

      <section className="rounded-xl border border-border bg-surface p-4">
        <h2 className="mb-3 text-lg font-semibold text-text">Pickup</h2>
        <p className="break-words text-text">{job.pickup_address}</p>
        <p>Contact: {job.pickup_contact_name}</p>
        <a
          href={`tel:${job.pickup_phone}`}
          className="inline-flex min-h-11 items-center text-primary hover:underline"
        >
          {job.pickup_phone}
        </a>
      </section>

      <section className="rounded-xl border border-border bg-surface p-4">
        <h2 className="mb-3 text-lg font-semibold text-text">Drop-off</h2>
        <p className="break-words text-text">{job.dropoff_address}</p>
        <p>Contact: {job.dropoff_contact_name}</p>
        <a
          href={`tel:${job.dropoff_phone}`}
          className="inline-flex min-h-11 items-center text-primary hover:underline"
        >
          {job.dropoff_phone}
        </a>
      </section>

      <section className="rounded-xl border border-border bg-surface p-4">
        <h2 className="mb-3 text-lg font-semibold text-text">Package</h2>
        <p className="text-text">{job.package_description}</p>
        <p>Weight: {job.weight_kg} kg</p>
        {job.distance_km !== null && (
          <p>Distance: {job.distance_km} km</p>
        )}
      </section>

      <section className="rounded-xl border border-border bg-surface p-4">
        <h2 className="mb-3 text-lg font-semibold text-text">History</h2>
        {job.events.length === 0 ? (
          <p>No history yet.</p>
        ) : (
          <ol>
            {job.events
              .slice()
              .sort((a, b) => a.created_at.localeCompare(b.created_at))
              .map((event, index) => (
                <li key={index} className="mb-3">
                  <StatusBadge status={event.to_status} />
                  <span>
                    {formatDateTime(event.created_at)}
                  </span>
                  {event.actor_name !== null && (
                    <span className="text-sm text-text-muted">
                      by {event.actor_name}
                    </span>
                  )}
                  {event.note !== "" && (
                    <p className="text-text">{event.note}</p>
                  )}
                  {event.failure_reason !== null && (
                    <p className="text-sm text-danger">
                      Reason: {event.failure_reason.replace(/_/g, " ").replace(
                        /^\w/,
                        (c) => c.toUpperCase()
                      )}
                    </p>
                  )}
                </li>
              ))}
          </ol>
        )}
      </section>
    </div>
  );
}
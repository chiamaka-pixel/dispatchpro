import Link from "next/link";

import type { Job } from "../../lib/types/jobs";
import { StatusBadge } from "../ui/status-badge";

export function DriverJobCard({ job }: { job: Job }) {
  return (
    <Link
      href={`/driver/jobs/${job.id}`}
      className="block min-h-11 rounded-xl border border-border bg-surface p-4 hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="font-semibold text-text">{job.tracking_code}</span>
        <StatusBadge status={job.status} />
      </div>

      <p className="mt-3 text-sm font-medium text-text-muted">From</p>
      <p className="mt-0.5 break-words text-text">{job.pickup_address}</p>

      <p className="mt-3 text-sm font-medium text-text-muted">To</p>
      <p className="mt-0.5 break-words text-text">{job.dropoff_address}</p>

      <p className="mt-3 truncate text-sm text-text-muted">
        {job.package_description}
      </p>
    </Link>
  );
}
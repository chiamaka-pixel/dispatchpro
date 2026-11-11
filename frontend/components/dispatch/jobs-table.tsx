import { formatDateTime } from "../../lib/format";
import Link from "next/link";
import type { Job } from "../../lib/types/jobs";
import { StatusBadge } from "../ui/status-badge";

// Fee and vehicle columns are left out until Phases 7 and 4.
export function JobsTable({ jobs }: { jobs: Job[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[44rem] text-left text-sm">
        <caption className="sr-only">Delivery jobs</caption>
        <thead className="bg-bg text-text-muted">
          <tr>
            <th scope="col" className="px-6 py-3 font-medium">Tracking code</th>
            <th scope="col" className="px-6 py-3 font-medium">Pickup to drop-off</th>
            <th scope="col" className="px-6 py-3 font-medium">Driver</th>
            <th scope="col" className="px-6 py-3 font-medium">Status</th>
            <th scope="col" className="px-6 py-3 font-medium">Created</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => (
            <tr key={job.id} className="border-t border-border">
                            <td className="px-6 py-4 font-semibold">
                <Link
                  href={`/dispatch/jobs/${job.id}`}
                  className="text-primary hover:underline"
                >
                  {job.tracking_code}
                </Link>
              </td>
              <td className="max-w-md px-6 py-4 text-text">
                <span className="block truncate">
                  {job.pickup_address} to {job.dropoff_address}
                </span>
              </td>
              <td className="px-6 py-4">
                {job.driver ? (
                  <span className="text-text">{job.driver.full_name}</span>
                ) : (
                  <span className="text-text-muted">Unassigned</span>
                )}
              </td>
              <td className="px-6 py-4">
                <StatusBadge status={job.status} />
              </td>
              <td className="whitespace-nowrap px-6 py-4 text-text-muted">
                {formatDateTime(job.created_at)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
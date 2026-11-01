import { StatusBadge } from "../../components/ui/status-badge";
import { JOB_STATUSES } from "../../lib/status";
import { requireUser } from "../../lib/server/session";

export default async function DispatchPage() {
  // The layout already checks the role. We check again here because this
  // page needs the user, and a page must never trust only its surroundings.
  const user = await requireUser(["admin", "dispatcher"], "/dispatch");

  return (
    <div className="rounded-xl border border-border bg-surface p-6">
      <h1 className="text-2xl font-bold text-text">Jobs</h1>
      <p className="mt-2 text-sm text-text-muted">
        Signed in as {user.full_name || user.email} ({user.role})
        {user.company ? ` at ${user.company.name}` : ""}.
      </p>
      <p className="mt-4 text-sm text-text-muted">
        Placeholder page. The job board is built here in Step 5.
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        {JOB_STATUSES.map((status) => (
          <StatusBadge key={status} status={status} />
        ))}
      </div>
    </div>
  );
}
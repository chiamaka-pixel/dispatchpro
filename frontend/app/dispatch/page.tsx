import { StatusBadge } from "../../components/ui/status-badge";
import { JOB_STATUSES } from "../../lib/status";
import { LogoutButton } from "../../components/logout-button";
import { requireUser } from "../../lib/server/session";

export default async function DispatchPage() {
  // Only admins and dispatchers may see this page.
  const user = await requireUser(["admin", "dispatcher"], "/dispatch");  
  return (
    <main className="min-h-screen p-6">
      <div className="mx-auto max-w-3xl rounded-xl border border-border bg-surface p-6">
        <h1 className="text-2xl font-bold text-text">Dispatcher area</h1>
        <p className="mt-2 text-sm text-text-muted">
          Signed in as {user.full_name || user.email} ({user.role})
          {user.company ? ` at ${user.company.name}` : ""}.
        </p>
        <p className="mt-4 text-sm text-text-muted">
          Placeholder page. The job board will be built here in Phase 5.
        </p>
        <div className="mt-6">
                <div className="mt-6 flex flex-wrap gap-2">
        {JOB_STATUSES.map((status) => (
          <StatusBadge key={status} status={status} />
        ))}
      </div>
          <LogoutButton />
        </div>
      </div>
    </main>
  );
}
import { LogoutButton } from "../../components/logout-button";
import { requireUser } from "../../lib/server/session";

export default async function DriverPage() {
  // Only drivers may see this page.
  const user = await requireUser(["driver"], "/driver");
  return (
    <main className="min-h-screen p-4">
      <div className="rounded-xl border border-border bg-surface p-6">
        <h1 className="text-2xl font-bold text-text">Driver area</h1>
        <p className="mt-2 text-sm text-text-muted">
          Signed in as {user.full_name || user.email}.
        </p>
        <p className="mt-4 text-sm text-text-muted">
          Placeholder page. Your job list will be built here in Phase 6.
        </p>
        <div className="mt-6">
          <LogoutButton />
        </div>
      </div>
    </main>
  );
}
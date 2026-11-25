import { ReportsView } from "../../../components/dispatch/reports-view";
import { requireUser } from "../../../lib/server/session";

export const metadata = { title: "Reports" };

export default async function ReportsPage() {
  // Only company admins may see reports. Django checks this again.
  await requireUser(["admin"], "/dispatch");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Reports</h1>
        <p className="mt-1 text-sm text-text-muted">
          See how your deliveries are going.
        </p>
      </div>
      <ReportsView />
    </div>
  );
}
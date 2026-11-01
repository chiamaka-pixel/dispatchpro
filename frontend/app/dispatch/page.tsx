import { Suspense } from "react";

import { JobBoard } from "../../components/dispatch/job-board";
import { requireUser } from "../../lib/server/session";

export default async function DispatchPage() {
  // The layout already checks the role. A page never trusts only its
  // surroundings, so it checks again (this call is free: it is cached).
  await requireUser(["admin", "dispatcher"], "/dispatch");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-text">Jobs</h1>
      <Suspense fallback={null}>
        <JobBoard />
      </Suspense>
    </div>
  );
}
import Link from "next/link";
import { Suspense } from "react";

import { JobBoard } from "../../components/dispatch/job-board";
import { requireUser } from "../../lib/server/session";

export default async function DispatchPage() {
  // The layout already checks the role. A page never trusts only its
  // surroundings, so it checks again (this call is free: it is cached).
  await requireUser(["admin", "dispatcher"], "/dispatch");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-text">Jobs</h1>
        <Link
          href="/dispatch/jobs/new"
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 text-base font-semibold text-on-primary transition-colors hover:bg-primary-hover"
        >
          New job
        </Link>
      </div>
      <Suspense fallback={null}>
        <JobBoard />
      </Suspense>
    </div>
  );
}
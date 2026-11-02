import Link from "next/link";

import { NewJobForm } from "../../../../components/dispatch/new-job-form";
import { requireUser } from "../../../../lib/server/session";

export default async function NewJobPage() {
  // The returnTo is "/dispatch" on purpose: after a login renewal we may only
  // go to /dispatch or /driver (see app/api/session/refresh/route.ts).
  await requireUser(["admin", "dispatcher"], "/dispatch");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/dispatch"
          className="text-sm text-text-muted hover:text-text"
        >
          Back to jobs
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-text">New job</h1>
      </div>
      <NewJobForm />
    </div>
  );
}
import Link from "next/link";

import { NewJobForm } from "../../../../components/dispatch/new-job-form";
import { NewJobFromCopy } from "../../../../components/dispatch/new-job-from-copy";
import { requireUser } from "../../../../lib/server/session";

export default async function NewJobPage({
  searchParams,
}: {
  searchParams: Promise<{ copy?: string }>;
}) {
  // The returnTo is "/dispatch" on purpose: after a login renewal we may only
  // go to /dispatch or /driver (see app/api/session/refresh/route.ts).
  await requireUser(["admin", "dispatcher"], "/dispatch");

  // ?copy=12 means "start from job 12". Only plain numbers count; anything
  // else gives the normal blank form.
  const { copy } = await searchParams;
  const copyId = copy && /^\d{1,9}$/.test(copy) ? Number(copy) : null;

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
        {copyId && (
          <p className="mt-1 text-text-muted">
            Copied from an earlier job. Check the details, then create it.
          </p>
        )}
      </div>
      {copyId ? <NewJobFromCopy id={copyId} /> : <NewJobForm />}
    </div>
  );
}
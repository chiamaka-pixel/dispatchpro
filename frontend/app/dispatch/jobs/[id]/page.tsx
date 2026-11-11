import Link from "next/link";
import { notFound } from "next/navigation";

import { JobDetail } from "../../../../components/dispatch/job-detail";
import { requireUser } from "../../../../lib/server/session";

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // returnTo is "/dispatch" on purpose (see the refresh route allow-list).
  await requireUser(["admin", "dispatcher"], "/dispatch");

  const { id } = await params;
  // Only plain numbers are real job ids. Anything else is a 404 right away.
  if (!/^\d{1,9}$/.test(id)) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/dispatch"
        className="text-sm text-text-muted hover:text-text"
      >
        Back to jobs
      </Link>
      <JobDetail id={Number(id)} />
    </div>
  );
}
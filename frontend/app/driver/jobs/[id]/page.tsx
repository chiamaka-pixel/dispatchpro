import Link from "next/link";
import { notFound } from "next/navigation";

import { DriverJobDetail } from "../../../../components/driver/driver-job-detail";
import { requireUser } from "../../../../lib/server/session";

export default async function DriverJobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // returnTo is "/driver" on purpose (see the refresh route allow-list).
  await requireUser(["driver"], "/driver");

  const { id } = await params;
  // Only plain numbers are real job ids. Anything else is a 404 right away.
  if (!/^\d{1,9}$/.test(id)) notFound();

  return (
    <main className="mx-auto min-h-screen max-w-xl space-y-4 p-4">
      <Link
        href="/driver"
        className="inline-flex min-h-11 items-center text-sm text-text-muted hover:text-text"
      >
        Back to my jobs
      </Link>
      <DriverJobDetail id={Number(id)} />
    </main>
  );
}
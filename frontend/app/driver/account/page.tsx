import Link from "next/link";

import { ChangePasswordForm } from "../../../components/account/change-password-form";
import { requireUser } from "../../../lib/server/session";

export const metadata = { title: "My account" };

export default async function DriverAccountPage() {
  // Only drivers may see this page.
  await requireUser(["driver"], "/driver/account");
  return (
    <main className="mx-auto min-h-screen max-w-xl space-y-4 p-4">
      <p>
        <Link
          href="/driver"
          className="text-sm text-text-muted underline hover:text-text"
        >
          Back to my jobs
        </Link>
      </p>
      <ChangePasswordForm />
    </main>
  );
}
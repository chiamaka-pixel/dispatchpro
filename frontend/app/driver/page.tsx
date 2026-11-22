import Link from "next/link";
import { DriverJobList } from "../../components/driver/driver-job-list";
import { LogoutButton } from "../../components/logout-button";
import { requireUser } from "../../lib/server/session";

export default async function DriverPage() {
  // Only drivers may see this page.
  const user = await requireUser(["driver"], "/driver");
  return (
    <main className="mx-auto min-h-screen max-w-xl space-y-6 p-4">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text">My jobs</h1>
          <p className="text-sm text-text-muted">
            Signed in as {user.full_name || user.email}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/driver/account"
            className="inline-flex min-h-11 items-center rounded-md px-3 text-sm text-text-muted underline hover:text-text"
          >
            My account
          </Link>
          <LogoutButton />
        </div>
      </header>
      <DriverJobList />
    </main>
  );
}
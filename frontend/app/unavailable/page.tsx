import Link from "next/link";

// Shown when we cannot reach the backend while renewing a login.
// The person is still signed in. "Try again" goes to /dispatch, which sends
// drivers on to /driver by itself.
export default function UnavailablePage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-md rounded-xl border border-border bg-surface p-6 text-center">
        <h1 className="text-xl font-semibold text-text">
          We cannot reach the server
        </h1>
        <p className="mt-2 text-sm text-text-muted">
          This is usually short. You are still signed in. Please try again in a
          moment.
        </p>
        <Link
          href="/dispatch"
          prefetch={false}
          className="mt-4 inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 text-base font-semibold text-on-primary transition-colors hover:bg-primary-hover"
        >
          Try again
        </Link>
      </div>
    </main>
  );
}
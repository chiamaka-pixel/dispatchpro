"use client";

import { Button } from "../components/ui/button";

// Shown when a page fails to load, for example while the backend is off.
// The person is still signed in; Try again asks again.
export default function ErrorPage({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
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
        <Button className="mt-4" onClick={reset}>
          Try again
        </Button>
      </div>
    </main>
  );
}
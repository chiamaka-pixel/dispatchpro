// The waiting sign. Shown while the page checks who is signed in.
export default function Loading() {
  return (
    <main className="min-h-screen p-4">
      <div className="rounded-xl border border-border bg-surface p-6">
        <div className="h-7 w-40 rounded-md bg-border motion-safe:animate-pulse" />
        <div className="mt-4 h-4 w-56 rounded-md bg-border motion-safe:animate-pulse" />
      </div>
    </main>
  );
}
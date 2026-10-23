export default function Home() {
  return (
    <main className="min-h-screen p-8">
      <h1 className="text-2xl font-bold text-text">DispatchPro</h1>
      <p className="mt-2 text-text-muted">Design token test page</p>

      <div className="mt-6 max-w-md rounded-xl border border-border bg-surface p-6">
        <h2 className="text-lg font-semibold text-text">Colour check</h2>
        <p className="mt-1 text-sm text-text-muted">
          This card should be dark grey on a near-black page.
        </p>
        <button className="mt-4 rounded-md bg-primary px-4 py-2 text-on-primary hover:bg-primary-hover">
          Primary button
        </button>
      </div>
    </main>
  );
}
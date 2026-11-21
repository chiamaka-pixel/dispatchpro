import Link from "next/link";
import type { ReactNode } from "react";

export function TrackShell({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto max-w-xl px-4 py-8 sm:px-6 sm:py-12">
        <Link
          href="/"
          className="text-sm font-semibold text-amber-400 hover:text-amber-300"
        >
          &larr; DispatchPro
        </Link>
        <div className="mt-8">{children}</div>
      </div>
    </main>
  );
}
import { Suspense, type ReactNode } from "react";

import { DispatchShell } from "../../components/dispatch/dispatch-shell";

// The shell reads the sign-in cookie, so it must sit inside a Suspense
// boundary (we use cacheComponents). This is what shows while it loads.
function ShellFallback() {
  return (
    <div className="flex min-h-screen bg-bg">
      <div className="hidden w-56 shrink-0 border-r border-border bg-surface md:block" />
      <div className="flex-1">
        <div className="h-16 border-b border-border bg-surface" />
      </div>
    </div>
  );
}

export default function DispatchLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <DispatchShell>{children}</DispatchShell>
    </Suspense>
  );
}
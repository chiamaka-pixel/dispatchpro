import type { ReactNode } from "react";

import { requireUser } from "../../lib/server/session";
import { LogoutButton } from "../logout-button";
import { Providers } from "../providers";
import { MobileNav } from "./mobile-nav";
import { SidebarNav } from "./sidebar-nav";
import { TrackingSearch } from "./tracking-search";

// The frame around every dispatcher page. It is also the role guard:
// only admins and dispatchers get past requireUser.
export async function DispatchShell({ children }: { children: ReactNode }) {
  const user = await requireUser(["admin", "dispatcher"], "/dispatch");
  const name = user.full_name || user.email;
  const initial = name.trim().charAt(0).toUpperCase();
  const isAdmin = user.role === "admin";

  return (
    <div className="flex min-h-screen bg-bg text-text">
      <aside className="hidden w-56 shrink-0 border-r border-border bg-surface md:block">
        <div className="px-6 py-5 text-xl font-bold text-text">DispatchPro</div>
        <SidebarNav isAdmin={isAdmin} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="relative flex h-16 items-center justify-between gap-4 border-b border-border bg-surface px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <MobileNav isAdmin={isAdmin} />
            <p className="truncate text-lg font-semibold text-text">
              {user.company?.name ?? "DispatchPro"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <TrackingSearch />
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-on-primary"
              title={name}
            >
              <span aria-hidden="true">{initial}</span>
              <span className="sr-only">{name}</span>
            </span>
            <LogoutButton />
          </div>
        </header>

        <main className="flex-1 p-6">
          <Providers>{children}</Providers>
        </main>
      </div>
    </div>
  );
}
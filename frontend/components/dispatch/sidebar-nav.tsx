"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Only pages that exist are listed. Add Drivers, Vehicles, Reports and
// Settings here when their pages are built (no dead links on a real product).
const NAV_ITEMS = [{ href: "/dispatch", label: "Jobs" }];

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="flex flex-col gap-1 px-3">
      {NAV_ITEMS.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-md px-3 py-2.5 text-base transition-colors ${
              active
                ? "bg-accent-soft font-semibold text-primary"
                : "text-text-muted hover:text-text"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; adminOnly?: boolean };

// Only pages that exist are listed. Add Drivers, Vehicles, Reports and
// Settings here when their pages are built (no dead links on a real product).
export const NAV_ITEMS: NavItem[] = [
  { href: "/dispatch", label: "Jobs" },
  { href: "/dispatch/team", label: "Team", adminOnly: true },
  { href: "/dispatch/reports", label: "Reports", adminOnly: true },
  { href: "/dispatch/account", label: "My account" },
];

// "Jobs" owns /dispatch and /dispatch/jobs/..., but not /dispatch/team.
export function isActive(pathname: string, item: NavItem): boolean {
  if (item.href === "/dispatch") {
    return pathname === "/dispatch" || pathname.startsWith("/dispatch/jobs");
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function SidebarNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  // The link is only a convenience. The page and Django check the role too.
  const items = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  return (
    <nav aria-label="Main" className="flex flex-col gap-1 px-3">
      {items.map((item) => {
        const active = isActive(pathname, item);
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
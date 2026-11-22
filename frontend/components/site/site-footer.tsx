import Link from "next/link";

import { Logo } from "./logo";

const LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#contact", label: "Contact" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-hp-line bg-hp-surface">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-6 py-8 md:flex-row md:items-center">
        <Logo small />
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-6">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-[13px] leading-5 text-hp-text-muted transition-colors hover:text-hp-text"
            >
              {link.label}
            </a>
          ))}
          <Link href="/track" className="text-[13px] leading-5 text-hp-text-muted transition-colors hover:text-hp-text">
            Track delivery
          </Link>
          <Link href="/privacy" className="text-[13px] leading-5 text-hp-text-muted transition-colors hover:text-hp-text">
            Privacy
          </Link>
          <Link
            href="/login"
            className="text-[13px] leading-5 text-hp-text-muted transition-colors hover:text-hp-text"
          >
            Sign in
          </Link>
        </nav>
        <p className="text-[13px] leading-5 text-hp-text-muted">
          &copy; 2026 DispatchPro
        </p>
      </div>
    </footer>
  );
}
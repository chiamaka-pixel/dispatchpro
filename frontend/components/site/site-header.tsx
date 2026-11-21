"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { PRIMARY_BTN, SECONDARY_BTN } from "./buttons";
import { CloseIcon, MenuIcon } from "./icons";
import { Logo } from "./logo";

const LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#contact", label: "Contact" },
  { href: "/track", label: "Track delivery" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLElement>(null);

  // While the phone menu is open: Escape closes it, and so does a tap outside.
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    function onPointer(event: PointerEvent) {
      if (box.current && !box.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <header
      ref={box}
      className="sticky top-0 z-40 border-b border-hp-line bg-hp-surface"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 md:py-4">
        <Logo />

        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-[15px] font-semibold leading-5 text-hp-text-muted transition-colors hover:text-hp-text"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <Link href="/login" className={SECONDARY_BTN}>
            Sign in
          </Link>
          <div className="hidden md:block">
            <a href="#contact" className={PRIMARY_BTN}>
              Request access
            </a>
          </div>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label="Menu"
            aria-expanded={open}
            aria-controls="site-menu"
            className="flex size-11 items-center justify-center rounded-[10px] text-hp-text hover:bg-hp-surface-mid md:hidden"
          >
            {open ? (
              <CloseIcon className="size-6" />
            ) : (
              <MenuIcon className="size-6" />
            )}
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="site-menu"
          aria-label="Menu"
          className="flex flex-col gap-1 border-t border-hp-line bg-hp-surface px-6 py-3 md:hidden"
        >
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center rounded-[10px] px-3 text-base font-semibold text-hp-text-muted hover:text-hp-text"
            >
              {link.label}
            </a>
          ))}
          <a
            href="#contact"
            onClick={() => setOpen(false)}
            className={`${PRIMARY_BTN} mt-2`}
          >
            Request access
          </a>
        </nav>
      )}
    </header>
  );
}
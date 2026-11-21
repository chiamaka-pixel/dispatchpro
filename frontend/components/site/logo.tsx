import Link from "next/link";

import { TruckIcon } from "./icons";

export function Logo({ small = false }: { small?: boolean }) {
  const box = small ? "size-7" : "size-8";
  return (
    <Link
      href="/"
      className="flex shrink-0 items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-hp-amber"
    >
      <span
        className={`${box} inline-flex items-center justify-center rounded-md bg-hp-amber text-hp-on-amber`}
      >
        <TruckIcon className="size-5" />
      </span>
      <span className="font-hp-display text-base font-semibold sm:text-lg tracking-tight text-hp-text">
        DispatchPro
      </span>
    </Link>
  );
}
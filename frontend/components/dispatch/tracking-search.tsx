"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

// The job board (Phase 5, Step 5) reads ?search= and filters by tracking code.
export function TrackingSearch() {
  const router = useRouter();
  const [code, setCode] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = code.trim();
    router.push(
      trimmed ? `/dispatch?search=${encodeURIComponent(trimmed)}` : "/dispatch",
    );
  }

  return (
    <form onSubmit={onSubmit} role="search" className="hidden sm:block">
      <label htmlFor="tracking-search" className="sr-only">
        Search by tracking code
      </label>
      <input
        id="tracking-search"
        type="search"
        value={code}
        onChange={(event) => setCode(event.target.value)}
        placeholder="Search by tracking code"
        autoComplete="off"
        className="h-10 w-64 rounded-md border border-border bg-bg px-3 text-base text-text placeholder:text-text-muted lg:w-80"
      />
    </form>
  );
}
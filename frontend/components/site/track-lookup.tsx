"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function TrackLookup() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = code.trim().toUpperCase();
    if (clean.length < 4) {
      setError("Please type your tracking code, for example DP-7K3M9Q.");
      return;
    }
    setError("");
    router.push(`/track/${encodeURIComponent(clean)}`);
  }

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">Track a delivery</h1>
      <p className="mt-3 text-zinc-400">
        Type the tracking code you were given. It looks like DP-7K3M9Q.
      </p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
        <label htmlFor="code" className="block text-sm font-medium">
          Tracking code
        </label>
        <input
          id="code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          placeholder="DP-XXXXXX"
          className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3 text-lg uppercase tracking-wider text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
        {error ? (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          className="w-full rounded-lg bg-amber-400 px-5 py-3 font-semibold text-zinc-900 hover:bg-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-200"
        >
          Track
        </button>
      </form>
    </div>
  );
}
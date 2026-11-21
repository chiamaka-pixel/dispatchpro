"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { ApiError, trackDelivery, type TrackResult } from "../../lib/api";

type State =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "done"; data: TrackResult };

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function TrackResultView() {
  const params = useParams<{ code: string }>();
  const code = decodeURIComponent(params.code);
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    trackDelivery(code).then(
      (data) => {
        if (!cancelled) setState({ kind: "done", data });
      },
      (error: unknown) => {
        if (cancelled) return;
        let message = "Something went wrong. Please try again.";
        if (error instanceof ApiError) {
          message =
            error.status === 404
              ? "We could not find a delivery with that code. Please check it and try again."
              : error.message;
        }
        setState({ kind: "error", message });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [code]);

  if (state.kind === "loading") {
    return <p className="text-zinc-400">Looking for your delivery...</p>;
  }

  if (state.kind === "error") {
    return (
      <div>
        <h1 className="text-2xl font-bold">Delivery not found</h1>
        <p role="alert" className="mt-3 text-zinc-300">
          {state.message}
        </p>
        <Link
          href="/track"
          className="mt-6 inline-block rounded-lg bg-amber-400 px-5 py-3 font-semibold text-zinc-900 hover:bg-amber-300"
        >
          Try another code
        </Link>
      </div>
    );
  }

  const { data } = state;
  const phoneLink = data.support_phone.replace(/[^\d+]/g, "");

  return (
    <div>
      <p className="text-sm uppercase tracking-wider text-zinc-400">
        Tracking code
      </p>
      <p className="mt-1 text-xl font-bold tracking-wider">
        {data.tracking_code}
      </p>

      <div className="mt-6 rounded-2xl border border-amber-400/40 bg-zinc-900 p-6">
        <p className="text-sm text-zinc-400">Status</p>
        <p className="mt-1 text-3xl font-bold text-amber-400">
          {data.status_label}
        </p>
        <p className="mt-3 text-zinc-300">Delivery by {data.company_name}</p>
      </div>

      <h2 className="mt-8 text-lg font-semibold">What has happened</h2>
      {data.timeline.length === 0 ? (
        <p className="mt-3 text-zinc-400">No updates yet.</p>
      ) : (
        <ol className="mt-4 space-y-4 border-l border-zinc-700 pl-5">
          {data.timeline.map((event, index) => (
            <li key={`${event.status}-${event.at}-${index}`} className="relative">
              <span
                aria-hidden="true"
                className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full bg-amber-400"
              />
              <p className="font-medium">{event.label}</p>
              <p className="text-sm text-zinc-400">{formatTime(event.at)}</p>
            </li>
          ))}
        </ol>
      )}

      {phoneLink ? (
        <a
          href={`tel:${phoneLink}`}
          className="mt-8 block rounded-lg bg-amber-400 px-5 py-3 text-center font-semibold text-zinc-900 hover:bg-amber-300"
        >
          Call support: {data.support_phone}
        </a>
      ) : null}
    </div>
  );
}
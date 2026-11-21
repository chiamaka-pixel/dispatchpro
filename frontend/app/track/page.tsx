import type { Metadata } from "next";

import { TrackLookup } from "../../components/site/track-lookup";
import { TrackShell } from "../../components/site/track-shell";

export const metadata: Metadata = {
  title: "Track a delivery | DispatchPro",
};

export default function TrackPage() {
  return (
    <TrackShell>
      <TrackLookup />
    </TrackShell>
  );
}
import type { Metadata } from "next";
import { Suspense } from "react";

import { TrackResultView } from "../../../components/site/track-result";
import { TrackShell } from "../../../components/site/track-shell";

export const metadata: Metadata = {
  title: "Your delivery | DispatchPro",
  robots: { index: false, follow: false },
};

export default function TrackCodePage() {
  return (
    <TrackShell>
      <Suspense fallback={null}>
        <TrackResultView />
      </Suspense>
    </TrackShell>
  );
}
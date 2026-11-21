// Shared button looks for the homepage. 44 px tall: easy to tap.
const BASE =
  "inline-flex min-h-11 items-center justify-center rounded-[10px] text-[15px] font-semibold leading-5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hp-amber";

export const PRIMARY_BTN = `${BASE} bg-hp-amber px-6 py-2 text-hp-on-amber hover:opacity-90`;

export const SECONDARY_BTN = `${BASE} border border-hp-outline bg-transparent px-4 py-2 text-hp-text hover:bg-hp-surface-mid md:px-6`;
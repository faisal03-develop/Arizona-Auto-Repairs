"use client";

import { useSyncExternalStore } from "react";

const MINUTE = 60_000;
const subscribe = (tick: () => void) => {
  const id = setInterval(tick, 15_000);
  return () => clearInterval(id);
};

// The current minute, or null on the server and during the first render, so the
// prerendered page and the browser always agree.
export function useNow() {
  const minute = useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / MINUTE),
    () => null,
  );
  return minute === null ? null : new Date(minute * MINUTE);
}

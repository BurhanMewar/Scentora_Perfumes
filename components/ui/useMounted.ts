"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False during the server render and hydration, true afterwards. Use it for UI fed by client-only state
 * (e.g. Redux data fetched by another component) inside a Suspense boundary that may hydrate after that
 * data has already arrived, which would otherwise cause a hydration mismatch.
 */
export function useMounted() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

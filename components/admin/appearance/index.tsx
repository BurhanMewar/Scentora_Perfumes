"use client";

import { type ReactNode, useCallback, useEffect, useSyncExternalStore } from "react";
import { selectStaff } from "@/slice/CmsAuthSlice";
import { useAppSelector } from "@/store/hooks";
import { type AppearancePrefs, DEFAULT_APPEARANCE, appearanceStore, clearAppearance } from "./store";

export type { AppearancePrefs } from "./store";
export { DEFAULT_APPEARANCE } from "./store";

/** Current appearance preferences plus setters; changes apply instantly and persist per staff member. */
export function useAppearance() {
  const prefs = useSyncExternalStore(appearanceStore.subscribe, appearanceStore.getSnapshot, appearanceStore.getServerSnapshot);
  const set = useCallback((patch: Partial<AppearancePrefs>) => appearanceStore.update(patch), []);
  const reset = useCallback(() => appearanceStore.reset(), []);
  return { prefs, set, reset, isDefault: JSON.stringify(prefs) === JSON.stringify(DEFAULT_APPEARANCE) };
}

/**
 * Binds the appearance store to the signed-in staff member and keeps <html> attributes in sync
 * (OS theme / motion changes included). Removes them when leaving the admin.
 */
export function AppearanceProvider({ children }: { children: ReactNode }) {
  const staff = useAppSelector(selectStaff);
  const userId = staff?.id ?? null;

  useEffect(() => {
    appearanceStore.setUser(userId);
  }, [userId]);

  useEffect(() => {
    const queries = ["(prefers-color-scheme: dark)", "(prefers-reduced-motion: reduce)"].map((q) => (typeof window.matchMedia === "function" ? window.matchMedia(q) : null));
    const onChange = () => appearanceStore.refresh();
    for (const q of queries) q?.addEventListener("change", onChange);
    return () => {
      for (const q of queries) q?.removeEventListener("change", onChange);
      clearAppearance();
    };
  }, []);

  return <>{children}</>;
}

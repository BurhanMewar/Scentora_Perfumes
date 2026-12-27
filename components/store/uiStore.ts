"use client";

import { usePathname } from "next/navigation";
import { useCallback, useSyncExternalStore } from "react";

/**
 * Tiny external store for storefront chrome that several components open: the mobile menu drawer,
 * the search palette and the mobile filter sheet. Each remembers the page it was opened on, so
 * navigating closes it without any effect.
 */
type Panel = "menu" | "search";
type State = Record<Panel, string | null>;

let state: State = { menu: null, search: null };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function set(panel: Panel, path: string | null) {
  state = { ...state, [panel]: path };
  emit();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getState = () => state;

export function usePanel(panel: Panel) {
  const pathname = usePathname() ?? "/";
  const current = useSyncExternalStore(subscribe, getState, getState);
  const open = current[panel] === pathname;
  const setOpen = useCallback((next: boolean) => set(panel, next ? pathname : null), [panel, pathname]);
  return [open, setOpen] as const;
}

/** Window scrolled past `threshold` px (no state set in effects). */
export function useScrolled(threshold = 16) {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener("scroll", cb, { passive: true });
      return () => window.removeEventListener("scroll", cb);
    },
    () => window.scrollY > threshold,
    () => false,
  );
}

/** Announcement dismissed (per text, remembered in localStorage). */
const DISMISS_KEY = "sf-announcement-dismissed";
const dismissListeners = new Set<() => void>();
function readDismissed() {
  try {
    return window.localStorage.getItem(DISMISS_KEY) ?? "";
  } catch {
    return "";
  }
}
let dismissedFallback = "";
export function useDismissedAnnouncement() {
  const value = useSyncExternalStore(
    (cb) => {
      dismissListeners.add(cb);
      return () => dismissListeners.delete(cb);
    },
    () => readDismissed() || dismissedFallback,
    () => "",
  );
  const dismiss = useCallback((text: string) => {
    dismissedFallback = text;
    try {
      window.localStorage.setItem(DISMISS_KEY, text);
    } catch {
      /* private mode: dismissal lasts for this page view */
    }
    dismissListeners.forEach((l) => l());
  }, []);
  return [value, dismiss] as const;
}

/** Locks page scroll while an overlay is open (call from an effect's body; returns the cleanup). */
export function lockBodyScroll() {
  const { body } = document;
  const previous = body.style.overflow;
  body.style.overflow = "hidden";
  return () => {
    body.style.overflow = previous;
  };
}

"use client";

import { type RefObject, useEffect, useRef } from "react";
import { lockBodyScroll } from "./uiStore";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Modal behaviour for a mounted overlay (drawer, sheet, palette): locks page scroll, moves focus inside
 * (to `[data-autofocus]` or the first focusable), keeps Tab inside, closes on Esc and gives focus back
 * to whatever had it when the overlay opened.
 */
export function useOverlay(ref: RefObject<HTMLElement | null>, onClose: () => void, { lockScroll = true }: { lockScroll?: boolean } = {}) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const unlock = lockScroll ? lockBodyScroll() : () => {};
    const root = ref.current;
    const first = root?.querySelector<HTMLElement>("[data-autofocus]") ?? root?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus({ preventScroll: true });

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        close.current();
        return;
      }
      if (event.key !== "Tab" || !root) return;
      const items = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!items.length) return;
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault();
        firstItem.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      unlock();
      if (previous && document.contains(previous)) previous.focus({ preventScroll: true });
    };
  }, [ref, lockScroll]);
}

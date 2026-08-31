"use client";

import { useEffect, useRef } from "react";

/**
 * Opens WhatsApp once, as soon as a link is available. There is no user gesture
 * at this point, so mobile navigates the tab and desktop falls back to it when
 * the popup blocker refuses the new tab.
 */
export function useWhatsAppHandoff(url: string | null | undefined) {
  const openedRef = useRef(false);

  useEffect(() => {
    if (!url) {
      return;
    }

    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const timer = window.setTimeout(() => {
      if (openedRef.current) {
        return;
      }

      openedRef.current = true;

      if (isMobile) {
        window.location.assign(url);
        return;
      }

      const opened = window.open(url, "_blank", "noopener,noreferrer");

      if (!opened) {
        window.location.assign(url);
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [url]);
}

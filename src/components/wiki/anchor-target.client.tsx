"use client";

import { useEffect } from "react";

/** What the reader does to scroll by themselves, after which the page no longer moves for them. */
const OWN_SCROLLING = ["wheel", "touchstart", "keydown", "pointerdown"] as const;

/**
 * Brings the element the address's anchor names (`#number-…`, `#character-…`, a section) into view and marks it, once
 * the page has arrived. The browser looks for the anchor while the page still shows its loading skeleton, so a link from
 * another application (Spexify's to a number) would otherwise stay at the top. Images above it may still be loading and
 * push it down: when they have, it is brought back, unless the reader has scrolled meanwhile.
 */
export function AnchorTarget() {
  useEffect(() => {
    let id: string;

    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return;
    }
    const element = id ? document.getElementById(id) : null;

    if (!element) {
      return;
    }
    let scrolled = false;
    const own = () => {
      scrolled = true;
    };
    const again = () => {
      if (!scrolled) {
        element.scrollIntoView?.({ block: "start" });
      }
    };

    element.scrollIntoView?.({ block: "start" });
    element.setAttribute("data-anchor-target", "");
    OWN_SCROLLING.forEach((type) => window.addEventListener(type, own, { passive: true }));
    if (document.readyState !== "complete") {
      window.addEventListener("load", again, { once: true });
    }
    return () => {
      OWN_SCROLLING.forEach((type) => window.removeEventListener(type, own));
      window.removeEventListener("load", again);
      element.removeAttribute("data-anchor-target");
    };
  }, []);

  return null;
}

"use client";

import Lenis from "lenis";
import { useEffect } from "react";

/** Smooth wheel scrolling. Links stop below the header, at the scroll padding of the page. Lenis turns itself off for visitors who prefer reduced motion. */
export function SmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({ lerp: 0.1, autoRaf: true, anchors: true });
    return () => lenis.destroy();
  }, []);
  return null;
}

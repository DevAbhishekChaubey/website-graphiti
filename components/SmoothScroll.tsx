"use client";

import { useEffect } from "react";
import Lenis from "lenis";

declare global {
  interface Window {
    __lenis?: Lenis;
  }
}

export default function SmoothScroll() {
  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduceMotion.matches) return;

    const lenis = new Lenis({
      autoRaf: true,
      smoothWheel: true,
      syncTouch: false, // keep native touch feel on mobile/tablet
      duration: 0.9,
      easing: (t: number) => 1 - Math.pow(1 - t, 3),
      wheelMultiplier: 1,
      touchMultiplier: 1,
      anchors: { offset: -90 },
      prevent: (node: HTMLElement) =>
        !!node.closest?.('.lead, .lead__box, .u-021, [data-lenis-prevent]'),
    });

    window.__lenis = lenis;

    // Handle direct/hash navigation after mount (static export / client nav).
    if (window.location.hash) {
      const target = window.location.hash;
      // Defer so layout/images settle.
      requestAnimationFrame(() => {
        try { lenis.scrollTo(target, { offset: -90, immediate: false }); } catch {}
      });
    }

    const onReduceChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        lenis.destroy();
        if (window.__lenis === lenis) delete window.__lenis;
      }
    };

    // Modal/background scroll lock compatibility.
    const stop = () => lenis.stop();
    const start = () => lenis.start();
    window.addEventListener("graphiti:lenis-stop", stop);
    window.addEventListener("graphiti:lenis-start", start);
    reduceMotion.addEventListener?.("change", onReduceChange);

    return () => {
      window.removeEventListener("graphiti:lenis-stop", stop);
      window.removeEventListener("graphiti:lenis-start", start);
      reduceMotion.removeEventListener?.("change", onReduceChange);
      lenis.destroy();
      if (window.__lenis === lenis) delete window.__lenis;
    };
  }, []);

  return null;
}

"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";

export default function SmoothScroll() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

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
        !!node.closest?.(".lead, .lead__box, .u-021, [data-lenis-prevent]"),
    });

    lenisRef.current = lenis;
    let rafId = 0;
    let destroyed = false;

    if (window.location.hash) {
      const target = window.location.hash;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        if (destroyed) return;
        try {
          lenis.scrollTo(target, { offset: -90, immediate: false });
        } catch {}
      });
    }

    const stop = () => {
      if (!destroyed) lenis.stop();
    };
    const start = () => {
      if (!destroyed) lenis.start();
    };

    const teardown = () => {
      if (destroyed) return;
      destroyed = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      window.removeEventListener("graphiti:lenis-stop", stop);
      window.removeEventListener("graphiti:lenis-start", start);
      reduceMotion.removeEventListener?.("change", onReduceChange);
      lenis.destroy();
      if (lenisRef.current === lenis) {
        lenisRef.current = null;
      }
    };

    const onReduceChange = (e: MediaQueryListEvent) => {
      if (e.matches) teardown();
    };

    window.addEventListener("graphiti:lenis-stop", stop);
    window.addEventListener("graphiti:lenis-start", start);
    reduceMotion.addEventListener?.("change", onReduceChange);

    return teardown;
  }, []);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (!window.location.hash) {
      lenis.scrollTo(0, { immediate: true });
    }
    lenis.resize();
  }, [pathname]);

  return null;
}

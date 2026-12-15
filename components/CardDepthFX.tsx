"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const CARD_SELECTOR = [
  ".u-006",
  ".card--tight",
  ".card-media",
  ".row-card",
  ".row-card--wrap",
  ".panel",
  ".u-042",
  ".u-044",
  ".u-046",
  ".u-066",
  ".u-090",
  ".u-097",
].join(",");

export default function CardDepthFX() {
  const pathname = usePathname();

  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reduceMotion.matches) return;

    const cleanups: Array<() => void> = [];
    const cards = Array.from(document.querySelectorAll<HTMLElement>(CARD_SELECTOR));

    for (const card of cards) {
      if (card.dataset.fxBound === "1") continue;
      card.dataset.fxBound = "1";
      card.classList.add("card-fx");

      // Capture resting shadow once before any hover transforms occur.
      const restingShadow = getComputedStyle(card).boxShadow;
      let frame = 0;
      let active = false;

      const reset = (immediate = false) => {
        if (frame) {
          window.cancelAnimationFrame(frame);
          frame = 0;
        }
        active = false;
        card.style.transition = immediate
          ? ""
          : "transform 260ms cubic-bezier(0.23,1,0.32,1), box-shadow 260ms cubic-bezier(0.23,1,0.32,1)";
        card.style.transform = "";
        card.style.boxShadow = "";
        card.style.willChange = "";
      };

      const onEnter = () => {
        active = true;
        card.style.transition =
          "transform 140ms cubic-bezier(0.23,1,0.32,1), box-shadow 140ms cubic-bezier(0.23,1,0.32,1)";
        card.style.willChange = "transform, box-shadow";
      };

      const onMove = (e: PointerEvent) => {
        if (!active || e.pointerType !== "mouse") return;
        if (frame) return;
        frame = window.requestAnimationFrame(() => {
          frame = 0;
          const r = card.getBoundingClientRect();
          if (!r.width || !r.height) return;
          const px = (e.clientX - r.left) / r.width;
          const py = (e.clientY - r.top) / r.height;
          const dx = (px - 0.5) * 2;
          const dy = (py - 0.5) * 2;
          const rotateY = dx * 2.5;
          const rotateX = -dy * 2.5;
          const shadowX = dx * 8;
          const shadowY = 12 + dy * 6;
          const liftShadow = `${shadowX.toFixed(1)}px ${shadowY.toFixed(1)}px 26px -10px rgba(42,27,29,0.20)`;
          const base = restingShadow && restingShadow !== "none" ? restingShadow + ", " : "";
          card.style.transition = "transform 90ms linear, box-shadow 90ms linear";
          card.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translate3d(0,-2px,0)`;
          card.style.boxShadow = `${base}${liftShadow}`;
        });
      };

      const onLeave = () => reset(false);
      const onPointerDown = () => reset(false);

      card.addEventListener("pointerenter", onEnter);
      card.addEventListener("pointermove", onMove);
      card.addEventListener("pointerleave", onLeave);
      card.addEventListener("pointerdown", onPointerDown);

      cleanups.push(() => {
        card.removeEventListener("pointerenter", onEnter);
        card.removeEventListener("pointermove", onMove);
        card.removeEventListener("pointerleave", onLeave);
        card.removeEventListener("pointerdown", onPointerDown);
        reset(true);
        card.style.transition = "";
        card.classList.remove("card-fx");
        delete card.dataset.fxBound;
      });
    }

    const teardownAll = () => {
      while (cleanups.length > 0) {
        cleanups.pop()?.();
      }
      reduceMotion.removeEventListener?.("change", onReduceChange);
    };

    const onReduceChange = (e: MediaQueryListEvent) => {
      if (e.matches) teardownAll();
    };

    reduceMotion.addEventListener?.("change", onReduceChange);

    return teardownAll;
  }, [pathname]);

  return null;
}

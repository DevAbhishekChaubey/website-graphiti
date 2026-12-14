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

      let frame = 0;
      let active = false;
      let baseShadow = "";

      const reset = () => {
        if (frame) {
          window.cancelAnimationFrame(frame);
          frame = 0;
        }
        active = false;
        card.style.transition = "transform 260ms cubic-bezier(0.23,1,0.32,1), box-shadow 260ms cubic-bezier(0.23,1,0.32,1)";
        card.style.transform = "";
        card.style.boxShadow = "";
        card.style.willChange = "";
      };

      const onEnter = () => {
        active = true;
        baseShadow = getComputedStyle(card).boxShadow;
        card.style.transition = "transform 140ms cubic-bezier(0.23,1,0.32,1), box-shadow 140ms cubic-bezier(0.23,1,0.32,1)";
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
          const base = baseShadow && baseShadow !== "none" ? baseShadow + ", " : "";
          card.style.transition = "transform 90ms linear, box-shadow 90ms linear";
          card.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translate3d(0,-2px,0)`;
          card.style.boxShadow = `${base}${liftShadow}`;
        });
      };

      const onLeave = () => reset();
      const onPointerDown = () => reset(); // avoid sticky state on touch-emulation edge cases

      card.addEventListener("pointerenter", onEnter);
      card.addEventListener("pointermove", onMove);
      card.addEventListener("pointerleave", onLeave);
      card.addEventListener("pointerdown", onPointerDown);

      cleanups.push(() => {
        card.removeEventListener("pointerenter", onEnter);
        card.removeEventListener("pointermove", onMove);
        card.removeEventListener("pointerleave", onLeave);
        card.removeEventListener("pointerdown", onPointerDown);
        reset();
        card.classList.remove("card-fx");
        delete card.dataset.fxBound;
      });
    }

    return () => {
      for (const fn of cleanups) fn();
    };
  }, [pathname]);

  return null;
}

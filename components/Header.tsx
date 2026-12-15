"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const navItems = [
  { href: "/qual-at-scale/", label: "Qual at scale", nav: "qual" },
  { href: "/mmm/", label: "MMM", nav: "mmm" },
  { href: "/multimodal-research/", label: "Multimodal research", nav: "multimodal" },
  { href: "/footfall-tracking/", label: "Footfall tracking", nav: "footfall" },
  { href: "/about/", label: "About us", nav: "about" },
];

export default function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    function onResize() {
      if (window.innerWidth > 960) setOpen(false);
    }
    function onPointerDown(e: PointerEvent) {
      const header = headerRef.current;
      if (header && e.target instanceof Node && !header.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    if (open) {
      document.addEventListener("pointerdown", onPointerDown);
    }
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <header ref={headerRef} className={`site-header${open ? " is-menu-open" : ""}`}>
      <Link className="site-header__logo" href="/" aria-label="Graphiti Research Technologies, home">
        <img src="/assets/img/graphiti-logo.png" alt="Graphiti Research Technologies" height={32} />
      </Link>
      <button
        className="site-nav__toggle"
        type="button"
        aria-expanded={open ? "true" : "false"}
        aria-controls="site-nav"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="site-nav__toggle-icon" aria-hidden="true"><span></span><span></span><span></span></span>
        <span className="site-nav__toggle-text">Menu</span>
      </button>
      <nav className="site-nav" id="site-nav" aria-label="Main">
        {navItems.map((item) => {
          const active = pathname === item.href || pathname === item.href.slice(0, -1);
          return (
            <Link
              key={item.nav}
              href={item.href}
              data-nav={item.nav}
              aria-current={active ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}

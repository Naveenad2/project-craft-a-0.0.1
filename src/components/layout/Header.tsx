"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import { clinic, nav } from "@/content/clinic";

export function Header() {
  const pathname = usePathname();
  const header = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  // Take the text colour from whichever section is under the header.
  useEffect(() => {
    const node = header.current;
    if (!node) return;
    let last = window.scrollY;
    let frame = 0;
    const read = () => {
      frame = 0;
      const y = window.scrollY;
      const line = 40;
      let tone = "dark";
      for (const section of document.querySelectorAll<HTMLElement>("[data-tone]")) {
        if (section === node || !section.offsetParent) continue;
        const box = section.getBoundingClientRect();
        if (box.top <= line && box.bottom > line) tone = section.dataset.tone ?? tone;
      }
      node.dataset.tone = tone;
      node.toggleAttribute("data-moved", y > 24);
      const travelled = y - last;
      if (y < 120 || travelled < -6) node.removeAttribute("data-away");
      else if (travelled > 6) node.setAttribute("data-away", "");
      if (Math.abs(travelled) > 6) last = y;
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    const settle = window.setTimeout(read, 300);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settle);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [pathname]);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open && !node.open) {
      node.showModal();
      window.__lenis?.stop();
    } else if (!open && node.open) {
      node.close();
    }
    if (!open) window.__lenis?.start();
  }, [open]);

  useLayoutEffect(() => () => dialog.current?.close(), []);

  const close = () => setOpen(false);
  return (
    <header ref={header} className="site-header" data-tone="dark">
      <div className="wrap relative flex h-[var(--header)] items-center justify-between gap-4 sm:gap-8 lg:gap-6 xl:gap-8">
        <Link href="/" aria-label="Craft Aesthetic Labs, home" className="shrink-0 py-2">
          <Logo className="h-[clamp(22px,8vw,34px)] w-auto sm:h-[38px]" />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-[clamp(1.1rem,min(2.4vw,4.6vw-1.75rem),2.6rem)] whitespace-nowrap lg:flex">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="nav-link" aria-current={pathname.startsWith(item.href) ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <HeaderCta />
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={open}
            className="grid size-12 shrink-0 place-items-center rounded-full border border-current/35 lg:hidden"
          >
            <span className="sr">Open menu</span>
            <svg width="20" height="10" viewBox="0 0 20 10" stroke="currentColor" strokeWidth="1.4" aria-hidden>
              <path d="M0 1h20M0 9h20" />
            </svg>
          </button>
        </div>
      </div>

      <dialog ref={dialog} onClose={close} onCancel={close} className="menu" aria-label="Menu">
        <div className="flex h-full flex-col overflow-y-auto overscroll-contain" data-lenis-prevent>
          <div className="wrap flex h-[var(--header)] shrink-0 items-center justify-between">
            <Logo className="h-[clamp(22px,8vw,34px)] w-auto" />
            <button type="button" onClick={close} className="grid size-12 place-items-center rounded-full border border-white/35" autoFocus>
              <span className="sr">Close menu</span>
              <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.4" aria-hidden>
                <path d="m2 2 12 12M14 2 2 14" />
              </svg>
            </button>
          </div>
          <nav aria-label="Menu" className="wrap flex grow flex-col justify-center py-6">
            {[{ href: "/", label: "Home" }, ...nav].map((item, i) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={close}
                className="menu-link"
                style={{ animationDelay: `${90 + i * 55}ms` }}
                aria-current={(item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)) ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="wrap flex flex-wrap items-end justify-between gap-6 pb-8">
            <address className="t-small not-italic text-white/75">
              {clinic.address.lines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
            <a href={`tel:${clinic.phone.dial}`} className="t-h3">
              {clinic.phone.display}
            </a>
          </div>
        </div>
      </dialog>
    </header>
  );
}

function HeaderCta() {
  return (
    <Button href="/contact#book" className="hidden! min-[700px]:inline-flex!">
      Book a consultation
    </Button>
  );
}

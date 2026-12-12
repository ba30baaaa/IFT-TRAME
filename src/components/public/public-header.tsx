"use client";

import { useRef, useState } from "react";
import Link from "next/link";

const links = [
  { href: "#agenda", label: "Agenda" },
  { href: "#espaces", label: "Espaces" },
  { href: "#infos", label: "Infos pratiques" },
];

export function PublicHeader() {
  const [isOpen, setIsOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  return (
    <header className="sticky top-0 z-50 border-b border-[#0E0E0E] bg-[#F4F3EF] pt-[env(safe-area-inset-top)]"
      onKeyDown={(event) => {
        if (event.key === "Escape" && isOpen) {
          setIsOpen(false);
          menuButton.current?.focus();
        }
      }}>
      <div className="public-container flex h-14 items-center justify-between gap-6 md:h-[68px]">
        <Link href="/" aria-label="Institut français du Togo — Accueil" className="inline-flex min-h-11 items-center gap-3 active:opacity-70">
          <span aria-hidden="true" className="flex h-7 gap-0.5">
            <span className="w-1 bg-[#000091]" />
            <span className="w-1 border border-[#0E0E0E]/15 bg-white" />
            <span className="w-1 bg-[#E1000F]" />
          </span>
          <span translate="no" className="font-display text-3xl font-normal tracking-tight text-[#0E0E0E] md:text-4xl">IFT</span>
        </Link>
        <nav aria-label="Navigation principale" className="hidden md:flex">
          <ul className="flex items-center gap-7 lg:gap-12">
            {links.map((link) => (
              <li key={link.href}><a className="inline-flex min-h-11 items-center font-mono-ui text-xs font-medium tracking-[0.14em] uppercase underline-offset-4 hover:underline active:opacity-70" href={link.href}>{link.label}</a></li>
            ))}
          </ul>
        </nav>
        <button ref={menuButton} type="button" aria-expanded={isOpen} aria-controls={isOpen ? "navigation-mobile" : undefined}
          onClick={() => setIsOpen((prev) => !prev)}
          className="relative z-50 min-h-11 min-w-20 touch-manipulation cursor-pointer rounded-none bg-[#0E0E0E] px-4 py-1.5 font-mono-ui text-xs font-bold tracking-wider text-[#F4F3EF] active:bg-[#1E4D6B] md:hidden">
          {isOpen ? "Fermer" : "Menu"}
        </button>
      </div>
      {isOpen && <nav id="navigation-mobile" aria-label="Navigation mobile" className="absolute top-full right-0 left-0 z-50 border-b border-[#0E0E0E] bg-[#C6D8FF] md:hidden">
        <ul className="flex flex-col items-center justify-center gap-2.5 px-4 py-7">{links.map((link) => (
          <li key={link.href}>
            <a href={link.href} onClick={() => setIsOpen(false)} className="flex min-h-11 items-center justify-center font-display text-2xl tracking-wide text-[#0E0E0E] uppercase underline-offset-4 hover:underline active:opacity-70">{link.label}</a>
          </li>
        ))}</ul>
      </nav>}
    </header>
  );
}

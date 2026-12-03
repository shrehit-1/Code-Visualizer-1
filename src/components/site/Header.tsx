"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe, Menu, X } from "lucide-react";
import clsx from "clsx";
import { Logo } from "./Logo";

const NAV = [
  { href: "/visualize", label: "Visualizer" },
  { href: "/docs", label: "Docs" },
  { href: "/articles", label: "Articles" },
  { href: "/pricing", label: "Pricing" },
];

const LOCALES = [
  { id: "EN", label: "English", ready: true },
  { id: "ES", label: "Español", ready: false },
  { id: "DE", label: "Deutsch", ready: false },
  { id: "JA", label: "日本語", ready: false },
];

function LocaleSwitcher() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="btn btn-ghost !px-2.5 !py-1.5 text-xs"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Language"
      >
        <Globe size={14} /> EN <ChevronDown size={12} />
      </button>
      {open && (
        <div className="glass absolute right-0 mt-2 w-44 rounded-xl p-1.5 shadow-2xl z-50 sv-fade" role="listbox">
          {LOCALES.map((l) => (
            <button
              key={l.id}
              disabled={!l.ready}
              onClick={() => setOpen(false)}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-left hover:bg-white/5 disabled:opacity-45 disabled:hover:bg-transparent"
            >
              <span>
                <span className="font-mono text-xs text-mute mr-2">{l.id}</span>
                {l.label}
              </span>
              {l.ready ? <Check size={14} className="text-coral" /> : <span className="text-[10px] text-dim">soon</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [path]);
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-ink/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-6 px-4 sm:px-6">
        <Logo />
        <nav className="hidden md:flex items-center gap-1" aria-label="Main">
          {NAV.map((n) => {
            const active = path === n.href || path.startsWith(n.href + "/");
            return (
              <Link
                key={n.href}
                href={n.href}
                className={clsx(
                  "relative rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active ? "text-white" : "text-mute hover:text-white",
                )}
              >
                {n.label}
                {active && <span className="absolute inset-x-3 -bottom-[13px] h-[2px] rounded-full bg-coral" />}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto hidden md:flex items-center gap-2">
          <LocaleSwitcher />
          <Link href="/login" className="btn btn-primary !py-2">
            Login
          </Link>
        </div>
        <button className="icon-btn ml-auto md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu">
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {open && (
        <div className="md:hidden border-t border-line bg-ink/95 px-4 pb-4 pt-2 sv-fade">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="block rounded-lg px-3 py-3 text-base font-medium text-mute hover:bg-white/5 hover:text-white">
              {n.label}
            </Link>
          ))}
          <div className="mt-3 flex items-center gap-2">
            <LocaleSwitcher />
            <Link href="/login" className="btn btn-primary flex-1">
              Login
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

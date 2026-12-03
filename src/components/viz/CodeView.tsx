"use client";
import { useEffect, useMemo, useRef } from "react";
import clsx from "clsx";
import type { Language } from "@/lib/engine/types";
import { tokenize } from "@/lib/highlight";

export function CodeView({
  code,
  lang,
  line,
  prevLine,
  errorLine,
  className,
}: {
  code: string;
  lang: Language;
  line?: number;
  prevLine?: number;
  errorLine?: number;
  className?: string;
}) {
  const lines = useMemo(() => tokenize(code, lang), [code, lang]);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || !line) return;
    const row = el.querySelector<HTMLElement>(`[data-line="${line}"]`);
    if (!row) return;
    const top = row.offsetTop;
    if (top < el.scrollTop + 24 || top > el.scrollTop + el.clientHeight - 48) {
      el.scrollTo({ top: Math.max(0, top - el.clientHeight / 3), behavior: "smooth" });
    }
  }, [line]);
  return (
    <div ref={box} className={clsx("relative overflow-auto scrollbar-thin font-mono text-[13px] leading-[1.7]", className)}>
      <div className="min-w-max py-3">
        {lines.map((toks, i) => {
          const n = i + 1;
          const active = n === line;
          const was = n === prevLine && !active;
          const err = n === errorLine;
          return (
            <div
              key={i}
              data-line={n}
              className={clsx(
                "relative flex pr-6 transition-colors duration-200",
                active && !err && "bg-coral/[0.13]",
                err && "bg-red-500/15",
                was && "bg-violet/[0.07]",
              )}
            >
              <span
                className={clsx(
                  "absolute left-0 top-0 bottom-0 w-[3px] rounded-r transition-opacity",
                  err ? "bg-red-400 opacity-100" : active ? "bg-coral opacity-100" : was ? "bg-violet/60 opacity-100" : "opacity-0",
                )}
              />
              <span className={clsx("w-12 shrink-0 select-none pr-4 text-right", active ? "text-coral font-semibold" : "text-dim/70")}>
                {active ? "▸" : ""}
                {n}
              </span>
              <span className="whitespace-pre">
                {toks.length === 0 ? " " : toks.map((t, j) => (t.t === "ws" || t.t === "id" ? <span key={j}>{t.v}</span> : <span key={j} className={`tok-${t.t}`}>{t.v}</span>))}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

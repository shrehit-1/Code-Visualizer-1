"use client";
import { useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { ArrowUpRight, Loader2 } from "lucide-react";
import { FEATURED } from "@/lib/examples";
import { LANGUAGES, type Language } from "@/lib/engine/types";
import { useTrace } from "@/lib/useTrace";
import { Player } from "@/components/viz/Player";

export function HomeDemo() {
  const [exId, setExId] = useState(FEATURED[0].id);
  const [lang, setLang] = useState<Language>("javascript");
  const ex = FEATURED.find((e) => e.id === exId)!;
  const { trace, status, error } = useTrace(lang, ex.code[lang]);

  return (
    <div>
      {/* example picker */}
      <div className="-mx-4 overflow-x-auto px-4 pb-1 scrollbar-thin sm:mx-0 sm:px-0" role="tablist" aria-label="Examples">
        <div className="flex min-w-max gap-1.5 rounded-2xl border border-line bg-card/60 p-1.5">
          {FEATURED.map((e) => {
            const active = e.id === exId;
            return (
              <button
                key={e.id}
                role="tab"
                aria-selected={active}
                onClick={() => setExId(e.id)}
                className={clsx(
                  "group flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-all",
                  active ? "bg-coral text-white shadow-[0_8px_24px_-10px_rgba(255,107,74,.9)]" : "text-mute hover:bg-white/5 hover:text-white",
                )}
              >
                <span className={clsx("font-mono text-[11px]", active ? "text-white/80" : "text-dim group-hover:text-mute")}>
                  {String(e.featured).padStart(2, "0")}
                </span>
                {e.title}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <p className="max-w-2xl text-sm text-mute">{ex.description}</p>
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <div className="flex rounded-xl border border-line bg-card/60 p-1">
            {LANGUAGES.map((l) => (
              <button
                key={l.id}
                onClick={() => setLang(l.id)}
                className={clsx(
                  "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                  lang === l.id ? "bg-white/10 text-white" : "text-dim hover:text-white",
                )}
              >
                {l.label}
                {l.beta && <sup className="ml-0.5 text-[8px] text-amber">β</sup>}
              </button>
            ))}
          </div>
          <Link href={`/visualize?example=${ex.id}&lang=${lang}`} className="btn btn-ghost !py-1.5 text-xs">
            Open in Visualizer <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>

      <div className="relative mt-4">
        {trace && <Player trace={trace} keyboard />}
        {!trace && !error && <div className="glass h-[560px] animate-pulse rounded-2xl" />}
        {(status || error) && (
          <div className="absolute inset-x-0 top-24 z-10 mx-auto w-fit">
            <div className="glass flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm shadow-2xl">
              {error ? <span className="text-red-300">{error}</span> : <><Loader2 size={15} className="animate-spin text-coral" /> {status}</>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

"use client";
import Link from "next/link";
import { Loader2, ArrowUpRight } from "lucide-react";
import { compressToEncodedURIComponent } from "lz-string";
import type { Language } from "@/lib/engine/types";
import { exampleById } from "@/lib/examples";
import { useTrace } from "@/lib/useTrace";
import { Player } from "./Player";
import { CodeView } from "./CodeView";

const SHORT: Record<Language, string> = { javascript: "js", python: "py", cpp: "cpp", java: "java" };

/** A compact, self-running visualizer that sits inside docs and articles. */
export function Embed({
  example,
  code,
  lang = "javascript",
  step = 0,
  atLine,
  nth = 1,
  caption,
}: {
  example?: string;
  code?: string;
  lang?: Language;
  step?: number;
  /** open at the nth time this line is about to run (more robust than a raw step index) */
  atLine?: number;
  nth?: number;
  caption?: string;
}) {
  const src = code ?? exampleById(example ?? "")?.code[lang] ?? "";
  const { trace, status, error } = useTrace(lang, src);
  let start = step;
  if (trace && atLine) {
    let seen = 0;
    const idx = trace.steps.findIndex((st) => st.event === "step" && st.line === atLine && ++seen === nth);
    if (idx >= 0) start = idx;
  }
  const href = `/visualize?lang=${SHORT[lang]}&c=${compressToEncodedURIComponent(src)}`;
  return (
    <figure className="not-prose my-8 rounded-[20px] border border-line bg-ink-2/60 p-2.5 sm:p-3">
      {trace ? (
        <Player trace={trace} initialStep={start} variant="embed" />
      ) : (
        <div className="flex h-72 items-center justify-center gap-2 text-sm text-mute">
          {error ? <span className="text-red-300">{error}</span> : <><Loader2 size={16} className="animate-spin text-coral" /> {status || "Preparing…"}</>}
        </div>
      )}
      <figcaption className="flex flex-wrap items-center gap-2 px-2 pb-1 pt-3 text-sm text-mute">
        {caption && <span>{caption}</span>}
        <Link href={href} className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-coral hover:underline">
          Open in Visualizer <ArrowUpRight size={13} />
        </Link>
      </figcaption>
    </figure>
  );
}

export function CodeBlock({ code, lang = "javascript" }: { code: string; lang?: Language }) {
  return (
    <div className="not-prose my-5 overflow-hidden rounded-2xl border border-line bg-ink-2/80">
      <CodeView code={code} lang={lang} />
    </div>
  );
}

import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Clock } from "lucide-react";
import { ARTICLES } from "@/content/articles";

export const metadata: Metadata = { title: "Articles", description: "Reading with running code: articles where every example can be stepped through in place." };

const fmt = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export default function ArticlesPage() {
  const [lead, ...rest] = ARTICLES;
  return (
    <div className="mx-auto max-w-[1180px] px-4 pt-12 sm:px-6">
      <p className="text-sm font-semibold text-coral">Articles</p>
      <h1 className="mt-2 text-4xl font-bold sm:text-5xl">Read it. Then run it.</h1>
      <p className="mt-3 max-w-2xl text-mute">Short pieces on algorithms and data structures where every code sample is a live, steppable visualization sitting right in the text.</p>

      <Link href={`/articles/${lead.slug}`} className="card group mt-10 grid overflow-hidden transition-all hover:border-coral/50 md:grid-cols-[1.1fr_1fr]">
        <div className="relative min-h-[220px] overflow-hidden bg-gradient-to-br from-violet/30 via-ink-2 to-coral/20 p-8">
          <div className="absolute inset-0 opacity-60 [background-image:radial-gradient(rgba(255,255,255,.08)_1px,transparent_1px)] [background-size:18px_18px]" />
          <div className="relative flex h-full flex-col justify-end gap-2 font-mono text-sm">
            {["countdown(3)", "countdown(2)", "countdown(1)", "countdown(0)"].map((f, i) => (
              <span key={f} className="w-fit rounded-xl border border-line-2 bg-card/80 px-3 py-2 backdrop-blur" style={{ marginLeft: i * 22, borderColor: i === 3 ? "#FF6B4A" : undefined }}>
                {f}
              </span>
            ))}
          </div>
        </div>
        <div className="flex flex-col p-8">
          <span className="w-fit rounded-md bg-violet/15 px-2 py-0.5 text-xs font-semibold text-[#cfc3ff]">{lead.tag}</span>
          <h2 className="mt-4 text-2xl font-bold group-hover:text-coral-2">{lead.title}</h2>
          <p className="mt-3 flex-1 text-mute">{lead.excerpt}</p>
          <span className="mt-6 flex items-center gap-3 text-xs text-dim">
            {fmt(lead.date)} <Clock size={12} /> {lead.minutes} min read
          </span>
        </div>
      </Link>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {rest.map((a) => (
          <Link key={a.slug} href={`/articles/${a.slug}`} className="card group flex flex-col p-7 transition-all hover:-translate-y-0.5 hover:border-coral/50">
            <span className="w-fit rounded-md bg-cyan/10 px-2 py-0.5 text-xs font-semibold text-cyan">{a.tag}</span>
            <h2 className="mt-4 text-xl font-bold group-hover:text-coral-2">{a.title}</h2>
            <p className="mt-2 flex-1 text-sm text-mute">{a.excerpt}</p>
            <span className="mt-6 flex items-center gap-3 text-xs text-dim">
              {fmt(a.date)} <Clock size={12} /> {a.minutes} min read
              <ArrowRight size={14} className="ml-auto text-coral transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

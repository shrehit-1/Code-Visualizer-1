import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { DOC_GROUPS } from "@/content/docs";
import { DocsShell } from "@/components/docs/DocsShell";

export const metadata: Metadata = { title: "Docs", description: "Guides for the StepViz visualizer: data structures, languages, sharing and shortcuts." };

export default function DocsIndex() {
  return (
    <DocsShell>
      <p className="text-sm font-semibold text-coral">Documentation</p>
      <h1 className="mt-2 text-4xl font-bold">Learn StepViz</h1>
      <p className="mt-3 max-w-2xl text-mute">Short guides that show how each diagram is built, what every language supports, and how to get the most out of playback.</p>
      <div className="mt-10 space-y-10">
        {DOC_GROUPS.map((g) => (
          <section key={g.title}>
            <h2 className="text-xl font-semibold">{g.title}</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {g.docs.map((d) => (
                <Link key={d.slug} href={`/docs/${d.slug}`} className="card group p-5 transition-all hover:-translate-y-0.5 hover:border-coral/50">
                  <h3 className="font-semibold">{d.title}</h3>
                  <p className="mt-1.5 text-sm text-mute">{d.summary}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-coral">
                    Read <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </DocsShell>
  );
}

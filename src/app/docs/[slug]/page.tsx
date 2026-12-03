import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ALL_DOCS, docBySlug } from "@/content/docs";
import { DocsShell } from "@/components/docs/DocsShell";

export function generateStaticParams() {
  return ALL_DOCS.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const d = docBySlug((await params).slug);
  return d ? { title: `${d.title} – Docs`, description: d.summary } : {};
}

export default async function DocPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doc = docBySlug(slug);
  if (!doc) notFound();
  const idx = ALL_DOCS.findIndex((d) => d.slug === slug);
  const prev = ALL_DOCS[idx - 1];
  const next = ALL_DOCS[idx + 1];
  return (
    <DocsShell active={slug}>
      <article className="max-w-3xl">
        <p className="text-sm font-semibold text-coral">{doc.group}</p>
        <h1 className="mt-2 text-4xl font-bold">{doc.title}</h1>
        <p className="mt-3 text-lg text-mute">{doc.summary}</p>
        <div className="prose-sv mt-8">{doc.body()}</div>
        <div className="mt-14 grid gap-3 border-t border-line pt-6 sm:grid-cols-2">
          {prev ? (
            <Link href={`/docs/${prev.slug}`} className="card p-4 hover:border-coral/50">
              <span className="flex items-center gap-1 text-xs text-dim"><ArrowLeft size={12} /> Previous</span>
              <span className="mt-1 block font-medium">{prev.title}</span>
            </Link>
          ) : <span />}
          {next && (
            <Link href={`/docs/${next.slug}`} className="card p-4 text-right hover:border-coral/50">
              <span className="flex items-center justify-end gap-1 text-xs text-dim">Next <ArrowRight size={12} /></span>
              <span className="mt-1 block font-medium">{next.title}</span>
            </Link>
          )}
        </div>
      </article>
    </DocsShell>
  );
}

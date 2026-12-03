import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, Clock } from "lucide-react";
import { ARTICLES, articleBySlug } from "@/content/articles";

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = articleBySlug((await params).slug);
  return a ? { title: a.title, description: a.excerpt } : {};
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const a = articleBySlug((await params).slug);
  if (!a) notFound();
  const others = ARTICLES.filter((x) => x.slug !== a.slug);
  return (
    <div className="mx-auto max-w-[920px] px-4 pt-10 sm:px-6">
      <Link href="/articles" className="inline-flex items-center gap-1.5 text-sm text-mute hover:text-white">
        <ArrowLeft size={15} /> All articles
      </Link>
      <header className="mt-6">
        <span className="rounded-md bg-violet/15 px-2 py-0.5 text-xs font-semibold text-[#cfc3ff]">{a.tag}</span>
        <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-[2.6rem]">{a.title}</h1>
        <p className="mt-4 text-lg text-mute">{a.excerpt}</p>
        <p className="mt-4 flex items-center gap-2 text-xs text-dim">
          {new Date(a.date + "T00:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })} · <Clock size={12} /> {a.minutes} min read
        </p>
      </header>
      <article className="prose-sv mt-8">{a.body()}</article>
      <aside className="mt-16 border-t border-line pt-8">
        <h3 className="text-sm font-semibold text-mute">Keep reading</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {others.map((o) => (
            <Link key={o.slug} href={`/articles/${o.slug}`} className="card p-5 hover:border-coral/50">
              <span className="text-xs text-cyan">{o.tag}</span>
              <span className="mt-1 block font-semibold">{o.title}</span>
            </Link>
          ))}
        </div>
      </aside>
    </div>
  );
}

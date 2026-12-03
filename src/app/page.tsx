import Link from "next/link";
import { ArrowRight, BookOpen, Code2, Sparkles } from "lucide-react";
import { HomeDemo } from "@/components/home/HomeDemo";

const LINKS = [
  { href: "/visualize?examples=1", icon: Sparkles, title: "Try an example", body: "Ten classic programs in four languages, ready to step through." },
  { href: "/visualize", icon: Code2, title: "Start writing code", body: "Paste your own JavaScript, Python, C/C++ or Java and press Run." },
  { href: "/docs/getting-started", icon: BookOpen, title: "Read the guide", body: "Learn the controls, the diagrams and the keyboard shortcuts." },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
      <section className="pt-8 sm:pt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card/60 px-3 py-1 text-xs text-mute">
              <span className="h-1.5 w-1.5 rounded-full bg-mint shadow-[0_0_8px] shadow-mint" /> Runs in your browser · JS · Python · C/C++ · Java β
            </span>
            <h1 className="mt-4 max-w-3xl text-[2.1rem] font-bold leading-[1.05] sm:text-5xl">
              Watch your code run, <span className="bg-gradient-to-r from-coral via-[#ff8f6b] to-violet bg-clip-text text-transparent">one step at a time.</span>
            </h1>
          </div>
          <p className="max-w-sm text-sm text-mute sm:text-[15px]">
            Pick an example below and press <span className="font-semibold text-white">Auto Play</span>, or use <kbd className="rounded border border-line-2 bg-card px-1.5 font-mono text-xs">←</kbd>{" "}
            <kbd className="rounded border border-line-2 bg-card px-1.5 font-mono text-xs">→</kbd> to step.
          </p>
        </div>
        <div className="mt-7">
          <HomeDemo />
        </div>
      </section>

      <section className="mt-20 grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:items-start">
        <div>
          <h2 className="text-3xl font-bold">See what the computer sees.</h2>
          <p className="mt-4 leading-relaxed text-mute">
            StepViz records a snapshot before every line runs: which line is next, every variable in every call frame, and the shape of each data structure. Arrays become grids, linked lists become chains,
            trees and graphs become node diagrams, and return values travel back down the call stack so recursion finally makes sense.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {LINKS.map(({ href, icon: Icon, title, body }) => (
            <Link key={href} href={href} className="card group flex flex-col p-5 transition-all hover:-translate-y-0.5 hover:border-coral/50">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-coral/25 to-violet/25 text-coral">
                <Icon size={19} />
              </span>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-1.5 flex-1 text-sm text-mute">{body}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-coral">
                Go <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

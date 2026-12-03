import Link from "next/link";
import type { Metadata } from "next";
import clsx from "clsx";
import { Check, Minus } from "lucide-react";

export const metadata: Metadata = { title: "Pricing", description: "StepViz plans: Free, Basic and Pro. Every plan gets the same 10,000-step limit." };

const PLANS = [
  {
    name: "Free",
    price: 0,
    runs: 5,
    blurb: "For trying StepViz and the occasional homework question.",
    cta: "Start for free",
    features: ["5 runs per day", "All four languages", "Every example in the library", "Share links & screenshots", "10,000 steps per run"],
  },
  {
    name: "Basic",
    price: 5,
    runs: 500,
    blurb: "For students who visualize code every day.",
    cta: "Choose Basic",
    featured: true,
    features: ["500 runs per day", "All four languages", "Synced history across devices", "Share links & screenshots", "10,000 steps per run"],
  },
  {
    name: "Pro",
    price: 10,
    runs: 1000,
    blurb: "For teachers, tutors and content creators.",
    cta: "Choose Pro",
    features: ["1,000 runs per day", "All four languages", "Synced history across devices", "Embed visualizations in your site", "10,000 steps per run", "Priority support"],
  },
];

const ROWS: [string, (string | boolean)[]][] = [
  ["Runs per day", ["5", "500", "1,000"]],
  ["Steps per run", ["10,000", "10,000", "10,000"]],
  ["Result size per run", ["256 MB", "256 MB", "256 MB"]],
  ["JavaScript, Python, C/C++", [true, true, true]],
  ["Java (Beta)", [true, true, true]],
  ["Share links & screenshots", [true, true, true]],
  ["History synced across devices", [false, true, true]],
  ["Embeds for your site", [false, false, true]],
  ["Priority support", [false, false, true]],
];

const FAQ = [
  ["What counts as a run?", "Each time you press Run Code (or open a share link that runs code) counts as one run. Stepping, scrubbing and replaying a result you already have is free and unlimited."],
  ["Why is the step limit the same on every plan?", "10,000 steps is enough for every teaching-sized program, and keeping it fixed means a shared result looks the same for everyone who opens it."],
  ["Where does my code run?", "In your browser. JavaScript, C/C++ and Java run on the StepViz engine; Python runs on CPython compiled to WebAssembly. Your code is not sent to a server."],
  ["Can I cancel anytime?", "Yes. Plans are month-to-month. If you cancel you keep your plan until the end of the billing period, then drop back to Free."],
];

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-[1180px] px-4 pt-12 sm:px-6">
      <div className="text-center">
        <p className="text-sm font-semibold text-coral">Pricing</p>
        <h1 className="mt-2 text-4xl font-bold sm:text-5xl">Simple plans, same great steps.</h1>
        <p className="mx-auto mt-4 max-w-xl text-mute">Every plan includes all languages and the full 10,000-step limit. Pick the number of runs you need each day.</p>
      </div>

      <div className="mt-12 grid gap-5 lg:grid-cols-3">
        {PLANS.map((p) => (
          <div
            key={p.name}
            className={clsx(
              "relative flex flex-col rounded-[20px] border p-7",
              p.featured ? "border-coral/60 bg-gradient-to-b from-coral/10 via-card to-card shadow-[0_30px_80px_-40px_rgba(255,107,74,.7)]" : "border-line bg-card",
            )}
          >
            {p.featured && <span className="absolute -top-3 left-7 rounded-full bg-coral px-3 py-1 text-xs font-semibold text-white">Most popular</span>}
            <h2 className="text-lg font-semibold">{p.name}</h2>
            <p className="mt-1 text-sm text-mute">{p.blurb}</p>
            <p className="mt-6 flex items-end gap-1">
              <span className="font-display text-5xl font-bold">${p.price}</span>
              <span className="mb-1.5 text-sm text-mute">/ month</span>
            </p>
            <p className="mt-2 text-sm">
              <span className="font-semibold text-white">{p.runs.toLocaleString()} runs</span> <span className="text-mute">per day</span>
            </p>
            <Link href={`/login?plan=${p.name.toLowerCase()}`} className={clsx("btn mt-7 w-full !py-3", p.featured ? "btn-primary" : "btn-ghost")}>
              {p.cta}
            </Link>
            <ul className="mt-7 space-y-3 text-sm">
              {p.features.map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-[#d3d8ef]">
                  <Check size={16} className="mt-0.5 shrink-0 text-coral" /> {f}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-16 overflow-x-auto rounded-[20px] border border-line">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-card">
            <tr>
              <th className="p-4 text-left font-semibold">Compare plans</th>
              {PLANS.map((p) => (
                <th key={p.name} className={clsx("p-4 text-center font-semibold", p.featured && "text-coral")}>
                  {p.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([label, vals]) => (
              <tr key={label} className="border-t border-line">
                <td className="p-4 text-mute">{label}</td>
                {vals.map((v, i) => (
                  <td key={i} className="p-4 text-center">
                    {v === true ? <Check size={16} className="mx-auto text-mint" /> : v === false ? <Minus size={16} className="mx-auto text-dim" /> : <span className="font-mono">{v}</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-16 grid gap-10 lg:grid-cols-[1fr_2fr]">
        <h2 className="text-2xl font-bold">Questions</h2>
        <div className="divide-y divide-line border-y border-line">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between font-medium">
                {q}
                <span className="text-coral transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-mute">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}

import Link from "next/link";
import { Logo } from "./Logo";

const COLS = [
  { title: "Product", links: [["Visualizer", "/visualize"], ["Examples", "/visualize?examples=1"], ["Pricing", "/pricing"]] },
  { title: "Learn", links: [["Getting started", "/docs/getting-started"], ["Data structures", "/docs/arrays"], ["Articles", "/articles"]] },
  { title: "Languages", links: [["JavaScript", "/docs/javascript"], ["Python", "/docs/python"], ["C / C++", "/docs/cpp"], ["Java (Beta)", "/docs/java"]] },
];

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-ink-2/60">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-mute">
            Step through real programs line by line and watch variables, call frames and data structures change as they run.
          </p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <h4 className="text-sm font-semibold text-white">{c.title}</h4>
            <ul className="mt-4 space-y-2.5">
              {c.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="text-sm text-mute hover:text-white transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-6 text-xs text-dim sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>© {new Date().getFullYear()} StepViz. All rights reserved.</span>
          <span>Code runs in your browser. Nothing you type leaves your device unless you share it.</span>
        </div>
      </div>
    </footer>
  );
}

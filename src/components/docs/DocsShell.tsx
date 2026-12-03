import Link from "next/link";
import clsx from "clsx";
import { DOC_GROUPS } from "@/content/docs";

export function DocsSidebar({ active }: { active?: string }) {
  return (
    <nav aria-label="Docs" className="space-y-7">
      {DOC_GROUPS.map((g) => (
        <div key={g.title}>
          <h4 className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-dim">{g.title}</h4>
          <ul className="space-y-0.5">
            {g.docs.map((d) => (
              <li key={d.slug}>
                <Link
                  href={`/docs/${d.slug}`}
                  className={clsx(
                    "block rounded-lg px-3 py-1.5 text-sm transition-colors",
                    active === d.slug ? "bg-coral/15 font-medium text-white shadow-[inset_2px_0_0_#FF6B4A]" : "text-mute hover:bg-white/5 hover:text-white",
                  )}
                >
                  {d.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function DocsShell({ active, children }: { active?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-[1280px] gap-10 px-4 pt-10 sm:px-6 lg:grid-cols-[230px_minmax(0,1fr)]">
      <aside className="hidden lg:block">
        <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-auto scrollbar-thin pb-10">
          <DocsSidebar active={active} />
        </div>
      </aside>
      <div className="min-w-0">
        <details className="card mb-6 p-3 lg:hidden">
          <summary className="cursor-pointer text-sm font-medium">Browse the docs</summary>
          <div className="mt-4">
            <DocsSidebar active={active} />
          </div>
        </details>
        {children}
      </div>
    </div>
  );
}

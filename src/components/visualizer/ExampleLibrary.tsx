"use client";
import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { Search, X } from "lucide-react";
import { EXAMPLES, type Example } from "@/lib/examples";
import { LANGUAGES, type Language } from "@/lib/engine/types";
import { CodeView } from "@/components/viz/CodeView";

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/70 backdrop-blur-sm sm:items-center sm:p-6 sv-fade" onMouseDown={onClose} role="dialog" aria-modal aria-label={title}>
      <div
        className={clsx("glass flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl shadow-2xl", wide ? "max-w-6xl" : "max-w-xl")}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button className="icon-btn ml-auto" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto scrollbar-thin">{children}</div>
      </div>
    </div>
  );
}

export function ExampleLibrary({
  open,
  onClose,
  language,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  language: Language;
  onPick: (ex: Example, lang: Language) => void;
}) {
  const [lang, setLang] = useState<Language>(language);
  const [q, setQ] = useState("");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (open) setLang(language);
  }, [open, language]);
  const list = useMemo(
    () => EXAMPLES.filter((e) => (e.title + e.description + e.structure).toLowerCase().includes(q.toLowerCase())),
    [q],
  );
  return (
    <Modal open={open} onClose={onClose} title="Example library" wide>
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-line bg-card/95 px-5 py-3 backdrop-blur">
        <div className="flex rounded-xl border border-line bg-ink/60 p-1">
          {LANGUAGES.map((l) => (
            <button
              key={l.id}
              onClick={() => setLang(l.id)}
              className={clsx("rounded-lg px-3 py-1.5 text-xs font-medium", lang === l.id ? "bg-coral text-white" : "text-mute hover:text-white")}
            >
              {l.label}
              {l.beta && <span className="ml-1 text-[9px] opacity-80">BETA</span>}
            </button>
          ))}
        </div>
        <label className="ml-auto flex min-w-[200px] flex-1 items-center gap-2 rounded-xl border border-line bg-ink/60 px-3 py-2 sm:max-w-xs">
          <Search size={15} className="text-dim" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search examples" className="w-full bg-transparent text-sm outline-none placeholder:text-dim" />
        </label>
      </div>
      <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((ex) => (
          <button
            key={ex.id}
            onClick={() => onPick(ex, lang)}
            className="card group flex flex-col overflow-hidden text-left transition-all hover:-translate-y-0.5 hover:border-coral/60"
          >
            <div className="pointer-events-none relative h-36 overflow-hidden border-b border-line bg-ink/50">
              <CodeView code={ex.code[lang].split("\n").slice(0, 9).join("\n")} lang={lang} className="!overflow-hidden text-[11px]" />
              <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-card to-transparent" />
            </div>
            <div className="flex flex-1 flex-col p-4">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold">{ex.title}</h3>
                <span className="ml-auto rounded-md bg-violet/15 px-2 py-0.5 text-[10px] font-semibold text-[#cfc3ff]">{ex.structure}</span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-mute">{ex.description}</p>
              <span className="mt-3 text-xs font-semibold text-coral opacity-0 transition-opacity group-hover:opacity-100">Load example →</span>
            </div>
          </button>
        ))}
        {list.length === 0 && <p className="col-span-full py-10 text-center text-sm text-mute">No examples match “{q}”.</p>}
      </div>
    </Modal>
  );
}

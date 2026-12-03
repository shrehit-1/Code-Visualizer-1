"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import clsx from "clsx";
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from "lz-string";
import {
  Camera,
  Check,
  ChevronDown,
  Clock,
  Library,
  Loader2,
  Maximize2,
  Minus,
  Pencil,
  Play,
  Plus,
  Share2,
  Trash2,
} from "lucide-react";
import type { OnMount, BeforeMount } from "@monaco-editor/react";
import { execute, LANGUAGES, MAX_STEPS, type Language, type Trace } from "@/lib/engine";
import { EXAMPLES, exampleById } from "@/lib/examples";
import { Player, type PlayerHandle } from "@/components/viz/Player";
import { ExampleLibrary, Modal } from "./ExampleLibrary";

const Editor = dynamic(
  async () => {
    const mod = await import("@monaco-editor/react");
    // Monaco is self-hosted from public/vendor (see scripts/copy-vendor.mjs)
    mod.loader.config({ paths: { vs: new URL(process.env.NEXT_PUBLIC_MONACO_URL || "/vendor/monaco/vs", window.location.href).href } });
    return mod.default;
  },
  {
    ssr: false,
    loading: () => <div className="h-full w-full animate-pulse bg-ink-2" />,
  },
);

const LANG_PARAM: Record<string, Language> = { js: "javascript", javascript: "javascript", py: "python", python: "python", cpp: "cpp", c: "cpp", java: "java" };
const SHORT: Record<Language, string> = { javascript: "js", python: "py", cpp: "cpp", java: "java" };

interface HistoryItem {
  id: string;
  lang: Language;
  code: string;
  at: number;
  steps: number;
  error?: boolean;
}
const HISTORY_KEY = "stepviz:history";

const loadHistory = (): HistoryItem[] => {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]");
  } catch {
    return [];
  }
};

const defineTheme: BeforeMount = (monaco) => {
  monaco.editor.defineTheme("stepviz", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "keyword", foreground: "C4A7FF" },
      { token: "string", foreground: "7EE2B8" },
      { token: "number", foreground: "FFB38A" },
      { token: "comment", foreground: "5F6894", fontStyle: "italic" },
      { token: "type", foreground: "FFD479" },
      { token: "identifier", foreground: "E6E9F7" },
    ],
    colors: {
      "editor.background": "#141833",
      "editor.foreground": "#E6E9F7",
      "editorLineNumber.foreground": "#4A5180",
      "editorLineNumber.activeForeground": "#FF6B4A",
      "editor.lineHighlightBackground": "#1E2347",
      "editor.selectionBackground": "#7C5CFF44",
      "editorCursor.foreground": "#FF6B4A",
      "editorIndentGuide.background1": "#2A2F55",
      "editorWidget.background": "#1A1E3A",
      "editorWidget.border": "#2A2F55",
      "scrollbarSlider.background": "#2A2F5599",
    },
  });
};

function Toast({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return (
    <div className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 sv-rise">
      <div className="glass flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm shadow-2xl">
        <Check size={15} className="text-mint" /> {msg}
      </div>
    </div>
  );
}

export function Visualizer() {
  const params = useSearchParams();
  const router = useRouter();
  const [lang, setLang] = useState<Language>("javascript");
  const [code, setCode] = useState(EXAMPLES[0].code.javascript);
  const [mode, setMode] = useState<"edit" | "view">("edit");
  const [trace, setTrace] = useState<Trace | null>(null);
  const [initialStep, setInitialStep] = useState(0);
  const [running, setRunning] = useState<string | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [libOpen, setLibOpen] = useState(false);
  const [histOpen, setHistOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const player = useRef<PlayerHandle>(null);
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const booted = useRef(false);

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2200);
  };

  const run = useCallback(async (l: Language, c: string, step = 0) => {
    setRunError(null);
    setRunning(l === "python" ? "Loading Python…" : "Running…");
    await new Promise((r) => setTimeout(r, 16));
    try {
      const t = await execute(l, c, (s) => setRunning(s));
      setInitialStep(step);
      setTrace(t);
      setMode("view");
      const item: HistoryItem = { id: `${Date.now()}`, lang: l, code: c, at: Date.now(), steps: t.steps.length, error: !!t.error && !t.truncated };
      const next = [item, ...loadHistory().filter((h) => !(h.code === c && h.lang === l))].slice(0, 25);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      setHistory(next);
    } catch (e) {
      setRunError((e as Error).message);
    } finally {
      setRunning(null);
    }
  }, []);

  // initial state from URL
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHistory(loadHistory());
    const l = LANG_PARAM[params.get("lang") ?? ""] ?? "javascript";
    const shared = params.get("c");
    const exId = params.get("example");
    if (shared) {
      const c = decompressFromEncodedURIComponent(shared);
      if (c) {
        setLang(l);
        setCode(c);
        run(l, c, Number(params.get("s") ?? 0));
        return;
      }
    }
    if (exId && exampleById(exId)) {
      const c = exampleById(exId)!.code[l];
      setLang(l);
      setCode(c);
      run(l, c);
      return;
    }
    setLang(l);
    setCode(EXAMPLES[0].code[l]);
    if (params.get("examples")) setLibOpen(true);
  }, [params, run]);

  const switchLang = (l: Language) => {
    setLangOpen(false);
    if (l === lang) return;
    // carry the matching example over if the editor holds an unmodified example
    const ex = EXAMPLES.find((e) => e.code[lang] === code);
    setLang(l);
    setCode(ex ? ex.code[l] : EXAMPLES[0].code[l]);
    setMode("edit");
    setTrace(null);
  };

  const share = async () => {
    const url = new URL(window.location.origin + "/visualize");
    url.searchParams.set("lang", SHORT[lang]);
    url.searchParams.set("c", compressToEncodedURIComponent(code));
    if (trace && mode === "view") url.searchParams.set("s", String(player.current?.step() ?? 0));
    const s = url.toString();
    try {
      await navigator.clipboard.writeText(s);
      flash("Share link copied to clipboard");
    } catch {
      window.prompt("Copy this link", s);
    }
    router.replace(`/visualize?${url.searchParams.toString()}`, { scroll: false });
  };

  const screenshot = async () => {
    const node = player.current?.canvas();
    if (!node) return flash("Run the code first to take a screenshot");
    const { toPng } = await import("html-to-image");
    const opts = { backgroundColor: "#0F1226", pixelRatio: 2, cacheBust: true };
    let url: string;
    try {
      url = await toPng(node, opts);
    } catch {
      url = await toPng(node, { ...opts, skipFonts: true });
    }
    const a = document.createElement("a");
    a.href = url;
    a.download = `stepviz-step-${(player.current?.step() ?? 0) + 1}.png`;
    a.click();
    flash("Screenshot saved");
  };

  const setZ = (z: number) => {
    const v = Math.min(2, Math.max(0.3, Math.round(z * 100) / 100));
    setZoom(v);
    player.current?.setZoom(v);
  };

  const current = LANGUAGES.find((l) => l.id === lang)!;

  return (
    <div className="mx-auto max-w-[1600px] px-3 pb-6 pt-4 sm:px-6">
      {/* toolbar */}
      <div className="glass sticky top-[68px] z-30 flex flex-wrap items-center gap-2 rounded-2xl px-2.5 py-2">
        <div className="relative">
          <button onClick={() => setLangOpen((o) => !o)} className="btn btn-ghost !py-2" aria-haspopup="listbox" aria-expanded={langOpen}>
            <span className="h-2 w-2 rounded-full bg-coral" />
            {current.label}
            {current.beta && <span className="rounded bg-amber/15 px-1 text-[9px] font-bold text-amber">BETA</span>}
            <ChevronDown size={14} />
          </button>
          {langOpen && (
            <div className="glass absolute left-0 top-full z-50 mt-2 w-52 rounded-xl p-1.5 shadow-2xl sv-fade" role="listbox" onMouseLeave={() => setLangOpen(false)}>
              {LANGUAGES.map((l) => (
                <button key={l.id} onClick={() => switchLang(l.id)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-white/5">
                  {l.label}
                  {l.beta && <span className="rounded bg-amber/15 px-1 text-[9px] font-bold text-amber">BETA</span>}
                  {l.id === "cpp" || l.id === "java" ? <span className="ml-auto text-[10px] text-dim">simulator</span> : null}
                  {l.id === lang && <Check size={14} className="ml-auto text-coral" />}
                </button>
              ))}
            </div>
          )}
        </div>
        <button className="btn btn-ghost !py-2" onClick={() => setLibOpen(true)}>
          <Library size={15} /> <span className="hidden sm:inline">Example Codes</span>
        </button>
        <button className="btn btn-ghost !py-2" onClick={() => (setHistory(loadHistory()), setHistOpen(true))}>
          <Clock size={15} /> <span className="hidden sm:inline">Local History</span>
        </button>
        <button className={clsx("btn !py-2", mode === "edit" ? "bg-white/10 text-white border border-line-2" : "btn-ghost")} onClick={() => setMode("edit")}>
          <Pencil size={15} /> <span className="hidden sm:inline">Edit Code</span>
        </button>

        <div className="mx-1 hidden h-6 w-px bg-line lg:block" />

        <div className={clsx("flex items-center rounded-xl border border-line", mode !== "view" && "pointer-events-none opacity-40")}>
          <button className="icon-btn !h-9" onClick={() => setZ((player.current?.zoom ?? zoom) - 0.1)} aria-label="Zoom out">
            <Minus size={15} />
          </button>
          <span className="w-11 text-center font-mono text-xs text-mute">{Math.round(zoom * 100)}%</span>
          <button className="icon-btn !h-9" onClick={() => setZ((player.current?.zoom ?? zoom) + 0.1)} aria-label="Zoom in">
            <Plus size={15} />
          </button>
          <button
            className="btn !gap-1.5 !rounded-l-none border-l border-line !px-2.5 !py-2 text-xs text-mute hover:text-white"
            onClick={() => {
              player.current?.fit();
            }}
          >
            <Maximize2 size={13} /> Fit
          </button>
        </div>
        <button className={clsx("btn btn-ghost !py-2", mode !== "view" && "pointer-events-none opacity-40")} onClick={screenshot}>
          <Camera size={15} /> <span className="hidden xl:inline">Save Screenshot</span>
        </button>
        <button className="btn btn-ghost !py-2" onClick={share}>
          <Share2 size={15} /> <span className="hidden xl:inline">Share Result</span>
        </button>
        <button className="btn btn-primary ml-auto !py-2 !px-5" onClick={() => run(lang, code)} disabled={!!running}>
          {running ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />}
          Run Code
        </button>
      </div>

      {runError && <div className="mt-3 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">{runError}</div>}

      <div className="relative mt-3">
        {running && (
          <div className="absolute inset-0 z-20 flex items-start justify-center bg-ink/40 pt-40 backdrop-blur-[2px]">
            <div className="glass flex items-center gap-2 rounded-xl px-4 py-3 text-sm shadow-2xl">
              <Loader2 size={16} className="animate-spin text-coral" /> {running}
            </div>
          </div>
        )}

        {mode === "edit" || !trace ? (
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="glass overflow-hidden rounded-2xl">
              <div className="flex items-center gap-2 border-b border-line px-4 py-2.5 text-xs text-mute">
                <span className="font-semibold text-white">Editor</span>
                <span className="font-mono">{current.label}</span>
                <span className="ml-auto hidden sm:inline">
                  <kbd className="rounded border border-line-2 px-1 font-mono">Ctrl</kbd> + <kbd className="rounded border border-line-2 px-1 font-mono">Enter</kbd> to run
                </span>
              </div>
              <div className="h-[62vh] min-h-[380px]">
                <Editor
                  language={current.monaco}
                  value={code}
                  onChange={(v) => setCode(v ?? "")}
                  theme="stepviz"
                  beforeMount={defineTheme}
                  onMount={(ed, monaco) => {
                    editorRef.current = ed;
                    ed.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
                      document.getElementById("sv-run")?.click();
                    });
                  }}
                  options={{
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: 14,
                    lineHeight: 24,
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    padding: { top: 14 },
                    renderLineHighlight: "all",
                    smoothScrolling: true,
                    tabSize: lang === "python" || lang === "javascript" ? 2 : 4,
                    automaticLayout: true,
                  }}
                />
              </div>
              <button id="sv-run" className="hidden" onClick={() => run(lang, editorRef.current?.getValue() ?? code)} />
            </div>
            <aside className="flex flex-col gap-3">
              <div className="card p-4">
                <h3 className="text-sm font-semibold">How it works</h3>
                <ol className="mt-3 space-y-2.5 text-sm text-mute">
                  <li className="flex gap-2"><span className="font-mono text-coral">01</span><span>Write or paste code, or load an example.</span></li>
                  <li className="flex gap-2"><span className="font-mono text-coral">02</span><span>Press <b className="text-white">Run Code</b>. Every line is recorded as a step.</span></li>
                  <li className="flex gap-2"><span className="font-mono text-coral">03</span><span>Scrub the timeline, play it back, zoom and share.</span></li>
                </ol>
              </div>
              <div className="card p-4 text-sm">
                <h3 className="font-semibold">Limits</h3>
                <dl className="mt-3 space-y-2 text-mute">
                  <div className="flex justify-between"><dt>Steps per run</dt><dd className="font-mono text-white">{MAX_STEPS.toLocaleString()}</dd></div>
                  <div className="flex justify-between"><dt>Result size</dt><dd className="font-mono text-white">256 MB</dd></div>
                  <div className="flex justify-between"><dt>Wall time</dt><dd className="font-mono text-white">8 s</dd></div>
                </dl>
              </div>
              <div className="card p-4 text-sm text-mute">
                <h3 className="font-semibold text-white">{current.label} notes</h3>
                <p className="mt-2 leading-relaxed">
                  {lang === "javascript" && "Runs on the StepViz step interpreter in your browser. Classes, closures, recursion, Map and Set are all supported."}
                  {lang === "python" && "Runs real CPython 3 compiled to WebAssembly (Pyodide). The first run downloads the runtime (~10 MB), later runs are instant."}
                  {lang === "cpp" && "Runs on the StepViz C/C++ simulator: a teaching subset with structs, pointers via new, vectors, stacks, queues, maps, cout and printf."}
                  {lang === "java" && "Beta. Runs on the StepViz Java simulator: static methods, nested classes, arrays, ArrayList, HashMap, Stack and Queue."}{" "}
                  <a href={`/docs/${lang}`} className="text-coral-2 underline underline-offset-2">Read more</a>
                </p>
              </div>
            </aside>
          </div>
        ) : (
          <Player
            ref={player}
            trace={trace}
            initialStep={initialStep}
            keyboard
            onZoom={setZoom}
            codeHeader={
              <button onClick={() => setMode("edit")} className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-mute hover:bg-white/5 hover:text-white">
                <Pencil size={12} /> Edit
              </button>
            }
          />
        )}
      </div>

      <ExampleLibrary
        open={libOpen}
        onClose={() => setLibOpen(false)}
        language={lang}
        onPick={(ex, l) => {
          setLibOpen(false);
          setLang(l);
          setCode(ex.code[l]);
          run(l, ex.code[l]);
        }}
      />

      <Modal open={histOpen} onClose={() => setHistOpen(false)} title="Local history">
        <div className="p-3">
          {history.length === 0 && <p className="px-3 py-10 text-center text-sm text-mute">Runs you make are saved here, on this device only.</p>}
          {history.map((h) => (
            <button
              key={h.id}
              onClick={() => {
                setHistOpen(false);
                setLang(h.lang);
                setCode(h.code);
                run(h.lang, h.code);
              }}
              className="flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left hover:bg-white/5"
            >
              <span className="mt-0.5 rounded-md bg-violet/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#d9cfff]">{SHORT[h.lang]}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-mono text-sm">{h.code.split("\n").find((x) => x.trim() && !x.startsWith("#") && !x.startsWith("using")) ?? "…"}</span>
                <span className="text-xs text-dim">
                  {new Date(h.at).toLocaleString()} · {h.steps} steps {h.error && <span className="text-red-300">· error</span>}
                </span>
              </span>
            </button>
          ))}
          {history.length > 0 && (
            <button
              onClick={() => {
                localStorage.removeItem(HISTORY_KEY);
                setHistory([]);
              }}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs text-mute hover:text-red-300"
            >
              <Trash2 size={13} /> Clear history
            </button>
          )}
        </div>
      </Modal>

      <Toast msg={toast} />
    </div>
  );
}

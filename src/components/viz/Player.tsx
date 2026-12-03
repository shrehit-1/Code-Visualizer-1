"use client";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import clsx from "clsx";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Terminal,
  Volume2,
  VolumeX,
  AlertTriangle,
} from "lucide-react";
import type { Step, Trace } from "@/lib/engine/types";
import { LANGUAGES } from "@/lib/engine/types";
import { usePrefs, type Appearance } from "@/lib/settings";
import { formatPrim } from "@/lib/engine/serialize";
import { CodeView } from "./CodeView";
import { ScopePanel } from "./ScopePanel";

export interface PlayerHandle {
  fit: () => void;
  setZoom: (z: number) => void;
  zoom: number;
  canvas: () => HTMLElement | null;
  step: () => number;
}

const pad = (n: number, w: number) => String(n).padStart(w, "0");

function describe(step: Step | undefined, trace: Trace): string {
  if (!step) return "";
  if (step.event === "error") return step.error ?? "Error";
  if (step.event === "call") {
    const f = step.frames[step.frames.length - 1];
    const args = f?.vars
      .slice(0, 4)
      .map((v) => `${v.name} = ${v.val.t === "ref" ? "…" : formatPrim(v.val)}`)
      .join(", ");
    return `Calling ${f?.name}(${args ?? ""})`;
  }
  if (step.event === "return" && step.returned) {
    const v = step.returned.val;
    return `${step.returned.fn} returns ${v.t === "ref" ? "a reference" : formatPrim(v)}`;
  }
  if (step.line === 0) return trace.truncated ? "Stopped" : "Program finished";
  return `Line ${step.line} is about to run`;
}

let audio: AudioContext | null = null;
function tick() {
  try {
    audio ??= new AudioContext();
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = "sine";
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.05, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.07);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.08);
  } catch {
    /* ignore */
  }
}

/* ---------------------------- appearance ---------------------------- */

const OPTIONS: { key: keyof Appearance; label: string; values: [string, string][] }[] = [
  { key: "theme", label: "Theme", values: [["classic", "Classic"], ["soft", "Soft"]] },
  { key: "kvLayout", label: "Key-value layout", values: [["side", "Side by side"], ["stacked", "Stacked"]] },
  { key: "font", label: "Font", values: [["mono", "Monospaced"], ["proportional", "Proportional"]] },
  { key: "spacing", label: "Spacing", values: [["standard", "Standard"], ["comfortable", "Comfortable"]] },
  { key: "transition", label: "Transition", values: [["morph", "Morph"], ["crossfade", "Crossfade"]] },
];

export function AppearancePanel({ onClose }: { onClose?: () => void }) {
  const { prefs, set } = usePrefs();
  return (
    <div className="w-[300px] space-y-3.5">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold">Appearance</h4>
        {onClose && (
          <button onClick={onClose} className="text-xs text-mute hover:text-white">
            Done
          </button>
        )}
      </div>
      {OPTIONS.map((o) => (
        <div key={o.key}>
          <div className="mb-1.5 text-[11px] uppercase tracking-wider text-dim">{o.label}</div>
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-ink/60 p-1">
            {o.values.map(([v, label]) => (
              <button
                key={v}
                onClick={() => set({ [o.key]: v } as Partial<Appearance>)}
                className={clsx(
                  "rounded-lg px-2 py-1.5 text-xs font-medium transition-all",
                  prefs[o.key] === v ? "bg-coral text-white shadow" : "text-mute hover:bg-white/5 hover:text-white",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Popover({ button, children, align = "right" }: { button: (open: boolean, toggle: () => void) => ReactNode; children: (close: () => void) => ReactNode; align?: "right" | "left" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      {button(open, () => setOpen((o) => !o))}
      {open && (
        <div className={clsx("glass absolute bottom-full z-50 mb-3 rounded-2xl p-4 shadow-2xl sv-fade", align === "right" ? "right-0" : "left-0")}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

function Range({
  value,
  min,
  max,
  step = 1,
  onChange,
  label,
  className,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  label: string;
  className?: string;
}) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <input
      type="range"
      aria-label={label}
      className={clsx("sv-range", className)}
      min={min}
      max={max}
      step={step}
      value={value}
      style={{ ["--pct" as string]: `${pct}%` }}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  );
}

/* ------------------------------ player ------------------------------ */

export const Player = forwardRef<
  PlayerHandle,
  {
    trace: Trace;
    initialStep?: number;
    keyboard?: boolean;
    autoPlay?: boolean;
    variant?: "full" | "embed";
    codeHeader?: ReactNode;
    className?: string;
    onZoom?: (z: number) => void;
  }
>(function Player({ trace, initialStep = 0, keyboard = false, autoPlay = false, variant = "full", codeHeader, className, onZoom }, ref) {
  const { prefs, set } = usePrefs();
  const total = trace.steps.length;
  const [i, setI] = useState(Math.min(initialStep, Math.max(0, total - 1)));
  const [playing, setPlaying] = useState(autoPlay);
  const [zoom, setZoomState] = useState(1);
  const canvasRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  // reset when a new trace arrives
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setI(Math.min(initialStep, Math.max(0, total - 1)));
    setPlaying(autoPlay);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trace]);

  const go = useCallback(
    (n: number) => {
      setI((cur) => {
        const next = Math.max(0, Math.min(total - 1, n));
        if (next !== cur && !prefs.muted) tick();
        return next;
      });
    },
    [total, prefs.muted],
  );

  useEffect(() => {
    if (!playing) return;
    if (i >= total - 1) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => go(i + 1), 900 / prefs.speed);
    return () => clearTimeout(t);
  }, [playing, i, total, prefs.speed, go]);

  useEffect(() => onZoom?.(zoom), [zoom, onZoom]);

  const fit = useCallback(() => {
    const vp = viewportRef.current;
    const ct = contentRef.current;
    if (!vp || !ct) return;
    const w = ct.scrollWidth;
    const h = ct.scrollHeight;
    const z = Math.min(1.5, Math.max(0.3, Math.min((vp.clientWidth - 8) / w, (vp.clientHeight - 8) / h)));
    setZoomState(Math.round(z * 100) / 100);
  }, []);

  useImperativeHandle(ref, () => ({
    fit,
    setZoom: (z: number) => setZoomState(Math.min(2, Math.max(0.3, z))),
    zoom,
    canvas: () => canvasRef.current,
    step: () => i,
  }));

  useEffect(() => {
    if (!keyboard) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, .monaco-editor, [contenteditable=true]")) return;
      if (e.key === "ArrowRight" || e.key === "l") {
        e.preventDefault();
        setPlaying(false);
        go(i + 1);
      } else if (e.key === "ArrowLeft" || e.key === "h") {
        e.preventDefault();
        setPlaying(false);
        go(i - 1);
      } else if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === "Home") {
        go(0);
      } else if (e.key === "End") {
        go(total - 1);
      } else if (e.key === "m") {
        set({ muted: !prefs.muted });
      } else if (e.key === "f") {
        fit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keyboard, i, total, go, fit, set, prefs.muted]);

  // keep the active frame visible inside the canvas viewport
  useEffect(() => {
    const vp = viewportRef.current;
    const el = vp?.querySelector<HTMLElement>("[data-active-frame]");
    if (!vp || !el) return;
    const vr = vp.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    if (er.top >= vr.top && er.bottom <= vr.bottom) return;
    const delta = er.height > vr.height ? er.top - vr.top - 8 : er.bottom - vr.bottom + 8;
    vp.scrollBy({ top: delta, behavior: "smooth" });
  }, [i, trace]);

  const step = trace.steps[i];
  const prev = i > 0 ? trace.steps[i - 1] : undefined;
  const width = Math.max(2, String(total).length);
  const morph = prefs.transition === "morph";
  const errorLine = step?.event === "error" ? step.line : undefined;
  const langLabel = LANGUAGES.find((l) => l.id === trace.language)?.label;

  const [viewportH, setViewportH] = useState<number | undefined>();
  useLayoutEffect(() => {
    // keep the viewport tall enough for the scaled content (no clipping when zoomed out)
    const ct = contentRef.current;
    if (!ct) return;
    const ro = new ResizeObserver(() => setViewportH(ct.scrollHeight * zoom));
    ro.observe(ct);
    return () => ro.disconnect();
  }, [zoom]);

  const embed = variant === "embed";

  return (
    <div className={clsx("flex flex-col gap-3", className)}>
      <div className={clsx("grid gap-3", embed ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]" : "lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.25fr)]")}>
        {/* code card */}
        <div className="glass flex min-h-0 flex-col overflow-hidden rounded-2xl">
          <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
            <span className="flex gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-coral/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-violet/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-cyan/80" />
            </span>
            <span className="ml-2 font-mono text-xs text-mute">{langLabel}</span>
            {trace.simulated && (
              <span className="rounded-md border border-amber/40 bg-amber/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber" title="Runs on the StepViz C-family simulator">
                simulator
              </span>
            )}
            {codeHeader}
          </div>
          <div
            className={clsx(
              "flex items-center gap-2 border-b border-line px-4 py-2 text-xs",
              step?.event === "error" ? "bg-red-500/10 text-red-300" : "text-mute",
            )}
            aria-live="polite"
          >
            {step?.event === "error" ? <AlertTriangle size={13} /> : <span className={clsx("h-1.5 w-1.5 rounded-full", step?.line === 0 ? "bg-mint" : "bg-coral")} />}
            <span className="truncate">{describe(step, trace)}</span>
          </div>
          <CodeView
            code={trace.code}
            lang={trace.language}
            line={step?.line || undefined}
            prevLine={prev?.line || undefined}
            errorLine={errorLine}
            className={embed ? "max-h-[320px]" : "max-h-[300px] lg:max-h-[520px] flex-1"}
          />
        </div>

        {/* canvas */}
        <div className="glass relative flex min-h-[320px] flex-col overflow-hidden rounded-2xl">
          <div className="flex items-center gap-2 border-b border-line px-4 py-2.5 text-xs text-mute">
            <span className="font-semibold text-white">Frames & objects</span>
            <span className="ml-auto font-mono">{Math.round(zoom * 100)}%</span>
          </div>
          <div ref={viewportRef} className={clsx("relative flex-1 overflow-auto scrollbar-thin", embed ? "max-h-[420px]" : "max-h-[560px]")}>
            <div style={{ height: viewportH }} className="min-h-full">
              <div
                ref={canvasRef}
                className="viz origin-top-left p-4"
                data-theme={prefs.theme}
                data-font={prefs.font}
                data-spacing={prefs.spacing}
                style={{ transform: `scale(${zoom})`, width: `${100 / zoom}%` }}
              >
                <div ref={contentRef} key={morph ? "m" : `x${i}`} className={clsx(!morph && "sv-fade")}>
                  {step && <ScopePanel step={step} prev={prev} lang={trace.language} morph={morph} />}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* console */}
      <div className="glass overflow-hidden rounded-2xl">
        <div className="flex items-center gap-2 border-b border-line px-4 py-2 text-xs text-mute">
          <Terminal size={13} className="text-cyan" />
          <span className="font-semibold text-white">Console</span>
          {trace.truncated && <span className="ml-auto text-amber">Stopped at the {total.toLocaleString()}-step limit</span>}
        </div>
        <pre className={clsx("scrollbar-thin overflow-auto px-4 py-3 font-mono text-[13px] leading-relaxed", embed ? "max-h-24" : "max-h-40 min-h-[3.25rem]")}>
          {step?.stdout ? <span className="text-[#dfe4ff]">{step.stdout}</span> : <span className="text-dim">Output appears here as you step.</span>}
          {step?.event === "error" && <span className="block text-red-300">{step.error}</span>}
        </pre>
      </div>

      {/* playback bar */}
      <div className="glass flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl px-3 py-2.5">
        <div className="flex items-center gap-0.5">
          <button className="icon-btn" onClick={() => (setPlaying(false), go(0))} aria-label="Reset" title="Reset (Home)">
            <RotateCcw size={17} />
          </button>
          <button className="icon-btn" onClick={() => (setPlaying(false), go(i - 1))} disabled={i === 0} aria-label="Previous step" title="Previous (←)">
            <ChevronLeft size={20} />
          </button>
          <button
            className="btn btn-primary !h-9 !w-[7.2rem] !px-3"
            onClick={() => {
              if (i >= total - 1) go(0);
              setPlaying((p) => !p);
            }}
            aria-label={playing ? "Pause" : "Auto play"}
            title="Auto play (Space)"
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}
            {playing ? "Pause" : "Auto Play"}
          </button>
          <button className="icon-btn" onClick={() => (setPlaying(false), go(i + 1))} disabled={i >= total - 1} aria-label="Next step" title="Next (→)">
            <ChevronRight size={20} />
          </button>
        </div>

        <div className="order-last flex min-w-[220px] flex-1 basis-full items-center gap-3 sm:order-none sm:basis-auto">
          <span className="shrink-0 whitespace-nowrap text-right font-mono text-sm font-semibold tabular-nums">
            <span className="text-coral">{pad(i + 1, width)}</span>
            <span className="text-dim"> / {pad(total, width)}</span>
          </span>
          <Range label="Step" value={i} min={0} max={Math.max(0, total - 1)} onChange={(v) => (setPlaying(false), go(v))} className="flex-1" />
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden text-[11px] uppercase tracking-wider text-dim xl:inline">Zoom</span>
          <Range label="Zoom" value={zoom} min={0.3} max={2} step={0.05} onChange={(z) => setZoomState(z)} className="w-20" />
          <button className="icon-btn" onClick={fit} aria-label="Fit to window" title="Fit to window (F)">
            <Maximize2 size={16} />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] uppercase tracking-wider text-dim">Speed</span>
          <Range label="Speed" value={prefs.speed} min={0.25} max={5} step={0.25} onChange={(s) => set({ speed: s })} className="w-20" />
          <span className="w-9 font-mono text-xs text-mute">{prefs.speed}x</span>
        </div>

        <div className="ml-auto flex items-center gap-0.5">
          <button className="icon-btn" onClick={() => set({ muted: !prefs.muted })} aria-label={prefs.muted ? "Unmute" : "Mute"} title={prefs.muted ? "Unmute (M)" : "Mute (M)"}>
            {prefs.muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
          <Popover
            button={(open, toggle) => (
              <button className={clsx("icon-btn", open && "bg-white/10 text-white")} onClick={toggle} aria-label="Appearance settings" title="Appearance">
                <SlidersHorizontal size={17} />
              </button>
            )}
          >
            {(close) => <AppearancePanel onClose={close} />}
          </Popover>
        </div>
      </div>
    </div>
  );
});

"use client";
import { createContext, useContext, type ReactNode } from "react";
import { motion } from "framer-motion";
import clsx from "clsx";
import type { HeapObj, Val } from "@/lib/engine/types";
import { formatPrim } from "@/lib/engine/serialize";
import {
  classify,
  field,
  graphOf,
  isListNode,
  isTreeNode,
  keyOf,
  nodeValue,
  type Badge,
} from "@/lib/viz-model";

export interface VizCtx {
  heap: Record<number, HeapObj>;
  prevHeap?: Record<number, HeapObj>;
  badges: Map<number, Badge[]>;
  indexVars: { name: string; value: number; active: boolean }[];
  /** keys of nodes considered visited / current (graph highlighting) */
  visited: Set<string>;
  current: Set<string>;
  morph: boolean;
  scope: string;
  lang: string;
  frameIndex: number;
  /** the variable whose structure is being drawn (its own badge is redundant) */
  rootName?: string;
}

export const VizContext = createContext<VizCtx | null>(null);
const useViz = () => useContext(VizContext)!;

const SPRING = { type: "spring" as const, stiffness: 420, damping: 34 };

/* ------------------------------------------------------------------ */

export function Prim({ v, className }: { v: Val; className?: string }) {
  const color =
    v.t === "str"
      ? "text-[#7ee2b8]"
      : v.t === "num"
        ? "text-[#ffb38a]"
        : v.t === "bool"
          ? "text-[#c4a7ff]"
          : v.t === "fn"
            ? "text-cyan"
            : "text-dim";
  let text = formatPrim(v);
  if (v.t === "str" && text.length > 42) text = text.slice(0, 40) + "…\"";
  return <span className={clsx("viz-val whitespace-pre", color, className)}>{text}</span>;
}

function sameVal(a?: Val, b?: Val) {
  if (!a || !b) return false;
  if (a.t !== b.t) return false;
  if (a.t === "ref" && b.t === "ref") return a.id === b.id;
  return formatPrim(a) === formatPrim(b);
}

function Cell({
  children,
  changed,
  highlight,
  layoutKey,
  className,
}: {
  children: ReactNode;
  changed?: boolean;
  highlight?: "coral" | "violet" | "cyan" | null;
  layoutKey?: string;
  className?: string;
}) {
  const { morph } = useViz();
  const cls = clsx(
    "relative flex items-center justify-center rounded-[10px] border px-2 text-sm font-semibold transition-colors",
    "min-w-[var(--viz-cell)] h-[var(--viz-cell)]",
    highlight === "coral"
      ? "border-coral bg-coral/15"
      : highlight === "violet"
        ? "border-violet bg-violet/15"
        : highlight === "cyan"
          ? "border-cyan/70 bg-cyan/10"
          : "border-line-2 bg-ink-2/80",
    changed && "sv-flash",
    className,
  );
  if (morph)
    return (
      <motion.div layout="position" layoutId={layoutKey} transition={SPRING} className={cls}>
        {children}
      </motion.div>
    );
  return <div className={cls}>{children}</div>;
}

function BadgeChips({ id, className }: { id: number; className?: string }) {
  const { badges, rootName, frameIndex } = useViz();
  const list = badges.get(id)?.filter((b) => !(b.name === rootName && b.frameIndex === frameIndex));
  if (!list?.length) return null;
  return (
    <div className={clsx("flex flex-wrap gap-1", className)}>
      {list.map((b, i) => (
        <span
          key={i}
          title={b.active ? "variable in the active frame" : "variable in another frame"}
          className={clsx(
            "rounded-md px-1.5 py-[1px] font-mono text-[10px] font-semibold leading-4",
            b.active ? "bg-coral text-white" : "bg-violet/25 text-[#d9cfff] border border-violet/40",
          )}
        >
          {b.name}
        </span>
      ))}
    </div>
  );
}

/** Renders an item inside a container: primitive inline, nested reference compactly */
function Inner({ v, depth }: { v: Val; depth: number }) {
  if (v.t !== "ref") return <Prim v={v} />;
  if (depth > 2) return <span className="font-mono text-xs text-violet">→#{v.id}</span>;
  return <ValueView v={v} name="" depth={depth + 1} compact />;
}

/* ------------------------------------------------------------------ */

function ArrayView({ o, depth, name }: { o: HeapObj; depth: number; name: string }) {
  const { prevHeap, indexVars, scope } = useViz();
  const prev = prevHeap?.[o.id];
  const items = o.items ?? [];
  const ptrs = depth === 0 ? indexVars.filter((iv) => iv.value >= 0 && iv.value < Math.max(items.length, 1) + 1) : [];
  return (
    <div className="inline-flex flex-col">
      <BadgeChips id={o.id} className="mb-1" />
      <div className="flex flex-wrap items-start gap-1">
        {items.length === 0 && <span className="rounded-lg border border-dashed border-line-2 px-3 py-2 text-xs text-dim">empty</span>}
        {items.map((it, i) => {
          const hit = ptrs.filter((p) => p.value === i);
          return (
            <div key={i} className="flex flex-col items-center">
              <Cell
                changed={!!prev && !sameVal(prev.items?.[i], it)}
                highlight={hit.some((h) => h.active) ? "coral" : hit.length ? "violet" : null}
                layoutKey={depth === 0 ? `${scope}-${o.id}-${i}` : undefined}
              >
                <Inner v={it} depth={depth} />
              </Cell>
              <span className="mt-0.5 font-mono text-[10px] text-dim">{i}</span>
              {hit.length > 0 && (
                <span className={clsx("font-mono text-[10px] font-bold leading-3", hit.some((h) => h.active) ? "text-coral" : "text-violet")}>
                  ↑{hit.map((h) => h.name).join(",")}
                </span>
              )}
            </div>
          );
        })}
        {o.cls && <span className="self-center pl-1 font-mono text-[10px] text-dim">{o.cls}</span>}
      </div>
      {name && null}
    </div>
  );
}

function MatrixView({ o }: { o: HeapObj }) {
  const { heap, prevHeap, indexVars, scope } = useViz();
  const rows = (o.items ?? []).map((r) => (r.t === "ref" ? heap[r.id] : undefined));
  const cols = Math.max(0, ...rows.map((r) => r?.items?.length ?? 0));
  const iv = indexVars.filter((v) => v.active);
  const ri = iv.find((v) => ["i", "r", "row", "x"].includes(v.name))?.value;
  const ci = iv.find((v) => ["j", "c", "col", "y"].includes(v.name))?.value;
  return (
    <div className="inline-flex flex-col">
      <BadgeChips id={o.id} className="mb-1" />
      <div className="inline-grid gap-1" style={{ gridTemplateColumns: `1.4rem repeat(${cols}, auto) auto` }}>
        <span />
        {Array.from({ length: cols }, (_, c) => (
          <span key={c} className={clsx("text-center font-mono text-[10px]", c === ci ? "text-coral font-bold" : "text-dim")}>
            {c}
          </span>
        ))}
        <span />
        {rows.map((row, r) => (
          <MatrixRow key={r} r={r} row={row} cols={cols} ri={ri} ci={ci} prev={row ? prevHeap?.[row.id] : undefined} scope={scope} />
        ))}
      </div>
    </div>
  );
}

function MatrixRow({
  r,
  row,
  cols,
  ri,
  ci,
  prev,
  scope,
}: {
  r: number;
  row?: HeapObj;
  cols: number;
  ri?: number;
  ci?: number;
  prev?: HeapObj;
  scope: string;
}) {
  return (
    <>
      <span className={clsx("self-center text-right font-mono text-[10px] pr-1", r === ri ? "text-coral font-bold" : "text-dim")}>{r}</span>
      {Array.from({ length: cols }, (_, c) => {
        const it = row?.items?.[c];
        return (
          <Cell
            key={c}
            changed={!!prev && !!it && !sameVal(prev.items?.[c], it)}
            highlight={r === ri && c === ci ? "coral" : r === ri || (ri === undefined && c === ci) ? "violet" : (ri !== undefined && c === ci) ? "cyan" : null}
            layoutKey={`${scope}-m-${row?.id}-${c}`}
          >
            {it ? <Prim v={it} /> : <span className="text-dim">·</span>}
          </Cell>
        );
      })}
      <span className="self-center">{row && <BadgeChips id={row.id} />}</span>
    </>
  );
}

function StackView({ o }: { o: HeapObj }) {
  const { prevHeap, scope } = useViz();
  const items = o.items ?? [];
  const prevLen = prevHeap?.[o.id]?.items?.length ?? items.length;
  return (
    <div className="inline-flex flex-col items-start">
      <BadgeChips id={o.id} className="mb-1" />
      <div className="flex items-end gap-2">
        <div className="flex min-w-[5.5rem] flex-col-reverse items-stretch gap-1 rounded-b-xl border-x-2 border-b-2 border-violet/60 px-1.5 pb-1.5 pt-3">
          {items.length === 0 && <span className="py-2 text-center text-xs text-dim">empty</span>}
          {items.map((it, i) => (
            <Cell
              key={i}
              layoutKey={`${scope}-s-${o.id}-${i}`}
              changed={i >= prevLen}
              highlight={i === items.length - 1 ? "violet" : null}
              className="w-full"
            >
              <Prim v={it} />
            </Cell>
          ))}
        </div>
        {items.length > 0 && <span className="mb-[calc(var(--viz-cell)*0.3)] self-start pt-3 font-mono text-[10px] font-bold text-violet">← top</span>}
      </div>
      <span className="mt-1 font-mono text-[10px] text-dim">{o.cls ? o.cls.replace(/^C|^J/, "").toLowerCase() : "stack"} · size {items.length}</span>
    </div>
  );
}

function QueueView({ o }: { o: HeapObj }) {
  const items = o.items ?? [];
  const { scope } = useViz();
  return (
    <div className="inline-flex flex-col items-start">
      <BadgeChips id={o.id} className="mb-1" />
      <div className="flex items-center gap-2">
        <span className="font-mono text-[10px] font-bold text-cyan">front</span>
        <div className="flex items-center gap-1 rounded-xl border-y-2 border-cyan/50 px-1.5 py-1.5">
          {items.length === 0 && <span className="px-3 text-xs text-dim">empty</span>}
          {items.map((it, i) => (
            <Cell key={`${scope}-${keyOf(it) ?? i}-${i}`} layoutKey={`${scope}-qq-${o.id}-${keyOf(it)}`} highlight={i === 0 ? "cyan" : null}>
              <Inner v={it} depth={1} />
            </Cell>
          ))}
        </div>
        <span className="font-mono text-[10px] font-bold text-dim">back</span>
      </div>
      <span className="mt-1 font-mono text-[10px] text-dim">{o.cls && o.cls !== "CQueue" ? o.cls : "queue"} · size {items.length}</span>
    </div>
  );
}

function MapView({ o, depth }: { o: HeapObj; depth: number }) {
  const { prevHeap } = useViz();
  const prev = prevHeap?.[o.id];
  const entries = o.entries ?? [];
  return (
    <div className="inline-flex flex-col">
      <BadgeChips id={o.id} className="mb-1" />
      <div className="overflow-hidden rounded-xl border border-line-2">
        <div className="grid grid-cols-[auto_auto_auto] text-[10px] uppercase tracking-wider text-dim bg-ink-2/80">
          <span className="px-2.5 py-1">key</span>
          <span />
          <span className="px-2.5 py-1">value</span>
        </div>
        {entries.length === 0 && <div className="px-3 py-2 text-xs text-dim">empty {o.cls ?? "map"}</div>}
        {entries.map((e, i) => {
          const k = keyOf(e.k);
          const pe = prev?.entries?.find((x) => keyOf(x.k) === k);
          const changed = !!prev && (!pe || !sameVal(pe.v, e.v));
          return (
            <div key={k ?? i} className={clsx("grid grid-cols-[auto_auto_auto] items-center border-t border-line", changed && "sv-flash")}>
              <span className="px-2.5 py-1.5 font-semibold">
                <Inner v={e.k} depth={depth} />
              </span>
              <span className="text-xs text-coral">→</span>
              <span className="px-2.5 py-1.5">
                <Inner v={e.v} depth={depth} />
              </span>
            </div>
          );
        })}
      </div>
      <span className="mt-1 font-mono text-[10px] text-dim">
        {o.cls === "unordered_map" || o.cls === "HashMap" || o.cls === "dict" || o.cls === "Map" ? o.cls : "hash map"} · {entries.length} entr{entries.length === 1 ? "y" : "ies"}
      </span>
    </div>
  );
}

function SetView({ o, depth }: { o: HeapObj; depth: number }) {
  const items = o.items ?? [];
  const { scope } = useViz();
  return (
    <div className="inline-flex flex-col">
      <BadgeChips id={o.id} className="mb-1" />
      <div className="flex flex-wrap items-center gap-1">
        <span className="text-lg text-dim">{"{"}</span>
        {items.map((it, i) => (
          <Cell key={keyOf(it) ?? i} layoutKey={`${scope}-set-${o.id}-${keyOf(it)}`} className="!rounded-full">
            <Inner v={it} depth={depth} />
          </Cell>
        ))}
        <span className="text-lg text-dim">{"}"}</span>
      </div>
      <span className="mt-1 font-mono text-[10px] text-dim">{o.cls ?? "set"} · size {items.length}</span>
    </div>
  );
}

function ObjectView({ o, depth }: { o: HeapObj; depth: number }) {
  return (
    <div className="inline-flex flex-col">
      <BadgeChips id={o.id} className="mb-1" />
      <div className="rounded-xl border border-violet/40 bg-violet/[0.06]">
        <div className="border-b border-violet/30 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#c9bcff]">{o.cls ?? "object"}</div>
        <div className="flex flex-col gap-1 p-2">
          {(o.entries ?? []).length === 0 && <span className="text-xs text-dim">{"{ }"}</span>}
          {(o.entries ?? []).map((e, i) => (
            <div key={i} className="flex items-center gap-2 text-sm">
              <span className="font-mono text-xs text-mute">{keyOf(e.k)}</span>
              <span className="text-dim">:</span>
              <Inner v={e.v} depth={depth} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* --------------------------- linked list --------------------------- */

function ListView({ o }: { o: HeapObj }) {
  const { heap, scope, morph } = useViz();
  const nodes: HeapObj[] = [];
  const seen = new Set<number>();
  let cur: HeapObj | undefined = o;
  let cycleTo: number | null = null;
  while (cur && nodes.length < 40) {
    if (seen.has(cur.id)) {
      cycleTo = cur.id;
      break;
    }
    seen.add(cur.id);
    nodes.push(cur);
    const nx = field(cur, "next");
    cur = nx?.t === "ref" ? heap[nx.id] : undefined;
    if (cur && !isListNode(cur)) cur = undefined;
  }
  const Wrap = morph ? motion.div : "div";
  return (
    <div className="flex flex-wrap items-end gap-y-8 pt-6">
      {nodes.map((n, i) => (
        <div key={n.id} className="flex items-end">
          <Wrap
            {...(morph ? { layout: "position", layoutId: `${scope}-ln-${n.id}`, transition: SPRING } : {})}
            className="relative flex flex-col items-center"
          >
            <BadgeChips id={n.id} className="absolute bottom-full left-1/2 mb-1 w-max -translate-x-1/2 flex-nowrap justify-center" />
            <div className="flex h-[var(--viz-cell)] overflow-hidden rounded-xl border border-violet/60 bg-gradient-to-b from-violet/20 to-violet/5 shadow-[0_6px_20px_-10px_rgba(124,92,255,.8)]">
              <span className="flex min-w-[var(--viz-cell)] items-center justify-center px-2 text-sm font-bold">
                <Prim v={nodeValue(n)} />
              </span>
              <span className="flex w-6 items-center justify-center border-l border-violet/40 bg-ink/40">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan" />
              </span>
            </div>
          </Wrap>
          {(
            <span className="mx-1 mb-[calc(var(--viz-cell)/2-7px)] flex items-center text-cyan">
              <svg width="26" height="14" viewBox="0 0 26 14">
                <path d="M0 7 H20" stroke="currentColor" strokeWidth="2" />
                <path d="M18 2 L25 7 L18 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
              </svg>
            </span>
          )}
        </div>
      ))}
      {cycleTo !== null ? (
        <span className="mb-[calc(var(--viz-cell)/2-9px)] whitespace-nowrap rounded-md border border-coral/40 bg-coral/10 px-2 py-0.5 font-mono text-xs text-coral">
          ↺ back to {formatPrim(nodeValue(nodes.find((n) => n.id === cycleTo)!))}
        </span>
      ) : (
        <span className="mb-[calc(var(--viz-cell)/2-9px)] rounded-md border border-dashed border-line-2 px-2 py-0.5 font-mono text-xs text-dim">null</span>
      )}
    </div>
  );
}

/* ------------------------------ tree ------------------------------- */

function TreeView({ o }: { o: HeapObj }) {
  const { heap, badges: all, rootName, frameIndex } = useViz();
  const badges = new Map([...all].map(([k, v]) => [k, v.filter((b) => !(b.name === rootName && b.frameIndex === frameIndex))] as const).filter(([, v]) => v.length));
  type P = { n: HeapObj; x: number; d: number; parent?: number };
  const placed: P[] = [];
  let order = 0;
  const seen = new Set<number>();
  const walk = (n: HeapObj | undefined, d: number, parent?: number) => {
    if (!n || seen.has(n.id) || placed.length > 63 || d > 8) return;
    seen.add(n.id);
    const l = field(n, "left");
    const r = field(n, "right");
    walk(l?.t === "ref" && isTreeNode(heap[l.id]) ? heap[l.id] : undefined, d + 1, n.id);
    placed.push({ n, x: order++, d, parent });
    walk(r?.t === "ref" && isTreeNode(heap[r.id]) ? heap[r.id] : undefined, d + 1, n.id);
  };
  walk(o, 0);
  const W = 50;
  const H = 66;
  const R = 18;
  const depth = Math.max(...placed.map((p) => p.d));
  const width = Math.max(1, placed.length) * W + 20;
  const height = (depth + 1) * H + 14;
  const pos = new Map(placed.map((p) => [p.n.id, { x: p.x * W + W / 2 + 10, y: p.d * H + 30 }]));
  return (
    <svg width={width} height={height} className="overflow-visible">
      {placed.map((p) =>
        p.parent !== undefined ? (
          <motion.line
            key={`e${p.n.id}`}
            initial={false}
            animate={{ x1: pos.get(p.parent)!.x, y1: pos.get(p.parent)!.y, x2: pos.get(p.n.id)!.x, y2: pos.get(p.n.id)!.y }}
            transition={SPRING}
            stroke="#3b4280"
            strokeWidth={2}
          />
        ) : null,
      )}
      {placed.map((p) => {
        const { x, y } = pos.get(p.n.id)!;
        const b = badges.get(p.n.id);
        const active = b?.some((z) => z.active);
        return (
          <g key={p.n.id} transform={`translate(${x},${y})`} className="sv-fade">
            <circle r={R} fill={active ? "rgba(255,107,74,.22)" : "rgba(124,92,255,.18)"} stroke={active ? "#FF6B4A" : b ? "#7C5CFF" : "#4a4f86"} strokeWidth={2} />
            <text textAnchor="middle" dy="0.35em" fill="#fff" fontFamily="JetBrains Mono, monospace" fontSize={12} fontWeight={700}>
              {formatPrim(nodeValue(p.n)).slice(0, 5)}
            </text>
            {b && (
              <text textAnchor="middle" y={-R - 6} fill={active ? "#FF6B4A" : "#c9bcff"} fontFamily="JetBrains Mono, monospace" fontSize={9.5} fontWeight={700}>
                {b.map((z) => z.name).join(",")}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/* ------------------------------ graph ------------------------------ */

function GraphView({ o, name }: { o: HeapObj; name: string }) {
  const { heap, visited, current } = useViz();
  const g = graphOf(o, heap, name)!;
  // layered layout by BFS from the first key
  const layer = new Map<string, number>();
  const first = g.keys[0];
  layer.set(first, 0);
  const q = [first];
  while (q.length) {
    const k = q.shift()!;
    for (const n of g.adj[k] ?? []) {
      if (!layer.has(n) && g.keys.includes(n)) {
        layer.set(n, layer.get(k)! + 1);
        q.push(n);
      }
    }
  }
  let maxL = Math.max(0, ...layer.values());
  for (const k of g.keys) if (!layer.has(k)) layer.set(k, ++maxL);
  const byLayer: string[][] = [];
  for (const k of g.keys) (byLayer[layer.get(k)!] ??= []).push(k);
  const maxRow = Math.max(...byLayer.map((l) => l?.length ?? 0));
  const CW = 92;
  const RH = 64;
  const width = byLayer.length * CW + 10;
  const height = maxRow * RH + 10;
  const pos = new Map<string, { x: number; y: number }>();
  byLayer.forEach((ks, li) =>
    ks?.forEach((k, i) => pos.set(k, { x: li * CW + 40, y: (height - ks.length * RH) / 2 + i * RH + RH / 2 })),
  );
  const edges: { a: string; b: string; both: boolean }[] = [];
  const has = (a: string, b: string) => (g.adj[a] ?? []).includes(b);
  for (const a of g.keys)
    for (const b of g.adj[a] ?? []) {
      if (!pos.has(b)) continue;
      const both = has(b, a);
      if (both && a > b) continue;
      edges.push({ a, b, both });
    }
  const R = 19;
  return (
    <svg width={width} height={height} className="overflow-visible">
      <defs>
        <marker id={`arrow-${o.id}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="#5b62a6" />
        </marker>
      </defs>
      {edges.map(({ a, b, both }) => {
        const p = pos.get(a)!;
        const r = pos.get(b)!;
        const dx = r.x - p.x;
        const dy = r.y - p.y;
        const len = Math.hypot(dx, dy) || 1;
        const hot = (visited.has(a) || current.has(a)) && visited.has(b);
        return (
          <line
            key={`${a}-${b}`}
            x1={p.x + (dx / len) * R}
            y1={p.y + (dy / len) * R}
            x2={r.x - (dx / len) * (R + 2)}
            y2={r.y - (dy / len) * (R + 2)}
            stroke={hot ? "#22D3EE" : "#3b4280"}
            strokeWidth={hot ? 2.4 : 2}
            markerEnd={both ? undefined : `url(#arrow-${o.id})`}
          />
        );
      })}
      {g.keys.map((k) => {
        const { x, y } = pos.get(k)!;
        const isCur = current.has(k);
        const isVis = visited.has(k);
        return (
          <g key={k} transform={`translate(${x},${y})`}>
            {isCur && <circle r={R + 6} fill="none" stroke="#FF6B4A" strokeOpacity={0.45} strokeWidth={2} />}
            <circle
              r={R}
              fill={isCur ? "#FF6B4A" : isVis ? "rgba(34,211,238,.25)" : "rgba(124,92,255,.15)"}
              stroke={isCur ? "#FF8A6E" : isVis ? "#22D3EE" : "#4a4f86"}
              strokeWidth={2}
              style={{ transition: "all 300ms ease" }}
            />
            <text textAnchor="middle" dy="0.35em" fill="#fff" fontFamily="JetBrains Mono, monospace" fontSize={12} fontWeight={700}>
              {k.slice(0, 4)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------ */

export function ValueView({ v, name, depth = 0, compact }: { v: Val; name: string; depth?: number; compact?: boolean }) {
  const { heap } = useViz();
  if (v.t !== "ref") return <Prim v={v} />;
  const o = heap[v.id];
  if (!o) return <span className="font-mono text-xs text-dim">…</span>;
  const shape = classify(v, heap, name);
  if (compact) {
    if (shape === "list" || shape === "tree" || (shape === "object" && depth > 1))
      return (
        <span className="rounded-md bg-violet/20 px-1.5 py-0.5 font-mono text-[11px] text-[#d9cfff]">
          {o.cls ?? "obj"}({formatPrim(nodeValue(o))})
        </span>
      );
  }
  switch (shape) {
    case "array":
      return <ArrayView o={o} depth={depth} name={name} />;
    case "matrix":
      return <MatrixView o={o} />;
    case "stack":
      return <StackView o={o} />;
    case "queue":
      return <QueueView o={o} />;
    case "map":
      return <MapView o={o} depth={depth} />;
    case "set":
      return <SetView o={o} depth={depth} />;
    case "list":
      return <ListView o={o} />;
    case "tree":
      return <TreeView o={o} />;
    case "graph":
      return <GraphView o={o} name={name} />;
    default:
      return <ObjectView o={o} depth={depth} />;
  }
}

export function shapeLabel(v: Val, heap: Record<number, HeapObj>, name: string) {
  const s = classify(v, heap, name);
  const o = v.t === "ref" ? heap[v.id] : undefined;
  switch (s) {
    case "list":
      return "linked list";
    case "tree":
      return "binary tree";
    case "matrix":
      return `${o?.items?.length}×${Math.max(0, ...(o?.items ?? []).map((r) => (r.t === "ref" ? (heap[r.id]?.items?.length ?? 0) : 0)))} matrix`;
    case "array":
      return `${o?.cls ?? (o?.kind === "tuple" ? "tuple" : "array")} [${o?.items?.length}]`;
    case "map":
      return "hash map";
    case "object":
      return o?.cls ?? "object";
    default:
      return s;
  }
}

export { isListNode, isTreeNode };

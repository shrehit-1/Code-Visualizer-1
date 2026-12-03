import type { Frame, HeapObj, Step, Val } from "./engine/types";

export type Shape =
  | "prim"
  | "fn"
  | "array"
  | "matrix"
  | "stack"
  | "queue"
  | "list"
  | "tree"
  | "graph"
  | "map"
  | "set"
  | "object";

const STACK_CLS = /^(CStack|JStack|Stack|stack)$/;
const QUEUE_CLS = /^(CQueue|deque|LinkedList|Queue|ArrayDeque|queue)$/;

export const keyOf = (v: Val): string | null => {
  switch (v.t) {
    case "num":
      return String(v.v);
    case "str":
      return v.v;
    case "bool":
      return String(v.v);
    default:
      return null;
  }
};

const entryKey = (o: HeapObj, k: string) => o.entries?.find((e) => keyOf(e.k) === k);
export const field = (o: HeapObj | undefined, k: string): Val | undefined => (o ? entryKey(o, k)?.v : undefined);

export function isListNode(o?: HeapObj) {
  return !!o && o.kind === "object" && !!entryKey(o, "next") && !entryKey(o, "left");
}
export function isTreeNode(o?: HeapObj) {
  return !!o && o.kind === "object" && !!entryKey(o, "left") && !!entryKey(o, "right");
}

/** the display value of a node (val / value / data / key / first primitive field) */
export function nodeValue(o: HeapObj): Val {
  for (const k of ["val", "value", "data", "key", "item"]) {
    const v = field(o, k);
    if (v) return v;
  }
  const first = o.entries?.find((e) => !["next", "left", "right", "prev"].includes(keyOf(e.k) ?? ""));
  return first?.v ?? { t: "undef" };
}

export function graphOf(o: HeapObj, heap: Record<number, HeapObj>, name: string) {
  // object/dict/map of key -> list of neighbour keys
  if ((o.kind === "map" || o.kind === "object") && (o.entries?.length ?? 0) >= 2) {
    const keys = o.entries!.map((e) => keyOf(e.k));
    if (keys.some((k) => k === null)) return null;
    const adj: Record<string, string[]> = {};
    let hits = 0;
    let total = 0;
    for (const e of o.entries!) {
      if (e.v.t !== "ref") return null;
      const lst = heap[e.v.id];
      if (!lst || !(lst.kind === "array" || lst.kind === "set" || lst.kind === "tuple")) return null;
      const ns = (lst.items ?? []).map(keyOf);
      if (ns.some((n) => n === null)) return null;
      adj[keyOf(e.k)!] = ns as string[];
      total += ns.length;
      hits += ns.filter((n) => keys.includes(n)).length;
    }
    if (total === 0 || hits / total < 0.6) return null;
    return { keys: keys as string[], adj };
  }
  // array of arrays named like a graph
  if (o.kind === "array" && /graph|adj/i.test(name) && o.items?.length) {
    const adj: Record<string, string[]> = {};
    const keys = o.items.map((_, i) => String(i));
    for (let i = 0; i < o.items.length; i++) {
      const it = o.items[i];
      if (it.t !== "ref" || heap[it.id]?.kind !== "array") return null;
      adj[String(i)] = (heap[it.id].items ?? []).map((x) => keyOf(x) ?? "?");
    }
    return { keys, adj };
  }
  return null;
}

export function classify(v: Val, heap: Record<number, HeapObj>, name = ""): Shape {
  if (v.t === "fn") return "fn";
  if (v.t !== "ref") return "prim";
  const o = heap[v.id];
  if (!o) return "prim";
  if (isListNode(o)) return "list";
  if (isTreeNode(o)) return "tree";
  if (graphOf(o, heap, name)) return "graph";
  if (o.kind === "set") return "set";
  if (o.kind === "map") return "map";
  if (o.kind === "array" || o.kind === "tuple") {
    if (STACK_CLS.test(o.cls ?? "") || /stack|^st$/i.test(name)) return "stack";
    if (QUEUE_CLS.test(o.cls ?? "") || /queue|^q$/i.test(name)) return "queue";
    const items = o.items ?? [];
    if (
      items.length > 0 &&
      items.every((x) => x.t === "ref" && heap[x.id]?.kind === "array" && (heap[x.id].items ?? []).every((y) => y.t !== "ref"))
    )
      return "matrix";
    return "array";
  }
  if (o.cls === "unordered_map") return "map";
  return "object";
}

/* ------------------------------------------------------------------ */
/* Cross-frame pointer plan                                            */
/* ------------------------------------------------------------------ */

export interface Badge {
  name: string;
  frameIndex: number;
  active: boolean;
}

export interface PointerInfo {
  targetId: number;
  /** e.g. "head.next" or "grid[2]" */
  path: string;
  ownerFrame: string;
  sameFrame: boolean;
}

export interface Plan {
  pointers: Map<string, PointerInfo>;
  badges: Map<number, Badge[]>;
  /** frame index that renders the structure with this root heap id */
  ownerOf: Map<number, number>;
}

export const varKey = (fi: number, name: string) => `${fi}:${name}`;

function reach(id: number, heap: Record<number, HeapObj>) {
  const paths = new Map<number, string>();
  paths.set(id, "");
  const q = [id];
  while (q.length && paths.size < 800) {
    const cur = q.shift()!;
    const o = heap[cur];
    if (!o) continue;
    const base = paths.get(cur)!;
    const visit = (v: Val, seg: string) => {
      if (v.t === "ref" && !paths.has(v.id)) {
        paths.set(v.id, base + seg);
        q.push(v.id);
      }
    };
    o.items?.forEach((v, i) => visit(v, `[${i}]`));
    o.entries?.forEach((e) => {
      const k = keyOf(e.k);
      const seg = o.kind === "object" && k && /^[A-Za-z_]\w*$/.test(k) ? `.${k}` : `[${k ?? "…"}]`;
      visit(e.v, seg);
    });
  }
  return paths;
}

export function buildPlan(step: Step): Plan {
  const { frames, heap } = step;
  const refs: { fi: number; vi: number; name: string; id: number; frame: Frame }[] = [];
  frames.forEach((f, fi) =>
    f.vars.forEach((v, vi) => {
      if (v.val.t === "ref") refs.push({ fi, vi, name: v.name, id: v.val.id, frame: f });
    }),
  );
  const reaches = new Map<number, Map<number, string>>();
  const getReach = (id: number) => {
    let r = reaches.get(id);
    if (!r) {
      r = reach(id, heap);
      reaches.set(id, r);
    }
    return r;
  };
  const pointers = new Map<string, PointerInfo>();
  const badges = new Map<number, Badge[]>();
  const ownerOf = new Map<number, number>();
  const active = frames.length - 1;
  const before = (a: (typeof refs)[0], b: (typeof refs)[0]) => a.fi < b.fi || (a.fi === b.fi && a.vi < b.vi);

  const reachesU = (v: (typeof refs)[0], u: (typeof refs)[0]) => {
    if (v === u || !getReach(v.id).has(u.id)) return false;
    const mutual = getReach(u.id).has(v.id);
    return !mutual || before(v, u);
  };
  // pass 1: roots are variables that no other variable reaches
  const isRoot = new Map(refs.map((u) => [u, !refs.some((v) => reachesU(v, u))]));
  // pass 2: every other variable points into the outermost root that reaches it
  for (const u of refs) {
    if (isRoot.get(u)) {
      if (!ownerOf.has(u.id)) ownerOf.set(u.id, u.fi);
    } else {
      const root = refs.find((v) => isRoot.get(v) && reachesU(v, u)) ?? refs.find((v) => reachesU(v, u))!;
      pointers.set(varKey(u.fi, u.name), {
        targetId: u.id,
        path: root.name + (getReach(root.id).get(u.id) ?? ""),
        ownerFrame: root.frame.name,
        sameFrame: root.fi === u.fi,
      });
    }
    const list = badges.get(u.id) ?? [];
    list.push({ name: u.name, frameIndex: u.fi, active: u.fi === active });
    badges.set(u.id, list);
  }
  return { pointers, badges, ownerOf };
}

/** numeric variables that look like indexes, from the given frames */
export function indexVars(frames: Frame[]) {
  const out: { name: string; value: number; active: boolean }[] = [];
  const re = /^(i|j|k|l|r|lo|hi|mid|left|right|start|end|idx|index|top|front|rear|slow|fast|p|q|a|b|row|col|x|y)$/;
  frames.forEach((f, fi) => {
    for (const v of f.vars) {
      if (v.val.t === "num" && Number.isInteger(v.val.v) && re.test(v.name)) {
        out.push({ name: v.name, value: v.val.v, active: fi === frames.length - 1 });
      }
    }
  });
  return out;
}

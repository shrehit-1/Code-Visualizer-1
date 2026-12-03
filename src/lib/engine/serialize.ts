import type { HeapObj, Val } from "./types";

export const CMAP = Symbol.for("stepviz.cmap");
const MAX_ITEMS = 200;

/**
 * Converts live JS values into the heap model used by the visualizer.
 * Object identity is preserved across steps via a WeakMap so the UI can
 * animate the same node as it moves.
 */
export class Serializer {
  private ids = new WeakMap<object, number>();
  private next = 1;

  idOf(o: object) {
    let id = this.ids.get(o);
    if (!id) {
      id = this.next++;
      this.ids.set(o, id);
    }
    return id;
  }

  snapshot(roots: unknown[]): { vals: Val[]; heap: Record<number, HeapObj> } {
    const heap: Record<number, HeapObj> = {};
    const vals = roots.map((r) => this.val(r, heap, 0));
    return { vals, heap };
  }

  val(v: unknown, heap: Record<number, HeapObj>, depth: number): Val {
    switch (typeof v) {
      case "number":
        return { t: "num", v };
      case "bigint":
        return { t: "num", v: Number(v) };
      case "string":
        return { t: "str", v };
      case "boolean":
        return { t: "bool", v };
      case "undefined":
        return { t: "undef" };
      case "symbol":
        return { t: "str", v: v.toString() };
      case "function":
        return { t: "fn", name: (v as { name?: string }).name || "anonymous" };
    }
    if (v === null) return { t: "null" };
    const o = v as object;
    const id = this.idOf(o);
    if (!heap[id] && depth < 60) this.fill(id, o, heap, depth + 1);
    return { t: "ref", id };
  }

  private fill(id: number, o: object, heap: Record<number, HeapObj>, depth: number) {
    const underlying = (o as Record<symbol, unknown>)[CMAP] as Map<unknown, unknown> | undefined;
    const ctor = underlying ? "unordered_map" : (o as { constructor?: { name?: string } }).constructor?.name;
    if (underlying instanceof Map) {
      const obj: HeapObj = { id, kind: "map", cls: "unordered_map", entries: [] };
      heap[id] = obj;
      for (const [k, val] of underlying) {
        if (obj.entries!.length >= MAX_ITEMS) break;
        obj.entries!.push({ k: this.val(k, heap, depth), v: this.val(val, heap, depth) });
      }
      return;
    }
    if (Array.isArray(o)) {
      const obj: HeapObj = { id, kind: "array", cls: ctor && ctor !== "Array" ? ctor : undefined, items: [] };
      heap[id] = obj;
      const n = Math.min(o.length, MAX_ITEMS);
      for (let i = 0; i < n; i++) obj.items!.push(this.val(o[i], heap, depth));
      return;
    }
    if (o instanceof Map) {
      const obj: HeapObj = { id, kind: "map", cls: ctor && ctor !== "Map" ? ctor : "Map", entries: [] };
      heap[id] = obj;
      for (const [k, val] of o) {
        if (obj.entries!.length >= MAX_ITEMS) break;
        obj.entries!.push({ k: this.val(k, heap, depth), v: this.val(val, heap, depth) });
      }
      return;
    }
    if (o instanceof Set) {
      const obj: HeapObj = { id, kind: "set", cls: ctor && ctor !== "Set" ? ctor : "Set", items: [] };
      heap[id] = obj;
      for (const val of o) {
        if (obj.items!.length >= MAX_ITEMS) break;
        obj.items!.push(this.val(val, heap, depth));
      }
      return;
    }
    const obj: HeapObj = {
      id,
      kind: "object",
      cls: ctor && ctor !== "Object" ? ctor : undefined,
      entries: [],
    };
    heap[id] = obj;
    for (const k of Object.keys(o)) {
      if (obj.entries!.length >= MAX_ITEMS) break;
      if (k.startsWith("__sv")) continue;
      obj.entries!.push({ k: { t: "str", v: k }, v: this.val((o as Record<string, unknown>)[k], heap, depth) });
    }
  }
}

export function formatPrim(v: Val): string {
  switch (v.t) {
    case "num":
      return Number.isInteger(v.v) ? String(v.v) : String(Math.round(v.v * 1e6) / 1e6);
    case "str":
      return JSON.stringify(v.v);
    case "bool":
      return String(v.v);
    case "null":
      return "null";
    case "undef":
      return "undefined";
    case "fn":
      return `ƒ ${v.name}`;
    case "ref":
      return `#${v.id}`;
  }
}

/** JS-style display string used by console.log */
export function displayValue(v: unknown, seen = new Set<unknown>()): string {
  if (typeof v === "string") return v;
  return inspect(v, seen, 0);
}

function inspect(v: unknown, seen: Set<unknown>, depth: number): string {
  if (typeof v === "string") return depth === 0 ? v : `'${v}'`;
  if (typeof v === "function") return `[Function: ${v.name || "anonymous"}]`;
  if (v === null || typeof v !== "object") return String(v);
  if (seen.has(v)) return "[Circular]";
  if (depth > 4) return "[Object]";
  seen.add(v);
  try {
    const underlying = (v as Record<symbol, unknown>)[CMAP];
    if (underlying instanceof Map) v = underlying;
    if (Array.isArray(v)) return `[ ${v.map((x) => inspect(x, seen, depth + 1)).join(", ")} ]`;
    if (v instanceof Map)
      return `Map(${v.size}) { ${[...v].map(([k, x]) => `${inspect(k, seen, depth + 1)} => ${inspect(x, seen, depth + 1)}`).join(", ")} }`;
    if (v instanceof Set) return `Set(${v.size}) { ${[...v].map((x) => inspect(x, seen, depth + 1)).join(", ")} }`;
    const ctor = (v as { constructor?: { name?: string } }).constructor?.name;
    const body = Object.keys(v as object)
      .map((k) => `${k}: ${inspect((v as Record<string, unknown>)[k], seen, depth + 1)}`)
      .join(", ");
    return `${ctor && ctor !== "Object" ? ctor + " " : ""}{ ${body} }`;
  } finally {
    seen.delete(v);
  }
}

import { CMAP, displayValue } from "./serialize";
import { runJavaScript } from "./runtime";
import type { Trace } from "./types";

/**
 * StepViz C/C++ and Java simulator.
 *
 * This is a deliberately small, line-preserving lowering from a teaching
 * subset of C++ / Java to JavaScript. The lowered program runs on the same
 * step interpreter as JavaScript, so line numbers, call frames and heap
 * diagrams line up with the original source. It supports: primitive and
 * STL/collection declarations, arrays and initializer lists, structs/classes
 * with fields + constructors, functions/static methods, cout/printf/
 * System.out, and the common stack/queue/vector/map/set operations.
 */

const PRIMS = [
  "int", "long", "short", "double", "float", "char", "bool", "boolean", "string", "String",
  "auto", "var", "void", "size_t", "unsigned", "Integer", "Long", "Double", "Character", "Boolean",
];
const COLLECTIONS = [
  "vector", "stack", "queue", "deque", "unordered_map", "map", "unordered_set", "set", "pair",
  "ArrayList", "List", "LinkedList", "Queue", "Deque", "ArrayDeque", "Stack", "HashMap", "Map",
  "TreeMap", "HashSet", "Set", "TreeSet",
];
const INT_TYPES = new Set(["int", "long", "short", "size_t", "unsigned", "Integer", "Long"]);
const KEYWORDS = new Set(["if", "for", "while", "switch", "return", "else", "do", "catch", "new", "delete", "sizeof"]);

interface Masked {
  text: string;
  strings: string[];
}

function mask(line: string): Masked {
  const strings: string[] = [];
  const text = line.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, (m) => {
    strings.push(m);
    return `\u0001${strings.length - 1}\u0001`;
  });
  return { text, strings };
}
const unmask = (s: string, strings: string[]) => s.replace(/\u0001(\d+)\u0001/g, (_, i) => strings[+i]);

function splitTop(s: string, sep: string, angle = sep !== "<<"): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  const open = angle ? "([{<" : "([{";
  const close = angle ? ")]}>" : ")]}";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (open.includes(c)) depth++;
    if (close.includes(c)) depth--;
    if (depth === 0 && s.startsWith(sep, i)) {
      out.push(cur);
      cur = "";
      i += sep.length - 1;
      continue;
    }
    cur += c;
  }
  out.push(cur);
  return out;
}

/** strips a parameter list "int a, vector<int>& v" -> "a, v" */
function params(p: string): string {
  const cleaned = p.replace(/<[^<>]*(?:<[^<>]*>[^<>]*)*>/g, "");
  return cleaned
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => {
      const m = x.replace(/\[\s*\]/g, "").match(/(\w+)\s*(?:=.*)?$/);
      return m ? m[1] : x;
    })
    .join(", ");
}

/** Reads a type at the start of `s`; returns [type, rest] or null. */
function readType(s: string, userTypes: Set<string>): { base: string; full: string; rest: string; array: number } | null {
  const m = s.match(/^((?:(?:const|static|unsigned|signed|final|public|private|protected|struct)\s+)*)(?:std::)?([A-Za-z_]\w*)/);
  if (!m) return null;
  let base = m[2];
  if (base === "long" && /^long\s+long\b/.test(s.slice(m[1].length))) base = "long";
  if (!PRIMS.includes(base) && !COLLECTIONS.includes(base) && !userTypes.has(base)) return null;
  let i = m[0].length;
  if (base === "long" && s.slice(i).match(/^\s+long\b/)) i += s.slice(i).match(/^\s+long/)![0].length;
  // template args
  const rest0 = s.slice(i);
  const t = rest0.match(/^\s*</);
  if (t) {
    let depth = 0;
    let j = i + t[0].length - 1;
    for (; j < s.length; j++) {
      if (s[j] === "<") depth++;
      if (s[j] === ">") depth--;
      if (depth === 0) break;
    }
    if (depth !== 0) return null;
    i = j + 1;
  }
  let array = 0;
  for (;;) {
    const r = s.slice(i).match(/^\s*(\*|&|\[\s*\])/);
    if (!r) break;
    if (r[1].startsWith("[")) array++;
    i += r[0].length;
  }
  const rest = s.slice(i);
  if (!/^\s+[A-Za-z_]/.test(rest) && !/^[*&]/.test(s.slice(i - 1, i))) {
    if (!/^\s*[A-Za-z_]/.test(rest)) return null;
  }
  return { base, full: s.slice(0, i).trim(), rest: rest.trimStart(), array };
}

function defaultFor(base: string, full: string): string {
  if (/[*]/.test(full)) return "null";
  if (["string", "String"].includes(base)) return full.includes("String") ? "null" : '""';
  if (["bool", "boolean"].includes(base)) return "false";
  if (["char"].includes(base)) return "'\\0'";
  if (PRIMS.includes(base)) return "0";
  if (COLLECTIONS.includes(base)) return ctorFor(base, "");
  return "null";
}

function ctorFor(base: string, args: string): string {
  switch (base) {
    case "vector":
      return args ? `__fill(${args})` : "[]";
    case "stack":
      return "new CStack()";
    case "queue":
    case "deque":
      return "new CQueue()";
    case "unordered_map":
    case "map":
      return "__cmap()";
    case "unordered_set":
    case "set":
      return "new CSet()";
    case "ArrayList":
    case "List":
      return "new ArrayList()";
    case "LinkedList":
    case "Queue":
    case "Deque":
    case "ArrayDeque":
      return "new LinkedList()";
    case "Stack":
      return "new JStack()";
    case "HashMap":
    case "Map":
    case "TreeMap":
      return "new HashMap()";
    case "HashSet":
    case "Set":
    case "TreeSet":
      return "new HashSet()";
    default:
      return `new ${base}(${args})`;
  }
}

export function lowerCFamily(src: string, lang: "cpp" | "java"): string {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const userTypes = new Set<string>();
  for (const l of lines) {
    const m = l.match(/\b(?:struct|class)\s+([A-Z_a-z]\w*)/);
    if (m) userTypes.add(m[1]);
  }
  const intVars = new Set<string>();
  const out: string[] = [];
  let depth = 0;
  let initDepth = 0; // inside a multi-line brace initializer
  const classStack: { name: string; depth: number }[] = [];
  const removeClose: number[] = []; // depths whose closing brace should be removed (Java wrapper class)
  let inBlockComment = false;
  let hasMain = false;

  for (let raw of lines) {
    if (inBlockComment) {
      const end = raw.indexOf("*/");
      if (end < 0) {
        out.push("");
        continue;
      }
      inBlockComment = false;
      raw = " ".repeat(end + 2) + raw.slice(end + 2);
    }
    const { text: masked, strings } = mask(raw);
    let line = masked.replace(/\/\/.*$/, "");
    const bc = line.indexOf("/*");
    if (bc >= 0) {
      const e = line.indexOf("*/", bc);
      if (e >= 0) line = line.slice(0, bc) + line.slice(e + 2);
      else {
        line = line.slice(0, bc);
        inBlockComment = true;
      }
    }
    const opens = (line.match(/\{/g) || []).length;
    const closes = (line.match(/\}/g) || []).length;
    const indent = line.match(/^\s*/)![0];
    let body = line.trim();
    const startDepth = depth;
    depth += opens - closes;

    const emit = (s: string) => out.push(unmask(s, strings));

    if (!body) {
      emit("");
      continue;
    }
    // continuing a multi-line initializer
    if (initDepth > 0) {
      initDepth += opens - closes;
      emit(indent + body.replace(/\{/g, "[").replace(/\}/g, "]"));
      continue;
    }
    if (/^#|^using\s+namespace|^import\s|^package\s/.test(body)) {
      emit("");
      continue;
    }
    // closing brace of a removed wrapper class
    if (body.startsWith("}") && removeClose.includes(depth)) {
      removeClose.splice(removeClose.indexOf(depth), 1);
      emit(indent + body.slice(1).replace(/^;/, ""));
      continue;
    }
    while (classStack.length && depth <= classStack[classStack.length - 1].depth && body.startsWith("}")) {
      classStack.pop();
      body = body.replace(/^\};?/, "}");
      break;
    }

    // Java: public class Main {  -> removed wrapper
    if (lang === "java") {
      const wrap = body.match(/^(?:public\s+)?(?:final\s+)?class\s+(\w+)\s*\{$/);
      if (wrap && startDepth === 0 && /main\s*\(/.test(src) && wrap[1] === mainClass(src)) {
        removeClose.push(startDepth);
        emit("");
        continue;
      }
    }

    // struct/class declaration
    const cls = body.match(/^(?:(?:public|private|protected|static|final)\s+)*(?:struct|class)\s+(\w+)(?:\s+extends\s+(\w+))?\s*\{(.*)$/);
    if (cls) {
      classStack.push({ name: cls[1], depth: startDepth });
      emit(`${indent}class ${cls[1]}${cls[2] ? " extends " + cls[2] : ""} {${cls[3]}`);
      continue;
    }

    const inClass = classStack.length > 0 && startDepth === classStack[classStack.length - 1].depth + 1;
    const className = classStack[classStack.length - 1]?.name;

    if (inClass) {
      if (/^(public|private|protected)\s*:$/.test(body)) {
        emit("");
        continue;
      }
      // constructor with optional initializer list
      const ctor = body.match(new RegExp(`^(?:(?:public|private|protected)\\s+)?${className}\\s*\\(([^)]*)\\)\\s*(?::\\s*(.*?))?\\s*\\{(.*)$`));
      if (ctor) {
        const inits = ctor[2]
          ? splitTop(ctor[2], ",")
              .map((x) => x.trim().match(/^(\w+)\s*[({](.*)[)}]$/))
              .filter(Boolean)
              .map((m) => `this.${m![1]} = ${lowerExpr(m![2], lang) || "null"};`)
              .join(" ")
          : "";
        emit(`${indent}constructor(${params(ctor[1])}) {${inits ? " " + inits : ""}${lowerExpr(ctor[3], lang)}`);
        continue;
      }
      // method
      const meth = matchFunction(body, userTypes);
      if (meth) {
        emit(`${indent}${meth.isStatic ? "static " : ""}${meth.name}(${params(meth.params)}) {${lowerExpr(meth.tail, lang)}`);
        continue;
      }
      // field
      const t = readType(body, userTypes);
      if (t && /^\w+\s*(=.*)?;$/.test(t.rest)) {
        const fm = t.rest.match(/^(\w+)\s*(?:=\s*(.*))?;$/)!;
        emit(`${indent}${fm[1]} = ${fm[2] ? lowerExpr(fm[2], lang) : t.array ? "null" : defaultFor(t.base, t.full)};`);
        continue;
      }
    }

    // function definition (top level / static method)
    const fn = startDepth <= (removeClose.length ? 1 : 0) || !inClass ? matchFunction(body, userTypes) : null;
    if (fn && !inClass) {
      if (fn.name === "main") hasMain = true;
      emit(`${indent}function ${fn.name}(${params(fn.params)}) {${lowerExpr(fn.tail, lang)}`);
      continue;
    }

    // declarations
    const decl = lowerDeclaration(body, userTypes, lang, intVars);
    if (decl) {
      if (decl.openInit) initDepth = decl.openInit;
      emit(indent + decl.code);
      continue;
    }

    emit(indent + lowerStatement(body, lang, userTypes, intVars));
  }

  let js = out.join("\n");
  if (hasMain) js += lang === "java" ? "\nmain([]);" : "\nmain();";
  return js;
}

function mainClass(src: string): string | undefined {
  const m = src.match(/class\s+(\w+)[^{]*\{[\s\S]*?static\s+void\s+main/);
  return m?.[1];
}

function matchFunction(body: string, userTypes: Set<string>) {
  const m = body.match(
    /^((?:(?:public|private|protected|static|final|inline|virtual|synchronized)\s+)*)(?:<[^>]+>\s+)?([\w:]+(?:\s*<[^{}()]*>)?(?:\s*(?:\[\s*\]|\*|&))*)\s+(\w+)\s*\(([^)]*)\)\s*(?:const\s*)?(?:throws\s+[\w,\s]+)?\{(.*)$/,
  );
  if (!m) return null;
  const type = m[2].replace(/^std::/, "").match(/^\w+/)?.[0] ?? "";
  if (KEYWORDS.has(m[3]) || KEYWORDS.has(type)) return null;
  if (!PRIMS.includes(type) && !COLLECTIONS.includes(type) && !userTypes.has(type)) return null;
  return { name: m[3], params: m[4], tail: m[5], isStatic: /static/.test(m[1]) };
}

function lowerDeclaration(body: string, userTypes: Set<string>, lang: "cpp" | "java", intVars: Set<string>) {
  const t = readType(body, userTypes);
  if (!t) return null;
  if (!/^\w+\s*(=|;|,|\[|\(|\{)/.test(t.rest)) return null;
  if (/^\w+\s*\([^)]*\)\s*\{/.test(t.rest)) return null; // function, handled elsewhere
  const stmt = t.rest.replace(/;\s*$/, "");
  const trailing = t.rest.trimEnd().endsWith(";") ? ";" : "";
  const parts = splitTop(stmt, ",");
  let openInit = 0;
  const decls = parts.map((p) => {
    p = p.trim();
    // name[dims] = ...
    const m = p.match(/^(\w+)((?:\s*\[[^\]]*\])*)\s*(?:=\s*([\s\S]*)|\(([\s\S]*)\)|\{([\s\S]*)\})?$/);
    if (!m) return lowerExpr(p, lang);
    const [, name, dims, init, ctorArgs, braceInit] = m;
    if (INT_TYPES.has(t.base) && !t.array && !dims) intVars.add(name);
    let rhs: string;
    if (init !== undefined) {
      const trimmed = init.trim();
      if (trimmed.startsWith("{")) {
        const bal = (trimmed.match(/\{/g) || []).length - (trimmed.match(/\}/g) || []).length;
        if (bal > 0) openInit = bal;
        rhs = trimmed.replace(/\{/g, "[").replace(/\}/g, "]");
      } else {
        rhs = lowerExpr(trimmed, lang);
        if (INT_TYPES.has(t.base) && !t.array && /\//.test(rhs)) rhs = `Math.trunc(${rhs})`;
      }
    } else if (ctorArgs !== undefined) {
      rhs = ctorFor(t.base, lowerExpr(ctorArgs, lang));
    } else if (braceInit !== undefined) {
      rhs = t.base === "vector" ? `[${braceInit}]` : `new ${t.base}(${lowerExpr(braceInit, lang)})`;
    } else if (dims && dims.trim()) {
      const sizes = [...dims.matchAll(/\[([^\]]*)\]/g)].map((d) => d[1].trim()).filter(Boolean);
      rhs = sizes.length ? `__fill(${sizes.map((s) => lowerExpr(s, lang)).join(", ")}, ${defaultFor(t.base, t.full)})` : "[]";
    } else if (t.array) {
      rhs = "null";
    } else {
      rhs = defaultFor(t.base, t.full);
    }
    return `${name} = ${rhs}`;
  });
  return { code: `let ${decls.join(", ")}${trailing}`, openInit };
}

function lowerStatement(body: string, lang: "cpp" | "java", userTypes: Set<string>, intVars: Set<string>): string {
  // cout << a << b;   (possibly after a for/if header on the same line)
  const cout = body.match(/^(.*?)\b(?:std::)?(cout|cerr)\s*<<\s*(.*?);?\s*$/);
  if (cout) {
    const head = cout[1] ? lowerStatement(cout[1].trimEnd(), lang, userTypes, intVars) + " " : "";
    const parts = splitTop(cout[3], "<<").map((p) => p.trim()).filter(Boolean);
    return `${head}__cout(${parts
      .map((p) => (/^(std::)?endl$/.test(p) ? "__endl" : /^(std::)?boolalpha$/.test(p) ? "__boolalpha" : lowerExpr(p, lang)))
      .join(", ")});`;
  }
  if (/^(?:std::)?cin\b/.test(body)) return "throw new Error('Input (cin) is not supported in the simulator');";
  if (/^(delete|free)\b/.test(body)) return "";
  const retInit = body.match(/^return\s*\{(.*)\}\s*;$/);
  if (retInit) return `return [${lowerExpr(retInit[1], lang)}];`;
  // for headers
  let s = body.replace(/^((?:\}\s*)?(?:else\s+)?for\s*\()\s*([^;]*?)(:)\s*([^;]*?)\)/, (all, head, decl, _c, rest) => {
    const t = readType(decl.trim(), userTypes);
    if (!t) return all;
    return `${head}let ${t.rest.trim()} of ${rest})`;
  });
  s = s.replace(/^((?:\}\s*)?(?:else\s+)?for\s*\()\s*([^;]*);/, (all, head, init) => {
    const t = readType(init.trim(), userTypes);
    if (!t) return all;
    if (INT_TYPES.has(t.base)) t.rest.split(",").forEach((d: string) => intVars.add(d.trim().split(/\s|=/)[0]));
    return `${head}let ${lowerExpr(t.rest, lang)};`;
  });
  // integer assignment with division
  const asg = s.match(/^(\w+)\s*(=|\/=)\s*(.*);$/);
  if (asg && intVars.has(asg[1]) && /\//.test(asg[3] + asg[2])) {
    if (asg[2] === "/=") return `${asg[1]} = Math.trunc(${asg[1]} / (${lowerExpr(asg[3], lang)}));`;
    return `${asg[1]} = Math.trunc(${lowerExpr(asg[3], lang)});`;
  }
  return lowerExpr(s, lang);
}

export function lowerExpr(s: string, lang: "cpp" | "java"): string {
  if (!s) return s;
  let r = s
    .replace(/\bstd::/g, "")
    .replace(/->/g, ".")
    .replace(/\b(nullptr|NULL)\b/g, "null")
    .replace(/\bSystem\.out\.println\(/g, "__println(")
    .replace(/\bSystem\.out\.print\(/g, "__print(")
    .replace(/\bSystem\.out\.printf\(/g, "__printf(")
    .replace(/\bArrays\.toString\(/g, "__arrStr(")
    .replace(/\bArrays\.fill\(/g, "__arrFill(")
    .replace(/\bString\.valueOf\(/g, "String(")
    .replace(/\bInteger\.parseInt\(/g, "parseInt(")
    .replace(/\bInteger\.MAX_VALUE\b|\bINT_MAX\b/g, "2147483647")
    .replace(/\bInteger\.MIN_VALUE\b|\bINT_MIN\b/g, "(-2147483648)")
    .replace(/(?<![\w.])(max|min|abs|sqrt|pow|floor|ceil)\(/g, "Math.$1(")
    .replace(/\bMath\.Math\./g, "Math.")
    .replace(/\.push_back\(|\.emplace_back\(/g, ".push(")
    .replace(/\.pop_back\(\)/g, ".pop()")
    .replace(/\.(?:back|top)\(\)/g, ".at(-1)")
    .replace(/\.(?:size|length)\(\)/g, ".length")
    .replace(/\.toCharArray\(\)/g, '.split("")')
    .replace(/([\w\].)]+)\.(?:empty|isEmpty)\(\)/g, "($1.length === 0)")
    .replace(/([\w\].]+)\.equals\(([^()]*)\)/g, "($1 === $2)")
    .replace(/\bnew\s+(\w+)\s*<[^()]*>\s*\(/g, (_m, b) => (COLLECTIONS.includes(b) ? ctorFor(b, "").replace(/\(\)$/, "(") : `new ${b}(`))
    .replace(/\bnew\s+(?:int|long|double|float|char|boolean|bool|String)\s*\[\]\s*\{([^}]*)\}/g, "[$1]")
    .replace(/\bnew\s+(int|long|double|float|char|boolean|bool|String|\w+)\s*((?:\[[^\]]+\])+)/g, (_m, b, dims) => {
      const sizes = [...dims.matchAll(/\[([^\]]+)\]/g)].map((d: RegExpMatchArray) => d[1]);
      return `__fill(${sizes.join(", ")}, ${defaultFor(b, b)})`;
    })
    .replace(/\((?:int|long|double|float|char|long long)\)\s*/g, "")
    .replace(/\bswap\(([^,]+),\s*([^)]+)\)/g, "[$1, $2] = [$2, $1]")
    .replace(/(?<![\w.])printf\(/g, "__printf(")
    .replace(/(?<![\w.])puts\(/g, "__println(")
    .replace(/\bmake_pair\(/g, "__pair(")
    .replace(/\.first\b/g, "[0]")
    .replace(/\.second\b/g, "[1]");
  if (lang === "java") r = r.replace(/\bfinal\s+/g, "");
  return r;
}

/* ------------------------------------------------------------------ */
/* Runtime support classes injected as globals                         */
/* ------------------------------------------------------------------ */

class CStack<T> extends Array<T> {}
class CQueue<T> extends Array<T> {
  // C++ queue::pop removes the front element
  pop() {
    return this.shift();
  }
  front() {
    return this[0];
  }
}
class CSet<T> extends Set<T> {
  insert(v: T) {
    this.add(v);
  }
  count(v: T) {
    return this.has(v) ? 1 : 0;
  }
  erase(v: T) {
    this.delete(v);
  }
  get length() {
    return this.size;
  }
}
class ArrayList<T> extends Array<T> {
  add(a: T | number, b?: T) {
    if (b !== undefined) this.splice(a as number, 0, b);
    else this.push(a as T);
    return true;
  }
  get(i: number) {
    return this[i];
  }
  set(i: number, v: T) {
    this[i] = v;
  }
  remove(i: number) {
    return this.splice(i, 1)[0];
  }
  contains(v: T) {
    return this.includes(v);
  }
  toString() {
    return `[${this.join(", ")}]`;
  }
}
class LinkedList<T> extends Array<T> {
  add(v: T) {
    this.push(v);
    return true;
  }
  offer(v: T) {
    this.push(v);
    return true;
  }
  addLast(v: T) {
    this.push(v);
  }
  addFirst(v: T) {
    this.unshift(v);
  }
  poll() {
    return this.length ? this.shift() : null;
  }
  pollFirst() {
    return this.poll();
  }
  pollLast() {
    return this.length ? Array.prototype.pop.call(this) : null;
  }
  remove() {
    return this.shift();
  }
  peek() {
    return this.length ? this[0] : null;
  }
  peekFirst() {
    return this.peek();
  }
  peekLast() {
    return this.length ? this[this.length - 1] : null;
  }
  toString() {
    return `[${this.join(", ")}]`;
  }
}
class JStack<T> extends Array<T> {
  peek() {
    return this[this.length - 1];
  }
  toString() {
    return `[${this.join(", ")}]`;
  }
}
class HashMap<K, V> extends Map<K, V> {
  put(k: K, v: V) {
    this.set(k, v);
  }
  get(k: K) {
    return super.has(k) ? super.get(k) : (null as V);
  }
  getOrDefault(k: K, d: V) {
    return super.has(k) ? super.get(k) : d;
  }
  containsKey(k: K) {
    return this.has(k);
  }
  remove(k: K) {
    this.delete(k);
  }
  keySet() {
    return [...this.keys()];
  }
  get length() {
    return this.size;
  }
  toString() {
    return `{${[...this].map(([k, v]) => `${k}=${v}`).join(", ")}}`;
  }
}
class HashSet<T> extends Set<T> {
  contains(v: T) {
    return this.has(v);
  }
  remove(v: T) {
    return this.delete(v);
  }
  get length() {
    return this.size;
  }
}

function makeCMap() {
  const m = new Map<unknown, unknown>();
  const norm = (k: string | symbol) => (typeof k === "string" && /^-?\d+$/.test(k) ? Number(k) : k);
  const methods: Record<string, unknown> = {
    count: (k: unknown) => (m.has(k) ? 1 : 0),
    find: (k: unknown) => (m.has(k) ? k : undefined),
    end: () => undefined,
    erase: (k: unknown) => m.delete(k),
    insert: (p: [unknown, unknown]) => m.set(p[0], p[1]),
    at: (k: unknown) => m.get(k),
    contains: (k: unknown) => m.has(k),
    [Symbol.iterator]: () => [...m].values(),
  };
  return new Proxy(
    {},
    {
      get(_t, p) {
        if (p === CMAP) return m;
        if (typeof p === "symbol" && p !== Symbol.iterator) return undefined;
        if (p === "constructor" || p === "toJSON" || p === "then" || p === "toString" || p === "valueOf") return undefined;
        if (p === "length") return m.size;
        if (typeof p === "string" && p in methods && !m.has(p)) return methods[p];
        if (p === Symbol.iterator) return methods[Symbol.iterator as unknown as string];
        const k = norm(p);
        if (!m.has(k)) m.set(k, 0); // C++ operator[] default-inserts
        return m.get(k);
      },
      set(_t, p, v) {
        m.set(norm(p), v);
        return true;
      },
      ownKeys() {
        return [];
      },
    },
  );
}

function fill(...args: unknown[]): unknown {
  const value = args[args.length - 1];
  const dims = args.slice(0, -1) as number[];
  if (dims.length === 0) return [];
  const build = (d: number): unknown[] =>
    Array.from({ length: dims[d] }, () => (d + 1 < dims.length ? build(d + 1) : Array.isArray(value) ? [...value] : value));
  return build(0);
}

function formatC(fmt: string, args: unknown[]) {
  let i = 0;
  return String(fmt).replace(/%(-?\d*)(?:\.(\d+))?(lld|ld|lf|d|i|f|s|c|u|%|n)/g, (_m, _w, prec, conv) => {
    if (conv === "%") return "%";
    if (conv === "n") return "\n";
    const a = args[i++];
    if (conv === "f" || conv === "lf") return Number(a).toFixed(prec ? +prec : 6);
    if (["d", "i", "ld", "lld", "u"].includes(conv)) return String(Math.trunc(Number(a)));
    return String(a);
  });
}

const BOOLALPHA = Symbol("boolalpha");

export function cfamilyGlobals(lang: "cpp" | "java", write: (s: string) => void) {
  let boolalpha = false;
  const show = (v: unknown): string => {
    if (lang === "cpp" && typeof v === "boolean" && !boolalpha) return v ? "1" : "0";
    if (typeof v === "number" && lang === "java" && !Number.isInteger(v)) return String(v);
    if (v === null) return "null";
    if (Array.isArray(v) || v instanceof Map || v instanceof Set) {
      if ((v as { toString: () => string }).toString !== Array.prototype.toString && !(v instanceof Set)) return String(v);
      return displayValue(v);
    }
    return displayValue(v);
  };
  return {
    __endl: "\n",
    __boolalpha: BOOLALPHA,
    __cout: (...parts: unknown[]) =>
      write(
        parts
          .map((p) => {
            if (p === BOOLALPHA) {
              boolalpha = true;
              return "";
            }
            return show(p);
          })
          .join(""),
      ),
    __printf: (fmt: string, ...args: unknown[]) => write(formatC(fmt, args)),
    __println: (v: unknown = "") => write(show(v) + "\n"),
    __print: (v: unknown) => write(show(v)),
    __arrStr: (a: unknown[]) => `[${a.join(", ")}]`,
    __arrFill: (a: unknown[], v: unknown) => a.fill(v),
    __fill: fill,
    __pair: (a: unknown, b: unknown) => [a, b],
    __cmap: makeCMap,
    CStack,
    CQueue,
    CSet,
    ArrayList,
    LinkedList,
    JStack,
    HashMap,
    HashSet,
  };
}

export function runCFamily(src: string, lang: "cpp" | "java"): Trace {
  let lowered: string;
  try {
    lowered = lowerCFamily(src, lang);
  } catch (e) {
    return {
      language: lang,
      code: src,
      steps: [{ line: 1, event: "error", frames: [], heap: {}, stdout: "", error: String(e) }],
      error: String(e),
      bytes: 0,
      simulated: true,
    };
  }
  const trace = runJavaScript(lowered, {
    globals: (write) => cfamilyGlobals(lang, write),
    language: lang,
    original: src,
    simulated: true,
  });
  if (trace.error?.startsWith("SyntaxError")) {
    trace.error = `Simulator could not understand this program (${trace.error.replace(/^SyntaxError: /, "")}). The C/C++ and Java simulator supports a teaching subset — see Docs → Languages.`;
    trace.steps[trace.steps.length - 1].error = trace.error;
  }
  return trace;
}

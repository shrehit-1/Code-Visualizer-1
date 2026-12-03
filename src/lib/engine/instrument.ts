import * as acorn from "acorn";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Node = any;

interface Ins {
  pos: number;
  text: string;
  /** opens sort outer-first, closes sort inner-first */
  kind: "open" | "close";
  depth: number;
  seq: number;
}

export interface Instrumented {
  code: string;
  names: string[][];
}

const EVAL = "const __svE=(__n)=>eval(__n);";

/**
 * Rewrites user JavaScript so that every statement reports a snapshot to the
 * `__sv` runtime, every function pushes/pops a call frame and every return
 * value is captured. Line structure is preserved (no newlines are inserted),
 * so reported line numbers match the user's source exactly.
 */
export function instrument(src: string): Instrumented {
  const ast = acorn.parse(src, {
    ecmaVersion: "latest",
    sourceType: "script",
    locations: true,
    preserveParens: true,
    allowReturnOutsideFunction: false,
  });
  const ins: Ins[] = [];
  let seq = 0;
  const add = (pos: number, text: string, kind: "open" | "close", depth: number) =>
    ins.push({ pos, text, kind, depth, seq: seq++ });

  const nameTables: string[][] = [];
  const nameIndex = new Map<string, number>();
  const intern = (names: string[]) => {
    const uniq = [...new Set(names)].filter((n) => !n.startsWith("__sv"));
    const key = uniq.join(",");
    let i = nameIndex.get(key);
    if (i === undefined) {
      i = nameTables.length;
      nameTables.push(uniq);
      nameIndex.set(key, i);
    }
    return i;
  };

  // scope chain within the current function: list of name lists
  type Scope = string[][];

  const patternNames = (p: Node, out: string[]) => {
    if (!p) return;
    switch (p.type) {
      case "Identifier":
        out.push(p.name);
        break;
      case "ObjectPattern":
        p.properties.forEach((pr: Node) => patternNames(pr.type === "RestElement" ? pr.argument : pr.value, out));
        break;
      case "ArrayPattern":
        p.elements.forEach((e: Node) => patternNames(e, out));
        break;
      case "RestElement":
        patternNames(p.argument, out);
        break;
      case "AssignmentPattern":
        patternNames(p.left, out);
        break;
    }
  };

  /** var declarations hoisted to the function scope */
  const hoistedVars = (body: Node): string[] => {
    const out: string[] = [];
    const visit = (n: Node) => {
      if (!n || typeof n.type !== "string") return;
      if (n.type.includes("Function") || n.type === "ClassBody") return;
      if (n.type === "VariableDeclaration" && n.kind === "var") n.declarations.forEach((d: Node) => patternNames(d.id, out));
      for (const k of Object.keys(n)) {
        const c = n[k];
        if (Array.isArray(c)) c.forEach(visit);
        else if (c && typeof c.type === "string") visit(c);
      }
    };
    if (Array.isArray(body)) body.forEach(visit);
    else visit(body);
    return out;
  };

  /** let/const/class/function declared directly in a statement list */
  const blockNames = (stmts: Node[]): string[] => {
    const out: string[] = [];
    for (const s of stmts) {
      if (s.type === "VariableDeclaration" && s.kind !== "var") s.declarations.forEach((d: Node) => patternNames(d.id, out));
      if ((s.type === "FunctionDeclaration" || s.type === "ClassDeclaration") && s.id) out.push(s.id.name);
    }
    return out;
  };

  const visible = (scope: Scope) => intern(scope.flat());

  const stmtList = (stmts: Node[], scope: Scope, depth: number) => {
    for (const s of stmts) {
      if (s.type !== "FunctionDeclaration" && s.type !== "EmptyStatement") {
        add(s.start, `__sv.s(${s.loc.start.line},__svE,${visible(scope)});`, "open", depth);
      }
      walk(s, scope, depth + 1);
    }
  };

  /** handles a statement used as a body (loop/if) – wraps non-blocks in braces */
  const body = (b: Node, scope: Scope, depth: number, extra: string[], loop: boolean) => {
    if (b.type === "BlockStatement") {
      const inner = [...scope, [...extra, ...blockNames(b.body)]];
      add(b.start + 1, EVAL + (loop ? "__sv.t();" : ""), "open", depth);
      stmtList(b.body, inner, depth + 1);
    } else {
      add(b.start, "{" + EVAL + (loop ? "__sv.t();" : ""), "open", depth);
      stmtList([b], [...scope, extra], depth + 1);
      add(b.end, "}", "close", depth);
    }
  };

  const fnName = (fn: Node, parent: Node): string => {
    if (fn.id?.name) return fn.id.name;
    if (!parent) return "anonymous";
    if (parent.type === "VariableDeclarator" && parent.id.type === "Identifier") return parent.id.name;
    if (parent.type === "AssignmentExpression") {
      const l = parent.left;
      if (l.type === "Identifier") return l.name;
      if (l.type === "MemberExpression" && !l.computed) return l.property.name;
    }
    if ((parent.type === "Property" || parent.type === "MethodDefinition" || parent.type === "PropertyDefinition") && !parent.computed) {
      return parent.key.name ?? String(parent.key.value);
    }
    return "anonymous";
  };

  const fn = (f: Node, parent: Node, depth: number, className?: string) => {
    let name = fnName(f, parent);
    if (name === "constructor" && className) name = `new ${className}`;
    const params: string[] = [];
    f.params.forEach((p: Node) => patternNames(p, params));
    const label = JSON.stringify(name);
    const line = f.loc.start.line;
    const endLine = f.loc.end.line;
    if (f.body.type === "BlockStatement") {
      const scope: Scope = [[...params, ...hoistedVars(f.body.body), ...blockNames(f.body.body)]];
      add(
        f.body.start + 1,
        `${EVAL}const __svF=__sv.enter(${label},${line},__svE,${visible(scope)});try{`,
        "open",
        depth,
      );
      stmtList(f.body.body, scope, depth + 1);
      add(f.body.end - 1, `}finally{__sv.leave(__svF,${endLine})}`, "close", depth);
    } else {
      const scope: Scope = [params];
      add(
        f.body.start,
        `{${EVAL}const __svF=__sv.enter(${label},${line},__svE,${visible(scope)});try{__sv.s(${f.body.loc.start.line},__svE,${visible(scope)});return __sv.ret(__svF,(`,
        "open",
        depth,
      );
      walk(f.body, scope, depth + 1);
      add(f.body.end, `),${f.body.loc.end.line})}finally{__sv.leave(__svF,${endLine})}}`, "close", depth);
    }
    // default param expressions etc.
    f.params.forEach((p: Node) => walk(p, [params], depth + 1));
  };

  const walk = (n: Node, scope: Scope, depth: number, parent?: Node, className?: string): void => {
    if (!n || typeof n.type !== "string") return;
    switch (n.type) {
      case "FunctionDeclaration":
      case "FunctionExpression":
      case "ArrowFunctionExpression":
        fn(n, parent, depth, className);
        return;
      case "ClassDeclaration":
      case "ClassExpression": {
        const cname = n.id?.name ?? (parent?.type === "VariableDeclarator" ? parent.id.name : "Class");
        if (n.superClass) walk(n.superClass, scope, depth + 1, n);
        for (const m of n.body.body) {
          if (m.type === "MethodDefinition") fn(m.value, m, depth + 1, cname);
          else if (m.value) walk(m.value, scope, depth + 1, m);
        }
        return;
      }
      case "BlockStatement": {
        add(n.start + 1, EVAL, "open", depth);
        stmtList(n.body, [...scope, blockNames(n.body)], depth + 1);
        return;
      }
      case "ReturnStatement": {
        if (n.argument) {
          add(n.argument.start, "__sv.ret(__svF,(", "open", depth);
          walk(n.argument, scope, depth + 1, n);
          add(n.argument.end, `),${n.loc.start.line})`, "close", depth);
        } else {
          add(n.start + 6, ` __sv.ret(__svF,undefined,${n.loc.start.line})`, "open", depth);
        }
        return;
      }
      case "IfStatement":
        walk(n.test, scope, depth + 1, n);
        body(n.consequent, scope, depth + 1, [], false);
        if (n.alternate) body(n.alternate, scope, depth + 1, [], false);
        return;
      case "WhileStatement":
        walk(n.test, scope, depth + 1, n);
        body(n.body, scope, depth + 1, [], true);
        return;
      case "DoWhileStatement":
        body(n.body, scope, depth + 1, [], true);
        walk(n.test, scope, depth + 1, n);
        return;
      case "ForStatement":
      case "ForInStatement":
      case "ForOfStatement": {
        const extra: string[] = [];
        const init = n.type === "ForStatement" ? n.init : n.left;
        if (init?.type === "VariableDeclaration" && init.kind !== "var") init.declarations.forEach((d: Node) => patternNames(d.id, extra));
        const loopScope = [...scope, extra];
        if (n.type === "ForStatement") {
          walk(n.init, loopScope, depth + 1, n);
          walk(n.test, loopScope, depth + 1, n);
          walk(n.update, loopScope, depth + 1, n);
        } else {
          walk(n.right, scope, depth + 1, n);
        }
        body(n.body, scope, depth + 1, extra, true);
        return;
      }
      case "TryStatement": {
        walk(n.block, scope, depth + 1, n);
        if (n.handler) {
          const extra: string[] = [];
          patternNames(n.handler.param, extra);
          const b = n.handler.body;
          add(b.start + 1, EVAL, "open", depth);
          stmtList(b.body, [...scope, [...extra, ...blockNames(b.body)]], depth + 1);
        }
        if (n.finalizer) walk(n.finalizer, scope, depth + 1, n);
        return;
      }
      case "SwitchStatement": {
        walk(n.discriminant, scope, depth + 1, n);
        const all = n.cases.flatMap((c: Node) => c.consequent);
        const inner = [...scope, blockNames(all)];
        for (const c of n.cases) {
          if (c.test) walk(c.test, scope, depth + 1, c);
          stmtList(c.consequent, inner, depth + 1);
        }
        return;
      }
      case "LabeledStatement":
        walk(n.body, scope, depth, n);
        return;
    }
    for (const k of Object.keys(n)) {
      if (k === "loc" || k === "start" || k === "end" || k === "type") continue;
      const c = n[k];
      if (Array.isArray(c)) c.forEach((x) => walk(x, scope, depth + 1, n, className));
      else if (c && typeof c.type === "string") walk(c, scope, depth + 1, n, className);
    }
  };

  const prog = ast as Node;
  const progScope: Scope = [[...hoistedVars(prog.body), ...blockNames(prog.body)]];
  stmtList(prog.body, progScope, 0);

  ins.sort((a, b) => {
    if (a.pos !== b.pos) return a.pos - b.pos;
    // At the same position closes come before opens (a node ends before the next starts)
    if (a.kind !== b.kind) return a.kind === "close" ? -1 : 1;
    if (a.kind === "open") return a.depth - b.depth || a.seq - b.seq;
    return b.depth - a.depth || a.seq - b.seq;
  });

  let out = "";
  let last = 0;
  for (const i of ins) {
    out += src.slice(last, i.pos) + i.text;
    last = i.pos;
  }
  out += src.slice(last);
  return { code: EVAL + "__sv.global(__svE," + intern(progScope.flat()) + ");" + out, names: nameTables };
}

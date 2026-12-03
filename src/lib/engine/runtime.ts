import { instrument } from "./instrument";
import { CMAP, displayValue, Serializer } from "./serialize";
import { MAX_BYTES, MAX_STEPS, StepLimitError, type Frame, type Step, type Trace, type Val } from "./types";

type Evaluator = (name: string) => unknown;

interface LiveFrame {
  id: number;
  name: string;
  ev: Evaluator;
  names: number;
  returned: boolean;
}

export interface RunOptions {
  /** extra globals injected into the program (used by the C/Java simulator) */
  globals?: Record<string, unknown> | ((write: (s: string) => void) => Record<string, unknown>);
  /** hide frames/vars that are implementation details of a simulator */
  hideNames?: (name: string) => boolean;
  language?: Trace["language"];
  original?: string;
  simulated?: boolean;
  timeoutMs?: number;
}

export function runJavaScript(code: string, opts: RunOptions = {}): Trace {
  const trace: Trace = {
    language: opts.language ?? "javascript",
    code: opts.original ?? code,
    steps: [],
    bytes: 0,
    simulated: opts.simulated,
  };
  let inst;
  try {
    inst = instrument(code);
  } catch (e) {
    const err = e as Error & { loc?: { line: number } };
    trace.error = `SyntaxError: ${err.message}`;
    trace.steps.push({
      line: err.loc?.line ?? 1,
      event: "error",
      frames: [],
      heap: {},
      stdout: "",
      error: trace.error,
    });
    return trace;
  }

  const ser = new Serializer();
  const stack: LiveFrame[] = [];
  let frameSeq = 0;
  let stdout = "";
  let ticks = 0;
  let limitHit = false;
  let incoming: Step["incoming"];
  const started = Date.now();
  const timeout = opts.timeoutMs ?? 8000;
  const hide = opts.hideNames ?? (() => false);

  const guard = () => {
    if (limitHit) throw new StepLimitError();
    if (trace.steps.length >= MAX_STEPS || ticks > MAX_STEPS * 20 || trace.bytes > MAX_BYTES) {
      limitHit = true;
      trace.truncated = true;
      throw new StepLimitError();
    }
    if ((ticks & 1023) === 0 && Date.now() - started > timeout) {
      limitHit = true;
      trace.truncated = true;
      throw new Error(`Execution timed out after ${timeout / 1000}s.`);
    }
  };

  const record = (line: number, event: Step["event"], extra?: Partial<Step>) => {
    guard();
    const roots: unknown[] = [];
    const layout: { frame: LiveFrame; names: string[] }[] = [];
    for (const f of stack) {
      const names: string[] = [];
      for (const n of inst.names[f.names]) {
        if (hide(n)) continue;
        try {
          roots.push(f.ev(n));
          names.push(n);
        } catch {
          /* temporal dead zone – not yet initialised */
        }
      }
      layout.push({ frame: f, names });
    }
    const retRaw = extra && "retRaw" in extra ? (extra as { retRaw: unknown }).retRaw : undefined;
    if (extra && "retRaw" in extra) roots.push(retRaw);
    const { vals, heap } = ser.snapshot(roots);
    let i = 0;
    const frames: Frame[] = layout.map(({ frame, names }) => ({
      id: frame.id,
      name: frame.name,
      vars: names.map((name) => ({ name, val: vals[i++] })),
    }));
    let returned: Step["returned"];
    if (extra && "retRaw" in extra) returned = { fn: stack[stack.length - 1]?.name ?? "", val: vals[i] as Val };
    const step: Step = { line, event, frames, heap, stdout, returned };
    if (event === "step" && incoming) {
      step.incoming = incoming;
      incoming = undefined;
    }
    if (extra?.error) step.error = extra.error;
    trace.bytes += 96 + Object.keys(heap).length * 64 + vals.length * 48 + stdout.length;
    trace.steps.push(step);
  };

  const sv = {
    global(ev: Evaluator, names: number) {
      stack.push({ id: frameSeq++, name: "Global", ev, names, returned: false });
    },
    s(line: number, ev: Evaluator, names: number) {
      ticks++;
      const top = stack[stack.length - 1];
      if (top) {
        top.ev = ev;
        top.names = names;
      }
      record(line, "step");
    },
    t() {
      ticks++;
      guard();
    },
    enter(name: string, line: number, ev: Evaluator, names: number) {
      const f: LiveFrame = { id: frameSeq++, name, ev, names, returned: false };
      stack.push(f);
      if (!hide(name)) record(line, "call");
      return f;
    },
    ret(f: LiveFrame, val: unknown, line: number) {
      f.returned = true;
      if (!hide(f.name)) {
        record(line, "return", { retRaw: val } as Partial<Step>);
        const last = trace.steps[trace.steps.length - 1];
        incoming = last.returned;
      }
      return val;
    },
    leave(f: LiveFrame, line: number) {
      if (!f.returned && !limitHit && !hide(f.name)) {
        try {
          record(line, "return", { retRaw: undefined } as Partial<Step>);
          incoming = trace.steps[trace.steps.length - 1].returned;
        } catch {
          /* limit reached while unwinding */
        }
      }
      const idx = stack.lastIndexOf(f);
      if (idx >= 0) stack.length = idx;
    },
  };

  const write = (...args: unknown[]) => {
    stdout += args.map((a) => displayValue(a)).join(" ") + "\n";
  };
  const consoleShim = {
    log: write,
    info: write,
    warn: write,
    error: write,
    debug: write,
    table: write,
  };

  const extra = typeof opts.globals === "function" ? opts.globals((s) => (stdout += s)) : (opts.globals ?? {});
  const globals = { console: consoleShim, ...extra };
  const gNames = Object.keys(globals);
  try {
    const fn = new Function("__sv", ...gNames, inst.code);
    fn(sv, ...gNames.map((k) => (globals as Record<string, unknown>)[k]));
    // final state
    const top = stack[0];
    if (top) {
      const last = trace.steps[trace.steps.length - 1];
      try {
        record(last ? last.line : 1, "step");
        trace.steps[trace.steps.length - 1].line = 0;
      } catch {
        /* ignore */
      }
    }
  } catch (e) {
    const err = e as Error;
    const msg = err instanceof StepLimitError ? err.message : `${err.name ?? "Error"}: ${err.message}`;
    trace.error = msg;
    const last = trace.steps[trace.steps.length - 1];
    trace.steps.push({
      line: last?.line ?? 1,
      event: "error",
      frames: last?.frames ?? [],
      heap: last?.heap ?? {},
      stdout,
      error: msg,
    });
  }
  return trace;
}

export { CMAP };

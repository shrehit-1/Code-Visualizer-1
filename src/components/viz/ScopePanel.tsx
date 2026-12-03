"use client";
import { useMemo } from "react";
import clsx from "clsx";
import { CornerDownLeft, CornerLeftUp, Link2 } from "lucide-react";
import type { Step, Val } from "@/lib/engine/types";
import { buildPlan, indexVars, keyOf, varKey } from "@/lib/viz-model";
import { usePrefs } from "@/lib/settings";
import { Prim, ValueView, VizContext, shapeLabel, type VizCtx } from "./Structures";

const LANG_FN: Record<string, (n: string) => string> = {
  javascript: (n) => `${n}()`,
  python: (n) => `${n}()`,
  cpp: (n) => `${n}()`,
  java: (n) => `${n}()`,
};

function highlightSets(step: Step) {
  const visited = new Set<string>();
  const current = new Set<string>();
  const frames = [step.frames[0], step.frames[step.frames.length - 1]].filter(Boolean);
  for (const f of frames) {
    for (const v of f.vars) {
      if (/^(visited|seen|done|explored)$/i.test(v.name) && v.val.t === "ref") {
        const o = step.heap[v.val.id];
        if (!o) continue;
        o.items?.forEach((it, i) => {
          if (it.t === "bool") {
            if (it.v) visited.add(String(i));
          } else {
            const k = keyOf(it);
            if (k !== null) visited.add(k);
          }
        });
        o.entries?.forEach((e) => {
          const k = keyOf(e.k);
          if (k !== null) visited.add(k);
        });
      }
      if (/^(node|cur|current|u|vertex)$/i.test(v.name)) {
        const k = keyOf(v.val);
        if (k !== null) current.add(k);
      }
    }
  }
  return { visited, current };
}

export function ScopePanel({ step, prev, lang, morph }: { step: Step; prev?: Step; lang: string; morph: boolean }) {
  const { prefs } = usePrefs();
  const plan = useMemo(() => buildPlan(step), [step]);
  const { visited, current } = useMemo(() => highlightSets(step), [step]);
  const top = step.frames.length - 1;

  if (step.frames.length === 0) {
    return <div className="p-6 text-sm text-mute">No frames yet.</div>;
  }

  return (
    <div className="flex flex-col gap-[var(--viz-gap)]">
      {step.frames.map((f, fi) => {
        const isTop = fi === top;
        const fnVars = f.vars.filter((v) => v.val.t === "fn");
        const vars = f.vars.filter((v) => v.val.t !== "fn");
        const ctx: VizCtx = {
          heap: step.heap,
          prevHeap: prev?.heap,
          badges: plan.badges,
          indexVars: indexVars(isTop ? [f] : [f, step.frames[top]]).map((x) => ({ ...x, active: true })),
          visited,
          current,
          morph,
          scope: `f${f.id}`,
          lang,
          frameIndex: fi,
        };
        const prevFrame = prev?.frames.find((p) => p.id === f.id);
        const compactFrame = prefs.kvLayout === "side" && vars.length <= 4 && vars.every((v) => v.val.t !== "ref") && !(isTop && (step.incoming || step.event === "return"));
        return (
          <VizContext.Provider key={f.id} value={ctx}>
            <section
              className={clsx(
                "viz-card relative transition-[border-color,box-shadow] duration-300",
                isTop && step.frames.length > 1 && "!border-coral/70 shadow-[0_0_0_1px_rgba(255,107,74,.25),0_18px_50px_-24px_rgba(255,107,74,.6)]",
                isTop && step.frames.length === 1 && "!border-coral/50",
              )}
              aria-label={`${f.name} frame`}
              data-active-frame={isTop ? "" : undefined}
            >
              <div className={clsx(compactFrame && "flex flex-wrap items-center gap-x-5 gap-y-2")}>
              <header className={clsx("flex items-center gap-2", compactFrame ? "min-w-[9rem]" : "mb-2")}>
                <span
                  className={clsx(
                    "rounded-lg px-2 py-0.5 font-mono text-xs font-semibold",
                    f.name === "Global" ? "bg-cyan/15 text-cyan" : "bg-violet/20 text-[#d9cfff]",
                  )}
                >
                  {f.name === "Global" ? "Global" : LANG_FN[lang]?.(f.name) ?? f.name}
                </span>
                {fi > 0 && <span className="font-mono text-[10px] text-dim">frame {fi}</span>}
                {isTop && !compactFrame && <span className="ml-auto rounded-full bg-coral/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-coral">active</span>}
              </header>

              {isTop && step.incoming && (
                <div key={`in-${step.line}-${step.stdout.length}`} className="sv-drop mb-2 inline-flex items-center gap-2 rounded-full border border-cyan/40 bg-cyan/10 px-3 py-1 text-xs">
                  <CornerLeftUp size={13} className="text-cyan" />
                  <span className="text-mute">
                    <span className="font-mono text-cyan">{step.incoming.fn}()</span> returned
                  </span>
                  <ReturnVal v={step.incoming.val} step={step} />
                </div>
              )}

              {fnVars.length > 0 && (
                <div className={clsx("flex flex-wrap items-center gap-1.5 text-[11px] text-dim", !compactFrame && "mb-2")}>
                  <span className="uppercase tracking-wider">defs</span>
                  {fnVars.map((v) => (
                    <span key={v.name} className="rounded-md border border-line px-1.5 py-0.5 font-mono text-mute">
                      {v.name}
                    </span>
                  ))}
                </div>
              )}

              {vars.length === 0 && fnVars.length === 0 && <p className="text-xs text-dim">No variables yet.</p>}

              <div className={clsx(compactFrame ? "flex flex-wrap items-center gap-x-5 gap-y-2" : "flex flex-col gap-2")}>
                {vars.map((v) => {
                  const ptr = plan.pointers.get(varKey(fi, v.name));
                  const pv = prevFrame?.vars.find((x) => x.name === v.name);
                  const changed = !!prev && (!pv || (v.val.t !== "ref" && JSON.stringify(pv.val) !== JSON.stringify(v.val)));
                  const isStruct = v.val.t === "ref" && !ptr;
                  const stacked = prefs.kvLayout === "stacked" || isStruct;
                  return (
                    <div
                      key={v.name}
                      className={clsx(
                        "rounded-xl",
                        stacked ? "flex flex-col gap-1.5" : "flex items-center gap-3",
                        isStruct && "border border-line/70 bg-ink/30 p-2.5",
                      )}
                    >
                      <div className={clsx("flex items-center gap-2", !stacked && !compactFrame && "min-w-[4.5rem]")}>
                        <span className="font-mono text-[13px] font-semibold text-white">{v.name}</span>
                        {isStruct && <span className="text-[10px] uppercase tracking-wider text-dim">{shapeLabel(v.val, step.heap, v.name)}</span>}
                      </div>
                      {ptr ? (
                        <span className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-violet/40 bg-violet/10 px-2 py-1 font-mono text-xs text-[#d9cfff]">
                          <Link2 size={12} />→ {ptr.path}
                          {!ptr.sameFrame && <span className="text-dim">({ptr.ownerFrame})</span>}
                        </span>
                      ) : v.val.t === "ref" ? (
                        <div className="overflow-x-auto scrollbar-thin pb-1">
                          <VizContext.Provider value={{ ...ctx, rootName: v.name }}>
                            <ValueView v={v.val} name={v.name} />
                          </VizContext.Provider>
                        </div>
                      ) : (
                        <span
                          key={changed ? `c-${JSON.stringify(v.val)}` : "s"}
                          className={clsx(
                            "inline-flex w-fit items-center rounded-lg border border-line-2 bg-ink-2/80 px-2.5 py-1 text-sm font-semibold",
                            changed && "sv-flash",
                          )}
                        >
                          <Prim v={v.val} />
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
              {isTop && compactFrame && step.frames.length > 1 && (
                <span className="ml-auto rounded-full bg-coral/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-coral">active</span>
              )}
              </div>

              {isTop && step.event === "return" && step.returned && (
                <div key={`ret-${step.line}`} className="sv-rise mt-3 inline-flex items-center gap-2 rounded-full bg-coral px-3 py-1 text-xs font-semibold text-white shadow-[0_8px_24px_-8px_rgba(255,107,74,.9)]">
                  <CornerDownLeft size={13} />
                  returns <ReturnVal v={step.returned.val} step={step} light />
                </div>
              )}
            </section>
          </VizContext.Provider>
        );
      })}
    </div>
  );
}

function ReturnVal({ v, step, light }: { v: Val; step: Step; light?: boolean }) {
  if (v.t !== "ref") return <Prim v={v} className={light ? "!text-white" : ""} />;
  const o = step.heap[v.id];
  return <span className="font-mono">{o ? shapeLabel(v, step.heap, "") : "object"}</span>;
}

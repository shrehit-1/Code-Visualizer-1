# StepViz

Watch your code run, one step at a time. StepViz runs JavaScript, Python, C/C++ and Java (beta) in the
browser and records a snapshot before every line: the active line, every call frame and its variables, and
diagrams of the data structures they point to.

## Run it

```bash
npm install        # also copies Monaco + Pyodide into public/vendor (self-hosted, no CDN needed)
npm run dev        # http://localhost:3000
npm run build && npm start
```

Optional env: `NEXT_PUBLIC_PYODIDE_URL`, `NEXT_PUBLIC_MONACO_URL` to load those runtimes from a CDN instead.

## How the engines work

| Language | Engine | Source |
| --- | --- | --- |
| JavaScript | Acorn-based instrumenter: every statement calls `__sv.s(line, …)`, functions push/pop frames, returns are captured. Line structure is preserved. | `src/lib/engine/instrument.ts`, `runtime.ts` |
| Python | Real CPython (Pyodide/WebAssembly) traced with `sys.settrace` | `src/lib/engine/pytracer.py` (mirrored in `pytracer.ts`) |
| C/C++, Java (beta) | Simulator: line-preserving lowering of a teaching subset to JS, run on the JS engine | `src/lib/engine/cfamily.ts` |

All engines emit the same `Trace` (`src/lib/engine/types.ts`). Limits: 10,000 steps and 256 MB per run, 8 s wall time.

Visualization: `src/lib/viz-model.ts` detects shapes (array, matrix, linked list, stack, queue, hash map, set,
tree, graph) and builds a cross-frame pointer plan, so shared objects are drawn once with variable badges.
Renderers live in `src/components/viz/`.

## Pages

`/` demo-first home · `/visualize` full visualizer · `/docs` + `/docs/[slug]` · `/articles` + `/articles/[slug]` ·
`/pricing` · `/login` (UI only — no auth backend is wired up yet; run quotas per plan are not enforced).

If you change `pytracer.py`, regenerate `pytracer.ts` (it is the same source in a `String.raw` template).

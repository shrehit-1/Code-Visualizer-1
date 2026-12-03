import { runCFamily } from "./cfamily";
import { PY_TRACER } from "./pytracer";
import { runJavaScript } from "./runtime";
import { MAX_BYTES, MAX_STEPS, type Language, type Trace } from "./types";

export * from "./types";

// Self-hosted by default (copied to public/vendor by scripts/copy-vendor.mjs).
// Set NEXT_PUBLIC_PYODIDE_URL to a CDN such as https://cdn.jsdelivr.net/pyodide/v0.27.2/full/ to override.
const PYODIDE_URL = process.env.NEXT_PUBLIC_PYODIDE_URL || "/vendor/pyodide/";

interface Pyodide {
  runPython: (code: string) => unknown;
  globals: { get: (name: string) => (...args: unknown[]) => string };
}

let pyodidePromise: Promise<Pyodide> | null = null;

export function loadPython(onStatus?: (s: string) => void): Promise<Pyodide> {
  if (pyodidePromise) return pyodidePromise;
  pyodidePromise = new Promise<Pyodide>((resolve, reject) => {
    onStatus?.("Downloading Python runtime (Pyodide)…");
    const w = window as unknown as { loadPyodide?: (o: { indexURL: string }) => Promise<Pyodide> };
    const boot = async () => {
      try {
        onStatus?.("Starting Python…");
        const indexURL = new URL(PYODIDE_URL, window.location.href).href;
        const py = await w.loadPyodide!({ indexURL });
        py.runPython(PY_TRACER);
        resolve(py);
      } catch (e) {
        pyodidePromise = null;
        reject(e);
      }
    };
    if (w.loadPyodide) return void boot();
    const s = document.createElement("script");
    s.src = `${PYODIDE_URL}pyodide.js`;
    s.async = true;
    s.onload = boot;
    s.onerror = () => {
      pyodidePromise = null;
      reject(new Error("Could not download the Python runtime. Check your connection and try again."));
    };
    document.head.appendChild(s);
  });
  return pyodidePromise;
}

export async function runPython(code: string, onStatus?: (s: string) => void): Promise<Trace> {
  const py = await loadPython(onStatus);
  onStatus?.("Tracing…");
  const fn = py.globals.get("__stepviz_run");
  const json = fn(code, MAX_STEPS, MAX_BYTES);
  const r = JSON.parse(json) as Omit<Trace, "language" | "code">;
  return { ...r, error: r.error ?? undefined, language: "python", code };
}

export async function execute(language: Language, code: string, onStatus?: (s: string) => void): Promise<Trace> {
  switch (language) {
    case "javascript":
      return runJavaScript(code);
    case "python":
      return runPython(code, onStatus);
    case "cpp":
    case "java":
      return runCFamily(code, language);
  }
}

export { runJavaScript, runCFamily };

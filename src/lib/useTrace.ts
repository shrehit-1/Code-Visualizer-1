"use client";
import { useEffect, useState } from "react";
import { execute, type Language, type Trace } from "./engine";

/** Runs code and returns its trace; Python loads Pyodide lazily. */
export function useTrace(lang: Language, code: string, enabled = true) {
  const [trace, setTrace] = useState<Trace | null>(null);
  const [status, setStatus] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setError(null);
    setStatus(lang === "python" ? "Loading Python…" : "Running…");
    // let the UI paint the status first
    const t = setTimeout(() => {
      execute(lang, code, (s) => alive && setStatus(s))
        .then((tr) => {
          if (!alive) return;
          setTrace(tr);
          setStatus("");
        })
        .catch((e: Error) => {
          if (!alive) return;
          setError(e.message);
          setStatus("");
        });
    }, 0);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [lang, code, enabled]);
  return { trace, status, error, loading: !!status };
}

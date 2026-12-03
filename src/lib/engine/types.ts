export type Language = "javascript" | "python" | "cpp" | "java";

export const LANGUAGES: { id: Language; label: string; beta?: boolean; monaco: string }[] = [
  { id: "javascript", label: "JavaScript", monaco: "javascript" },
  { id: "python", label: "Python", monaco: "python" },
  { id: "cpp", label: "C/C++", monaco: "cpp" },
  { id: "java", label: "Java", beta: true, monaco: "java" },
];

/** A value as seen in a variable slot or inside a container. */
export type Val =
  | { t: "num"; v: number }
  | { t: "str"; v: string }
  | { t: "bool"; v: boolean }
  | { t: "null" }
  | { t: "undef" }
  | { t: "fn"; name: string }
  | { t: "ref"; id: number };

export type HeapKind = "array" | "object" | "map" | "set" | "tuple";

export interface HeapObj {
  id: number;
  kind: HeapKind;
  /** class / constructor name, e.g. "Node", "deque", "queue" */
  cls?: string;
  /** arrays, sets, tuples */
  items?: Val[];
  /** objects and maps */
  entries?: { k: Val; v: Val }[];
}

export interface Frame {
  id: number;
  name: string;
  vars: { name: string; val: Val }[];
}

export interface Step {
  line: number;
  /** "step" a line is about to run, "call" a function was entered, "return" a function returned */
  event: "step" | "call" | "return" | "error";
  frames: Frame[];
  heap: Record<number, HeapObj>;
  stdout: string;
  /** when event === "return" */
  returned?: { fn: string; val: Val };
  /** a value that was just returned to this frame by a callee */
  incoming?: { fn: string; val: Val };
  error?: string;
}

export interface Trace {
  language: Language;
  code: string;
  steps: Step[];
  error?: string;
  truncated?: boolean;
  simulated?: boolean;
  bytes: number;
}

export const MAX_STEPS = 10_000;
export const MAX_BYTES = 256 * 1024 * 1024;

export class StepLimitError extends Error {
  constructor() {
    super(`Step limit reached (${MAX_STEPS.toLocaleString()} steps). Execution stopped.`);
  }
}

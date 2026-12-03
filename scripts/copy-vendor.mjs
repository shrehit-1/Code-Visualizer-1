// Copies self-hosted runtime assets (Monaco editor, Pyodide) into public/vendor.
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const root = join(dirname(new URL(import.meta.url).pathname), "..");
const out = join(root, "public", "vendor");

const pkgDir = (name) => dirname(require.resolve(`${name}/package.json`));

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

cpSync(join(pkgDir("monaco-editor"), "min", "vs"), join(out, "monaco", "vs"), { recursive: true });

const py = pkgDir("pyodide");
mkdirSync(join(out, "pyodide"), { recursive: true });
for (const f of ["pyodide.js", "pyodide.asm.js", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]) {
  const p = join(py, f);
  if (existsSync(p)) cpSync(p, join(out, "pyodide", f));
}
console.log("vendor assets copied to public/vendor");

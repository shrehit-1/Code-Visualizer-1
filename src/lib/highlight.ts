import type { Language } from "./engine/types";

export interface Token {
  t: "kw" | "str" | "num" | "com" | "fn" | "type" | "op" | "id" | "ws";
  v: string;
}

const KW: Record<Language, string[]> = {
  javascript: "const let var function return if else for while do of in new class extends constructor this null undefined true false break continue switch case default try catch finally throw typeof instanceof async await yield static get set".split(" "),
  python: "def return if elif else for while in not and or is None True False class import from as with try except finally raise pass break continue lambda yield global nonlocal self del assert".split(" "),
  cpp: "int long short double float char bool void auto const static struct class public private protected return if else for while do new delete nullptr NULL true false break continue switch case default using namespace include template typename unsigned signed sizeof this".split(" "),
  java: "public private protected static final class interface extends implements new return if else for while do int long short double float char boolean void null true false break continue switch case default try catch finally throw throws this super import package var".split(" "),
};

const TYPES = /^(string|String|vector|stack|queue|deque|unordered_map|map|set|unordered_set|List|ArrayList|LinkedList|Queue|Stack|Map|HashMap|HashSet|Set|Integer|Character|Arrays|System|Math|Map|Set|Array|Object|console|deque|cout|cin|endl|std|print|len|range|enumerate)$/;

const cache = new Map<string, Token[][]>();

export function tokenize(code: string, lang: Language): Token[][] {
  const key = lang + "\u0000" + code;
  const hit = cache.get(key);
  if (hit) return hit;
  const kw = new Set(KW[lang]);
  const lineComment = lang === "python" ? "#" : "//";
  const lines = code.split("\n");
  let inBlock = false;
  const out = lines.map((line) => {
    const toks: Token[] = [];
    let i = 0;
    const push = (t: Token["t"], v: string) => {
      if (v) toks.push({ t, v });
    };
    while (i < line.length) {
      const rest = line.slice(i);
      if (inBlock) {
        const end = rest.indexOf("*/");
        if (end < 0) {
          push("com", rest);
          i = line.length;
        } else {
          push("com", rest.slice(0, end + 2));
          i += end + 2;
          inBlock = false;
        }
        continue;
      }
      if (lang !== "python" && rest.startsWith("/*")) {
        inBlock = true;
        continue;
      }
      if (rest.startsWith(lineComment) || (lang === "cpp" && rest.startsWith("#"))) {
        push(rest.startsWith("#") && lang === "cpp" ? "kw" : "com", rest);
        break;
      }
      let m: RegExpMatchArray | null;
      if ((m = rest.match(/^\s+/))) {
        push("ws", m[0]);
      } else if ((m = rest.match(/^(?:f|r|b)?("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?|`(?:[^`\\]|\\.)*`?)/))) {
        push("str", m[0]);
      } else if ((m = rest.match(/^\d[\d_]*(?:\.\d+)?/))) {
        push("num", m[0]);
      } else if ((m = rest.match(/^[A-Za-z_$][\w$]*/))) {
        const w = m[0];
        const after = line.slice(i + w.length);
        if (kw.has(w)) push("kw", w);
        else if (TYPES.test(w) || /^[A-Z]/.test(w)) push("type", w);
        else if (/^\s*\(/.test(after)) push("fn", w);
        else push("id", w);
      } else {
        push("op", rest[0]);
        m = [rest[0]];
      }
      i += m![0].length;
    }
    return toks;
  });
  if (cache.size > 200) cache.clear();
  cache.set(key, out);
  return out;
}

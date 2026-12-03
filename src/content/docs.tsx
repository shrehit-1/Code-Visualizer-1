import type { ReactNode } from "react";
import Link from "next/link";
import { CodeBlock, Embed } from "@/components/viz/Embed";

export interface Doc {
  slug: string;
  title: string;
  summary: string;
  body: () => ReactNode;
}

export interface DocGroup {
  title: string;
  docs: Doc[];
}

export const DOC_GROUPS: DocGroup[] = [
  {
    title: "Getting Started",
    docs: [
      {
        slug: "getting-started",
        title: "Getting started",
        summary: "Run your first program and learn how to read a step.",
        body: () => (
          <>
            <p>
              StepViz runs a program and records a <strong>snapshot before every line executes</strong>. Each snapshot holds the line that is about to run, every variable in every call frame, the
              objects those variables point to, and everything printed so far. You then move through those snapshots like frames of a film.
            </p>
            <h2>Your first run</h2>
            <ol>
              <li>
                Open the <Link href="/visualize">Visualizer</Link>. The editor starts with a tiny <code>add</code> function.
              </li>
              <li>
                Press <strong>Run Code</strong> (or <kbd>Ctrl</kbd> + <kbd>Enter</kbd>).
              </li>
              <li>
                Use <strong>Next</strong> / <strong>Previous</strong>, drag the step slider, or press <strong>Auto Play</strong>.
              </li>
            </ol>
            <Embed example="add" caption="The default program. Step forward to watch 3 travel back from add() to the caller." />
            <h2>Reading the canvas</h2>
            <ul>
              <li>
                <strong>Code card</strong> – the coral bar marks the line that is <em>about to run</em>; the faint violet bar marks the line that just ran.
              </li>
              <li>
                <strong>Global</strong> – top-level variables. Function and class definitions are collected in a compact <em>defs</em> row.
              </li>
              <li>
                <strong>Call frames</strong> – one box per active function call, newest at the bottom. The active frame has a coral outline.
              </li>
              <li>
                <strong>Return values</strong> – when a function returns, a coral <em>returns</em> pill appears, then the value lands in the caller as a cyan <em>returned</em> pill.
              </li>
              <li>
                <strong>Pointers</strong> – if two variables reference the same object, the structure is drawn once and the other variable shows a <code>→ path</code> chip. Coloured badges on
                nodes show which variables point where.
              </li>
            </ul>
            <h2>Limits</h2>
            <p>
              Each run may record up to <strong>10,000 steps</strong> and <strong>256 MB</strong> of snapshot data. Programs that go past either limit stop with a clear message, and you can still
              step through everything recorded until then. Infinite loops are caught by the same limit.
            </p>
          </>
        ),
      },
    ],
  },
  {
    title: "Data Structures",
    docs: [
      {
        slug: "arrays",
        title: "Arrays",
        summary: "One-dimensional arrays as indexed grids and 2D arrays as matrices.",
        body: () => (
          <>
            <p>
              Lists and arrays are drawn as a row of cells with their index underneath. When a cell changes, it flashes coral. Integer variables with index-like names (<code>i</code>,{" "}
              <code>j</code>, <code>lo</code>, <code>hi</code>, <code>mid</code>, <code>left</code>, <code>right</code>…) are shown as <strong>↑ pointers</strong> under the cell they refer to.
            </p>
            <Embed example="bubble-sort" atLine={6} nth={2} caption="Bubble sort: watch i and j ride along under the array." />
            <h2>2D arrays</h2>
            <p>An array whose items are all arrays of plain values is drawn as a matrix with row and column headers. The current row and cell are highlighted using <code>i</code> and <code>j</code>.</p>
            <Embed example="matrix" atLine={7} nth={2} caption="Rotating a matrix in place." />
          </>
        ),
      },
      {
        slug: "linked-list",
        title: "Linked List",
        summary: "Nodes, next arrows, head and null.",
        body: () => (
          <>
            <p>
              Any object with a <code>next</code> field is treated as a linked-list node. StepViz follows <code>next</code> from the variable that owns the list and draws each node as a
              rounded box with an arrow, ending with <code>null</code>. Cycles are detected and shown with a <code>↺</code> marker.
            </p>
            <p>Other variables that point into the list (like <code>prev</code>, <code>cur</code> and <code>next</code>) appear as badges above the node they reference.</p>
            <Embed example="linked-list" atLine={13} nth={2} />
          </>
        ),
      },
      {
        slug: "stack",
        title: "Stack",
        summary: "Last in, first out, drawn vertically.",
        body: () => (
          <>
            <p>
              Stacks are drawn as a vertical column with the top element at the top. StepViz recognises <code>std::stack</code>, Java&apos;s <code>Stack</code>, and any list or array whose variable
              name contains <code>stack</code>.
            </p>
            <Embed example="stack" atLine={6} nth={3} />
          </>
        ),
      },
      {
        slug: "queue",
        title: "Queue",
        summary: "First in, first out, drawn horizontally.",
        body: () => (
          <>
            <p>
              Queues are drawn horizontally with <em>front</em> on the left and <em>back</em> on the right. Python&apos;s <code>deque</code>, C++&apos;s <code>std::queue</code>, Java&apos;s{" "}
              <code>Queue</code>/<code>LinkedList</code> and any array named like <code>queue</code> or <code>q</code> are recognised.
            </p>
            <Embed example="queue" atLine={8} nth={1} />
          </>
        ),
      },
      {
        slug: "hash-table",
        title: "Hash Table",
        summary: "Key → value tables for maps and dictionaries.",
        body: () => (
          <>
            <p>
              <code>Map</code>, Python <code>dict</code>, <code>unordered_map</code> and <code>HashMap</code> are drawn as a two-column table. New or updated entries flash so you can see exactly when
              a lookup succeeds and when a value is stored.
            </p>
            <Embed example="hash-map" atLine={8} nth={2} />
          </>
        ),
      },
      {
        slug: "trees",
        title: "Trees",
        summary: "Binary trees as circles connected by lines.",
        body: () => (
          <>
            <p>
              Objects with both <code>left</code> and <code>right</code> fields are laid out as a binary tree, in in-order position so a binary search tree reads left-to-right in sorted order. Variables
              in recursive calls that point at a subtree appear as labels above that node, so you can see exactly where each call is working.
            </p>
            <Embed example="binary-tree" atLine={24} nth={3} />
          </>
        ),
      },
      {
        slug: "graphs",
        title: "Graphs",
        summary: "Adjacency lists drawn as node-link diagrams.",
        body: () => (
          <>
            <p>
              A dictionary or object whose values are lists of other keys is treated as an adjacency list and drawn as a graph. Arrays of arrays whose variable is named <code>graph</code> or{" "}
              <code>adj</code> are treated the same way, with indices as node ids.
            </p>
            <ul>
              <li>Nodes contained in a <code>visited</code> or <code>seen</code> collection turn cyan.</li>
              <li>
                The node held by a variable named <code>node</code>, <code>cur</code> or <code>current</code> is highlighted in coral.
              </li>
              <li>Edges that go both ways are drawn without arrowheads.</li>
            </ul>
            <Embed example="graph-bfs" atLine={16} nth={3} />
          </>
        ),
      },
    ],
  },
  {
    title: "Languages",
    docs: [
      {
        slug: "javascript",
        title: "JavaScript",
        summary: "A step interpreter that runs in your browser.",
        body: () => (
          <>
            <p>
              JavaScript is parsed and instrumented so that every statement reports a snapshot, every function call pushes a frame and every return value is captured. The instrumented program
              then runs natively in your browser, so it is fast and supports the language you already know: classes, closures, arrow functions, destructuring, <code>Map</code>,{" "}
              <code>Set</code>, recursion and callbacks like <code>map</code> and <code>forEach</code>.
            </p>
            <h3>Not supported</h3>
            <ul>
              <li>
                <code>async</code>/<code>await</code>, timers and generators run, but their frames are not tracked accurately.
              </li>
              <li>ES modules (<code>import</code>/<code>export</code>) and DOM access.</li>
            </ul>
          </>
        ),
      },
      {
        slug: "python",
        title: "Python",
        summary: "Real CPython via Pyodide.",
        body: () => (
          <>
            <p>
              Python runs on real CPython 3 compiled to WebAssembly (<a href="https://pyodide.org" target="_blank" rel="noreferrer">Pyodide</a>). StepViz uses <code>sys.settrace</code> to record
              every line, call and return, so behaviour matches what you would see on your own machine. The first Python run downloads the runtime (about 10 MB) and is cached afterwards.
            </p>
            <p>
              The standard library is available. <code>input()</code> is not supported, since programs run to completion before you step through them.
            </p>
            <Embed example="recursion" lang="python" atLine={3} />
          </>
        ),
      },
      {
        slug: "cpp",
        title: "C / C++",
        summary: "The StepViz C-family simulator.",
        body: () => (
          <>
            <p>
              C and C++ run on the StepViz <strong>simulator</strong>: a line-preserving translation of a teaching subset of the language that executes on the same step engine as JavaScript. Line
              numbers, frames and diagrams match your source exactly.
            </p>
            <h3>Supported</h3>
            <ul>
              <li>
                <code>int</code>, <code>long</code>, <code>double</code>, <code>char</code>, <code>bool</code>, <code>string</code>, <code>auto</code>, fixed-size and initialised arrays.
              </li>
              <li>
                <code>struct</code>/<code>class</code> with fields, constructors and initializer lists; pointers created with <code>new</code>, <code>-&gt;</code> and <code>nullptr</code>.
              </li>
              <li>
                <code>vector</code>, <code>stack</code>, <code>queue</code>, <code>unordered_map</code>/<code>map</code>, <code>set</code>, <code>swap</code>, <code>min</code>/<code>max</code>.
              </li>
              <li>
                <code>cout</code> (with <code>endl</code> and <code>boolalpha</code>), <code>printf</code>, <code>puts</code>.
              </li>
            </ul>
            <h3>Not yet supported</h3>
            <ul>
              <li>Pointer arithmetic, references to primitives, templates you define yourself, <code>cin</code> and overflow semantics.</li>
              <li>Integer division is truncated only when assigned to a variable declared as an integer type.</li>
            </ul>
            <Embed example="linked-list" lang="cpp" atLine={16} nth={2} />
          </>
        ),
      },
      {
        slug: "java",
        title: "Java (Beta)",
        summary: "Static methods, nested classes and collections.",
        body: () => (
          <>
            <p>
              Java support is in <strong>beta</strong> and runs on the same simulator as C/C++. Write a <code>public class Main</code> with a <code>main</code> method, static helper methods and{" "}
              <code>static class</code> nodes.
            </p>
            <ul>
              <li>
                Arrays (<code>new int[n]</code>, <code>{"{1, 2, 3}"}</code>, 2D arrays), <code>ArrayList</code>, <code>LinkedList</code>, <code>Queue</code>, <code>Stack</code>,{" "}
                <code>HashMap</code>, <code>HashSet</code>.
              </li>
              <li>
                <code>System.out.println</code>/<code>print</code>/<code>printf</code>, <code>Arrays.toString</code>, <code>Math</code>.
              </li>
              <li>In constructors, assign fields through <code>this.field = value</code>.</li>
            </ul>
            <Embed example="hash-map" lang="java" atLine={9} nth={2} />
          </>
        ),
      },
    ],
  },
  {
    title: "Advanced",
    docs: [
      {
        slug: "share-result",
        title: "Share result",
        summary: "Links, screenshots and local history.",
        body: () => (
          <>
            <p>
              <strong>Share Result</strong> copies a link that contains your code (compressed into the URL), the language and the step you are on. Anyone who opens it sees the same program,
              already run, at the same step. Nothing is uploaded to a server.
            </p>
            <p>
              <strong>Save Screenshot</strong> exports the frames-and-objects canvas at 2× resolution as a PNG – handy for slides and notes.
            </p>
            <p>
              <strong>Local History</strong> keeps your last 25 runs in this browser&apos;s local storage. Clear it at any time from the history panel.
            </p>
          </>
        ),
      },
      {
        slug: "playback-speed",
        title: "Playback speed",
        summary: "Auto Play, speed, zoom and appearance.",
        body: () => (
          <>
            <p>
              <strong>Auto Play</strong> advances one step at a time. The speed slider ranges from 0.25× to <strong>5×</strong>; at 1× a step lasts 0.9 seconds. Playback stops at the last step;
              pressing Auto Play again restarts from the beginning.
            </p>
            <p>
              Use the zoom slider or <strong>Fit to window</strong> to scale the canvas. The appearance panel lets you choose a theme (Classic / Soft), key-value layout (Side by side / Stacked),
              value font (Monospaced / Proportional), spacing (Standard / Comfortable) and transition (Morph / Crossfade). Preferences are remembered on this device.
            </p>
          </>
        ),
      },
      {
        slug: "keyboard-shortcuts",
        title: "Keyboard shortcuts",
        summary: "Drive the visualizer without the mouse.",
        body: () => (
          <>
            <table>
              <thead>
                <tr>
                  <th>Key</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["→ or L", "Next step"],
                  ["← or H", "Previous step"],
                  ["Space", "Auto Play / Pause"],
                  ["Home", "Reset to the first step"],
                  ["End", "Jump to the last step"],
                  ["F", "Fit canvas to window"],
                  ["M", "Mute / unmute step sounds"],
                  ["Ctrl/⌘ + Enter", "Run code (in the editor)"],
                ].map(([k, a]) => (
                  <tr key={k}>
                    <td>
                      <kbd>{k}</kbd>
                    </td>
                    <td>{a}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p>Shortcuts are ignored while you are typing in the editor or a text field.</p>
            <CodeBlock lang="javascript" code={`// Try it: run this, then hold → to fly through the loop\nlet total = 0;\nfor (let i = 1; i <= 5; i++) {\n  total += i;\n}`} />
          </>
        ),
      },
    ],
  },
];

export const ALL_DOCS = DOC_GROUPS.flatMap((g) => g.docs.map((d) => ({ ...d, group: g.title })));
export const docBySlug = (slug: string) => ALL_DOCS.find((d) => d.slug === slug);

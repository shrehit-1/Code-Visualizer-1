import type { ReactNode } from "react";
import { CodeBlock, Embed } from "@/components/viz/Embed";

export interface Article {
  slug: string;
  title: string;
  excerpt: string;
  tag: string;
  minutes: number;
  date: string;
  body: () => ReactNode;
}

const COUNTDOWN = `function countdown(n) {
  if (n === 0) {
    return "liftoff";
  }
  const result = countdown(n - 1);
  return result;
}

console.log(countdown(3));`;

const SUM = `def total(items):
    if not items:
        return 0
    first = items[0]
    rest = total(items[1:])
    return first + rest

print(total([4, 7, 1]))`;

const TWO_POINTER = `function isPalindrome(s) {
  let left = 0;
  let right = s.length - 1;
  while (left < right) {
    if (s[left] !== s[right]) {
      return false;
    }
    left++;
    right--;
  }
  return true;
}

console.log(isPalindrome("racecar"));`;

const CYCLE = `class Node {
  constructor(val) {
    this.val = val;
    this.next = null;
  }
}

const a = new Node("a");
const b = new Node("b");
const c = new Node("c");
a.next = b;
b.next = c;
c.next = a;

let slow = a;
let fast = a;
do {
  slow = slow.next;
  fast = fast.next.next;
} while (slow !== fast);
console.log("cycle found at", slow.val);`;

export const ARTICLES: Article[] = [
  {
    slug: "how-recursion-unwinds",
    title: "How recursion unwinds, one frame at a time",
    excerpt: "Recursion feels like magic until you can see the stack. Follow every call down, then watch the return values carry the answer back up.",
    tag: "Recursion",
    minutes: 6,
    date: "2026-11-18",
    body: () => (
      <>
        <p>
          Most explanations of recursion start with a definition. Let&apos;s start with a picture instead. Every time a function calls itself, the computer stops what it is doing, sets the
          current call aside in a <strong>frame</strong>, and starts a brand-new frame for the inner call. Nothing is lost; it is just paused.
        </p>
        <CodeBlock code={COUNTDOWN} />
        <p>
          The function above counts down to zero and hands a string back. Step through it below. On the way <em>down</em>, a new <code>countdown()</code> frame appears for 3, 2, 1 and 0. Notice
          that every frame keeps its own <code>n</code>: they don&apos;t overwrite each other.
        </p>
        <Embed code={COUNTDOWN} atLine={3} caption="Four frames stacked up. The bottom one is about to hit the base case." />
        <h2>The base case is the turning point</h2>
        <p>
          When <code>n</code> reaches 0, the function finally returns without calling itself. That is the <strong>base case</strong>, and it is the moment the stack stops growing. From here on,
          each frame finishes in reverse order: last in, first out.
        </p>
        <p>
          Keep stepping and look for two things: the coral <em>returns</em> pill when a frame finishes, and the cyan <em>returned</em> pill when that value lands in the frame below. That hand-off
          is the whole trick.
        </p>
        <h2>Building an answer on the way back</h2>
        <p>
          Countdown passes the same value back unchanged. More useful recursive functions combine the returned value with something they remembered. This Python function sums a list by adding
          the first item to the total of the rest:
        </p>
        <Embed code={SUM} lang="python" atLine={6} caption="Each frame waits for rest, then adds its own first." />
        <p>
          Watch the <code>rest</code> variable in each frame: it is empty until the inner call returns, then it fills in, and the frame can finally compute <code>first + rest</code>. Once you have
          seen this a few times, recursive code stops looking like a riddle. It is a stack of paused calls waiting for an answer.
        </p>
      </>
    ),
  },
  {
    slug: "two-pointers-in-motion",
    title: "Two pointers in motion",
    excerpt: "Left and right walk towards each other. See the indexes move under the string and understand why the loop stops exactly when it should.",
    tag: "Arrays",
    minutes: 4,
    date: "2026-11-04",
    body: () => (
      <>
        <p>
          The two-pointer technique solves many array and string problems in a single pass. Put one index at the start, one at the end, and move them towards each other while you compare.
        </p>
        <CodeBlock code={TWO_POINTER} />
        <p>
          In StepViz, integer variables named <code>left</code> and <code>right</code> appear as arrows under the cells they point to. Strings are not drawn as arrays, so the snippet below
          converts the string to an array first to make the pointers visible.
        </p>
        <Embed
          code={`function isPalindrome(text) {
  const s = [...text];
  let left = 0;
  let right = s.length - 1;
  while (left < right) {
    if (s[left] !== s[right]) {
      return false;
    }
    left++;
    right--;
  }
  return true;
}

console.log(isPalindrome("racecar"));`}
          atLine={9}
          nth={2}
          caption="left and right close in on the middle of “racecar”."
        />
        <h2>Why the loop condition is left &lt; right</h2>
        <p>
          When the pointers meet on the middle character, there is nothing left to compare: a character always equals itself. Step to the end and you will see the loop exit with{" "}
          <code>left === right === 3</code>. For an even-length string the pointers cross instead of meeting, and the same condition stops the loop.
        </p>
      </>
    ),
  },
  {
    slug: "catching-a-cycle",
    title: "Catching a cycle with a slow and a fast pointer",
    excerpt: "Floyd's tortoise and hare, visualised: two pointers race around a looping linked list until they land on the same node.",
    tag: "Linked lists",
    minutes: 5,
    date: "2026-10-21",
    body: () => (
      <>
        <p>
          A linked list with a cycle never reaches <code>null</code>. If you walk it naively you loop forever. Floyd&apos;s algorithm uses two pointers: <code>slow</code> moves one node at a time,
          <code>fast</code> moves two. If there is a cycle, fast eventually laps slow and they meet.
        </p>
        <Embed code={CYCLE} atLine={19} nth={2} caption="StepViz detects the cycle and marks where the list loops back with ↺." />
        <h2>Reading the badges</h2>
        <p>
          The list is drawn once, from <code>a</code>. Every other variable that points into it (<code>b</code>, <code>c</code>, <code>slow</code>, <code>fast</code>) is shown as a badge on top of
          the node it references. Step forward and watch the <code>fast</code> badge jump two nodes for every one that <code>slow</code> moves.
        </p>
        <p>
          Because the cycle has three nodes, the pointers meet after three iterations, back on node <code>a</code>. Try changing <code>c.next = a</code> to <code>c.next = b</code> in the
          visualizer and see how the meeting point moves.
        </p>
      </>
    ),
  },
];

export const articleBySlug = (s: string) => ARTICLES.find((a) => a.slug === s);

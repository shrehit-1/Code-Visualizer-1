import type { Language } from "./engine/types";

export interface Example {
  id: string;
  title: string;
  description: string;
  structure: string;
  featured?: number;
  code: Record<Language, string>;
}

export const EXAMPLES: Example[] = [
  {
    id: "add",
    title: "Add Two Numbers",
    description: "The smallest possible program: a function call, its arguments, and a return value travelling back.",
    structure: "Call frames",
    code: {
      javascript: `function add(a, b) {
  return a + b;
}

console.log(add(1, 2));`,
      python: `def add(a, b):
    return a + b

print(add(1, 2))`,
      cpp: `#include <iostream>
using namespace std;

int add(int a, int b) {
    return a + b;
}

int main() {
    cout << add(1, 2) << endl;
    return 0;
}`,
      java: `public class Main {
    static int add(int a, int b) {
        return a + b;
    }

    public static void main(String[] args) {
        System.out.println(add(1, 2));
    }
}`,
    },
  },
  {
    id: "recursion",
    featured: 1,
    title: "Recursion",
    description: "Factorial with a growing call stack. Watch each frame wait for the one above it, then unwind with its result.",
    structure: "Call frames",
    code: {
      javascript: `function factorial(n) {
  if (n <= 1) {
    return 1;
  }
  return n * factorial(n - 1);
}

const result = factorial(4);
console.log("4! =", result);`,
      python: `def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

result = factorial(4)
print("4! =", result)`,
      cpp: `#include <iostream>
using namespace std;

int factorial(int n) {
    if (n <= 1) {
        return 1;
    }
    return n * factorial(n - 1);
}

int main() {
    int result = factorial(4);
    cout << "4! = " << result << endl;
    return 0;
}`,
      java: `public class Main {
    static int factorial(int n) {
        if (n <= 1) {
            return 1;
        }
        return n * factorial(n - 1);
    }

    public static void main(String[] args) {
        int result = factorial(4);
        System.out.println("4! = " + result);
    }
}`,
    },
  },
  {
    id: "matrix",
    featured: 2,
    title: "Matrix Rotation",
    description: "Rotate a 3×3 grid 90° clockwise in place: transpose across the diagonal, then reverse each row.",
    structure: "2D array",
    code: {
      javascript: `function rotate(matrix) {
  const n = matrix.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const tmp = matrix[i][j];
      matrix[i][j] = matrix[j][i];
      matrix[j][i] = tmp;
    }
  }
  for (let i = 0; i < n; i++) {
    const row = matrix[i];
    row.reverse();
  }
  return matrix;
}

const grid = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
];
rotate(grid);
console.log(grid);`,
      python: `def rotate(matrix):
    n = len(matrix)
    for i in range(n):
        for j in range(i + 1, n):
            matrix[i][j], matrix[j][i] = matrix[j][i], matrix[i][j]
    for row in matrix:
        row.reverse()
    return matrix

grid = [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
]
rotate(grid)
print(grid)`,
      cpp: `#include <iostream>
#include <vector>
using namespace std;

void rotate(vector<vector<int>>& matrix) {
    int n = matrix.size();
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            swap(matrix[i][j], matrix[j][i]);
        }
    }
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n - 1 - j; j++) {
            swap(matrix[i][j], matrix[i][n - 1 - j]);
        }
    }
}

int main() {
    vector<vector<int>> grid = {
        {1, 2, 3},
        {4, 5, 6},
        {7, 8, 9}
    };
    rotate(grid);
    cout << grid[0][0] << " " << grid[0][1] << " " << grid[0][2] << endl;
    return 0;
}`,
      java: `public class Main {
    static void rotate(int[][] matrix) {
        int n = matrix.length;
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                int tmp = matrix[i][j];
                matrix[i][j] = matrix[j][i];
                matrix[j][i] = tmp;
            }
        }
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n - 1 - j; j++) {
                int tmp = matrix[i][j];
                matrix[i][j] = matrix[i][n - 1 - j];
                matrix[i][n - 1 - j] = tmp;
            }
        }
    }

    public static void main(String[] args) {
        int[][] grid = {
            {1, 2, 3},
            {4, 5, 6},
            {7, 8, 9}
        };
        rotate(grid);
        System.out.println(Arrays.toString(grid[0]));
    }
}`,
    },
  },
  {
    id: "linked-list",
    featured: 3,
    title: "Linked List",
    description: "Build a three-node list, then reverse it by re-pointing each next arrow. Pointer badges show prev, cur and next.",
    structure: "Linked list",
    code: {
      javascript: `class ListNode {
  constructor(val) {
    this.val = val;
    this.next = null;
  }
}

function reverse(head) {
  let prev = null;
  let cur = head;
  while (cur !== null) {
    const next = cur.next;
    cur.next = prev;
    prev = cur;
    cur = next;
  }
  return prev;
}

let head = new ListNode(1);
head.next = new ListNode(2);
head.next.next = new ListNode(3);
head = reverse(head);`,
      python: `class ListNode:
    def __init__(self, val):
        self.val = val
        self.next = None

def reverse(head):
    prev = None
    cur = head
    while cur is not None:
        nxt = cur.next
        cur.next = prev
        prev = cur
        cur = nxt
    return prev

head = ListNode(1)
head.next = ListNode(2)
head.next.next = ListNode(3)
head = reverse(head)`,
      cpp: `#include <iostream>
using namespace std;

struct ListNode {
    int val;
    ListNode* next;
    ListNode(int v) : val(v), next(nullptr) {}
};

ListNode* reverse(ListNode* head) {
    ListNode* prev = nullptr;
    ListNode* cur = head;
    while (cur != nullptr) {
        ListNode* next = cur->next;
        cur->next = prev;
        prev = cur;
        cur = next;
    }
    return prev;
}

int main() {
    ListNode* head = new ListNode(1);
    head->next = new ListNode(2);
    head->next->next = new ListNode(3);
    head = reverse(head);
    return 0;
}`,
      java: `public class Main {
    static class ListNode {
        int val;
        ListNode next;
        ListNode(int val) {
            this.val = val;
        }
    }

    static ListNode reverse(ListNode head) {
        ListNode prev = null;
        ListNode cur = head;
        while (cur != null) {
            ListNode next = cur.next;
            cur.next = prev;
            prev = cur;
            cur = next;
        }
        return prev;
    }

    public static void main(String[] args) {
        ListNode head = new ListNode(1);
        head.next = new ListNode(2);
        head.next.next = new ListNode(3);
        head = reverse(head);
    }
}`,
    },
  },
  {
    id: "queue",
    featured: 4,
    title: "Queue",
    description: "First in, first out. Customers join at the back and are served from the front.",
    structure: "Queue",
    code: {
      javascript: `const queue = [];
queue.push("Ada");
queue.push("Linus");
queue.push("Grace");

while (queue.length > 0) {
  const person = queue.shift();
  console.log("Serving", person);
}`,
      python: `from collections import deque

queue = deque()
queue.append("Ada")
queue.append("Linus")
queue.append("Grace")

while queue:
    person = queue.popleft()
    print("Serving", person)`,
      cpp: `#include <iostream>
#include <queue>
using namespace std;

int main() {
    queue<string> q;
    q.push("Ada");
    q.push("Linus");
    q.push("Grace");

    while (!q.empty()) {
        string person = q.front();
        q.pop();
        cout << "Serving " << person << endl;
    }
    return 0;
}`,
      java: `public class Main {
    public static void main(String[] args) {
        Queue<String> queue = new LinkedList<>();
        queue.offer("Ada");
        queue.offer("Linus");
        queue.offer("Grace");

        while (!queue.isEmpty()) {
            String person = queue.poll();
            System.out.println("Serving " + person);
        }
    }
}`,
    },
  },
  {
    id: "stack",
    featured: 5,
    title: "Stack",
    description: "Check balanced brackets: push every opener, pop and compare on every closer. Last in, first out.",
    structure: "Stack",
    code: {
      javascript: `function isBalanced(s) {
  const stack = [];
  const pairs = { ")": "(", "]": "[", "}": "{" };
  for (const ch of s) {
    if (ch === "(" || ch === "[" || ch === "{") {
      stack.push(ch);
    } else {
      const top = stack.pop();
      if (top !== pairs[ch]) {
        return false;
      }
    }
  }
  return stack.length === 0;
}

console.log(isBalanced("{[()]}"));`,
      python: `def is_balanced(s):
    stack = []
    pairs = {")": "(", "]": "[", "}": "{"}
    for ch in s:
        if ch in "([{":
            stack.append(ch)
        else:
            top = stack.pop() if stack else None
            if top != pairs[ch]:
                return False
    return len(stack) == 0

print(is_balanced("{[()]}"))`,
      cpp: `#include <iostream>
#include <stack>
using namespace std;

bool isBalanced(string s) {
    stack<char> st;
    for (char ch : s) {
        if (ch == '(' || ch == '[' || ch == '{') {
            st.push(ch);
        } else {
            if (st.empty()) return false;
            char top = st.top();
            st.pop();
            if (ch == ')' && top != '(') return false;
            if (ch == ']' && top != '[') return false;
            if (ch == '}' && top != '{') return false;
        }
    }
    return st.empty();
}

int main() {
    cout << boolalpha << isBalanced("{[()]}") << endl;
    return 0;
}`,
      java: `public class Main {
    static boolean isBalanced(String s) {
        Stack<Character> stack = new Stack<>();
        for (char ch : s.toCharArray()) {
            if (ch == '(' || ch == '[' || ch == '{') {
                stack.push(ch);
            } else {
                if (stack.isEmpty()) return false;
                char top = stack.pop();
                if (ch == ')' && top != '(') return false;
                if (ch == ']' && top != '[') return false;
                if (ch == '}' && top != '{') return false;
            }
        }
        return stack.isEmpty();
    }

    public static void main(String[] args) {
        System.out.println(isBalanced("{[()]}"));
    }
}`,
    },
  },
  {
    id: "binary-tree",
    featured: 6,
    title: "Binary Tree",
    description: "Insert values into a binary search tree, then walk it in order to get a sorted list.",
    structure: "Binary tree",
    code: {
      javascript: `class TreeNode {
  constructor(val) {
    this.val = val;
    this.left = null;
    this.right = null;
  }
}

function insert(root, val) {
  if (root === null) {
    return new TreeNode(val);
  }
  if (val < root.val) {
    root.left = insert(root.left, val);
  } else {
    root.right = insert(root.right, val);
  }
  return root;
}

function inorder(node, out) {
  if (node === null) return;
  inorder(node.left, out);
  out.push(node.val);
  inorder(node.right, out);
}

let root = null;
for (const v of [8, 3, 10, 1, 6, 14]) {
  root = insert(root, v);
}
const sorted = [];
inorder(root, sorted);
console.log(sorted);`,
      python: `class TreeNode:
    def __init__(self, val):
        self.val = val
        self.left = None
        self.right = None

def insert(root, val):
    if root is None:
        return TreeNode(val)
    if val < root.val:
        root.left = insert(root.left, val)
    else:
        root.right = insert(root.right, val)
    return root

def inorder(node, out):
    if node is None:
        return
    inorder(node.left, out)
    out.append(node.val)
    inorder(node.right, out)

root = None
for v in [8, 3, 10, 1, 6, 14]:
    root = insert(root, v)
result = []
inorder(root, result)
print(result)`,
      cpp: `#include <iostream>
#include <vector>
using namespace std;

struct TreeNode {
    int val;
    TreeNode* left;
    TreeNode* right;
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
};

TreeNode* insert(TreeNode* root, int val) {
    if (root == nullptr) {
        return new TreeNode(val);
    }
    if (val < root->val) {
        root->left = insert(root->left, val);
    } else {
        root->right = insert(root->right, val);
    }
    return root;
}

void inorder(TreeNode* node, vector<int>& out) {
    if (node == nullptr) return;
    inorder(node->left, out);
    out.push_back(node->val);
    inorder(node->right, out);
}

int main() {
    int values[] = {8, 3, 10, 1, 6, 14};
    TreeNode* root = nullptr;
    for (int v : values) {
        root = insert(root, v);
    }
    vector<int> sorted;
    inorder(root, sorted);
    return 0;
}`,
      java: `public class Main {
    static class TreeNode {
        int val;
        TreeNode left;
        TreeNode right;
        TreeNode(int val) {
            this.val = val;
        }
    }

    static TreeNode insert(TreeNode root, int val) {
        if (root == null) {
            return new TreeNode(val);
        }
        if (val < root.val) {
            root.left = insert(root.left, val);
        } else {
            root.right = insert(root.right, val);
        }
        return root;
    }

    static void inorder(TreeNode node, List<Integer> out) {
        if (node == null) return;
        inorder(node.left, out);
        out.add(node.val);
        inorder(node.right, out);
    }

    public static void main(String[] args) {
        int[] values = {8, 3, 10, 1, 6, 14};
        TreeNode root = null;
        for (int v : values) {
            root = insert(root, v);
        }
        List<Integer> sorted = new ArrayList<>();
        inorder(root, sorted);
        System.out.println(sorted);
    }
}`,
    },
  },
  {
    id: "hash-map",
    featured: 7,
    title: "Hash Map Lookup",
    description: "Two Sum in one pass: remember every number you have seen and look up the complement in O(1).",
    structure: "Hash map",
    code: {
      javascript: `function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) {
      return [seen.get(need), i];
    }
    seen.set(nums[i], i);
  }
  return [];
}

const nums = [2, 7, 11, 15];
console.log(twoSum(nums, 18));`,
      python: `def two_sum(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        need = target - x
        if need in seen:
            return [seen[need], i]
        seen[x] = i
    return []

nums = [2, 7, 11, 15]
print(two_sum(nums, 18))`,
      cpp: `#include <iostream>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> twoSum(vector<int>& nums, int target) {
    unordered_map<int, int> seen;
    for (int i = 0; i < nums.size(); i++) {
        int need = target - nums[i];
        if (seen.count(need)) {
            return {seen[need], i};
        }
        seen[nums[i]] = i;
    }
    return {};
}

int main() {
    vector<int> nums = {2, 7, 11, 15};
    vector<int> ans = twoSum(nums, 18);
    cout << ans[0] << ", " << ans[1] << endl;
    return 0;
}`,
      java: `public class Main {
    static int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int need = target - nums[i];
            if (seen.containsKey(need)) {
                return new int[]{seen.get(need), i};
            }
            seen.put(nums[i], i);
        }
        return new int[]{};
    }

    public static void main(String[] args) {
        int[] nums = {2, 7, 11, 15};
        System.out.println(Arrays.toString(twoSum(nums, 18)));
    }
}`,
    },
  },
  {
    id: "graph-bfs",
    featured: 8,
    title: "Graph BFS",
    description: "Breadth-first search explores a graph level by level using a queue and a visited set.",
    structure: "Graph",
    code: {
      javascript: `const graph = {
  A: ["B", "C"],
  B: ["D"],
  C: ["D", "E"],
  D: ["F"],
  E: ["F"],
  F: [],
};

function bfs(start) {
  const visited = new Set([start]);
  const queue = [start];
  const order = [];
  while (queue.length > 0) {
    const node = queue.shift();
    order.push(node);
    for (const next of graph[node]) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return order;
}

console.log(bfs("A"));`,
      python: `from collections import deque

graph = {
    "A": ["B", "C"],
    "B": ["D"],
    "C": ["D", "E"],
    "D": ["F"],
    "E": ["F"],
    "F": [],
}

def bfs(start):
    visited = {start}
    queue = deque([start])
    order = []
    while queue:
        node = queue.popleft()
        order.append(node)
        for nxt in graph[node]:
            if nxt not in visited:
                visited.add(nxt)
                queue.append(nxt)
    return order

print(bfs("A"))`,
      cpp: `#include <iostream>
#include <queue>
#include <vector>
using namespace std;

vector<vector<int>> graph = {{1, 2}, {3}, {3, 4}, {5}, {5}, {}};

vector<int> bfs(int start) {
    vector<bool> visited(6, false);
    queue<int> q;
    vector<int> order;
    visited[start] = true;
    q.push(start);
    while (!q.empty()) {
        int node = q.front();
        q.pop();
        order.push_back(node);
        for (int next : graph[node]) {
            if (!visited[next]) {
                visited[next] = true;
                q.push(next);
            }
        }
    }
    return order;
}

int main() {
    vector<int> order = bfs(0);
    for (int x : order) cout << x << " ";
    cout << endl;
    return 0;
}`,
      java: `public class Main {
    static int[][] graph = {{1, 2}, {3}, {3, 4}, {5}, {5}, {}};

    static List<Integer> bfs(int start) {
        boolean[] visited = new boolean[6];
        Queue<Integer> queue = new LinkedList<>();
        List<Integer> order = new ArrayList<>();
        visited[start] = true;
        queue.offer(start);
        while (!queue.isEmpty()) {
            int node = queue.poll();
            order.add(node);
            for (int next : graph[node]) {
                if (!visited[next]) {
                    visited[next] = true;
                    queue.offer(next);
                }
            }
        }
        return order;
    }

    public static void main(String[] args) {
        System.out.println(bfs(0));
    }
}`,
    },
  },
  {
    id: "bubble-sort",
    title: "Bubble Sort",
    description: "Repeatedly swap neighbours that are out of order. Index pointers i and j ride along under the array.",
    structure: "Array",
    code: {
      javascript: `function bubbleSort(arr) {
  const n = arr.length;
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < n - 1 - i; j++) {
      if (arr[j] > arr[j + 1]) {
        const tmp = arr[j];
        arr[j] = arr[j + 1];
        arr[j + 1] = tmp;
      }
    }
  }
  return arr;
}

console.log(bubbleSort([5, 2, 8, 1, 9]));`,
      python: `def bubble_sort(arr):
    n = len(arr)
    for i in range(n - 1):
        for j in range(n - 1 - i):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
    return arr

print(bubble_sort([5, 2, 8, 1, 9]))`,
      cpp: `#include <iostream>
using namespace std;

void bubbleSort(int arr[], int n) {
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - 1 - i; j++) {
            if (arr[j] > arr[j + 1]) {
                swap(arr[j], arr[j + 1]);
            }
        }
    }
}

int main() {
    int arr[] = {5, 2, 8, 1, 9};
    bubbleSort(arr, 5);
    for (int i = 0; i < 5; i++) cout << arr[i] << " ";
    cout << endl;
    return 0;
}`,
      java: `public class Main {
    static void bubbleSort(int[] arr) {
        int n = arr.length;
        for (int i = 0; i < n - 1; i++) {
            for (int j = 0; j < n - 1 - i; j++) {
                if (arr[j] > arr[j + 1]) {
                    int tmp = arr[j];
                    arr[j] = arr[j + 1];
                    arr[j + 1] = tmp;
                }
            }
        }
    }

    public static void main(String[] args) {
        int[] arr = {5, 2, 8, 1, 9};
        bubbleSort(arr);
        System.out.println(Arrays.toString(arr));
    }
}`,
    },
  },
];

export const FEATURED = EXAMPLES.filter((e) => e.featured).sort((a, b) => a.featured! - b.featured!);
export const exampleById = (id: string) => EXAMPLES.find((e) => e.id === id);

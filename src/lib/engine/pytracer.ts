// Generated from pytracer.py — the Python side of the StepViz tracer (runs inside Pyodide).
export const PY_TRACER = String.raw`import sys, io, json, types, math, collections


class _StepVizLimit(BaseException):
    pass


def __stepviz_run(code, max_steps=10000, max_bytes=256 * 1024 * 1024):
    FILE = "<stepviz>"
    steps = []
    out = io.StringIO()
    ids = {}
    keep = []
    state = {"bytes": 0, "incoming": None, "truncated": False}
    MAX_ITEMS = 200

    def oid(o):
        k = id(o)
        if k not in ids:
            ids[k] = len(ids) + 1
            keep.append(o)
        return ids[k]

    def val(v, heap, depth):
        if v is None:
            return {"t": "null"}
        if isinstance(v, bool):
            return {"t": "bool", "v": v}
        if isinstance(v, int):
            if abs(v) > 2**53:
                return {"t": "str", "v": str(v)}
            return {"t": "num", "v": v}
        if isinstance(v, float):
            if math.isnan(v) or math.isinf(v):
                return {"t": "str", "v": str(v)}
            return {"t": "num", "v": v}
        if isinstance(v, str):
            return {"t": "str", "v": v}
        if isinstance(v, (types.FunctionType, types.BuiltinFunctionType, types.MethodType, type, types.ModuleType)):
            return {"t": "fn", "name": getattr(v, "__name__", "fn")}
        i = oid(v)
        if i not in heap and depth < 60:
            fill(i, v, heap, depth + 1)
        return {"t": "ref", "id": i}

    def fill(i, v, heap, depth):
        cls = type(v).__name__
        if isinstance(v, (list, collections.deque)):
            o = {"id": i, "kind": "array", "cls": None if cls == "list" else cls, "items": []}
            heap[i] = o
            for x in list(v)[:MAX_ITEMS]:
                o["items"].append(val(x, heap, depth))
        elif isinstance(v, tuple):
            o = {"id": i, "kind": "tuple", "items": []}
            heap[i] = o
            for x in v[:MAX_ITEMS]:
                o["items"].append(val(x, heap, depth))
        elif isinstance(v, dict):
            o = {"id": i, "kind": "map", "cls": cls, "entries": []}
            heap[i] = o
            for n, (k, x) in enumerate(v.items()):
                if n >= MAX_ITEMS:
                    break
                o["entries"].append({"k": val(k, heap, depth), "v": val(x, heap, depth)})
        elif isinstance(v, (set, frozenset)):
            o = {"id": i, "kind": "set", "cls": cls, "items": []}
            heap[i] = o
            try:
                items = sorted(v)
            except Exception:
                items = list(v)
            for x in items[:MAX_ITEMS]:
                o["items"].append(val(x, heap, depth))
        elif hasattr(v, "__dict__"):
            o = {"id": i, "kind": "object", "cls": cls, "entries": []}
            heap[i] = o
            for k, x in list(vars(v).items())[:MAX_ITEMS]:
                o["entries"].append({"k": {"t": "str", "v": k}, "v": val(x, heap, depth)})
        else:
            o = {"id": i, "kind": "object", "cls": cls, "entries": [{"k": {"t": "str", "v": "value"}, "v": {"t": "str", "v": repr(v)}}]}
            heap[i] = o

    hidden = {"__builtins__", "__name__", "__doc__", "__package__", "__loader__", "__spec__", "__annotations__", "__file__", "__cached__"}

    def frames_of(frame):
        chain = []
        f = frame
        while f is not None:
            if f.f_code.co_filename == FILE and not (f.f_code.co_name.startswith("<") and f.f_code.co_name != "<module>"):
                chain.append(f)
            f = f.f_back
        chain.reverse()
        return chain

    def record(frame, event, line, ret=None, has_ret=False, error=None):
        if len(steps) >= max_steps or state["bytes"] > max_bytes:
            state["truncated"] = True
            raise _StepVizLimit()
        heap = {}
        frames = []
        for f in frames_of(frame):
            is_mod = f.f_code.co_name == "<module>"
            name = "Global" if is_mod else f.f_code.co_name
            vs = []
            for k, x in list(f.f_locals.items()):
                if k in hidden or k.startswith("__stepviz") or k.startswith("_StepViz"):
                    continue
                if isinstance(x, types.ModuleType):
                    continue
                vs.append({"name": k, "val": val(x, heap, 0)})
            frames.append({"id": id(f) % 1000000007, "name": name, "vars": vs})
        step = {"line": line, "event": event, "frames": frames, "heap": heap, "stdout": out.getvalue()}
        if has_ret:
            step["returned"] = {"fn": frame.f_code.co_name, "val": val(ret, heap, 0)}
        if event == "step" and state["incoming"] is not None:
            step["incoming"] = state["incoming"]
            state["incoming"] = None
        if error:
            step["error"] = error
        state["bytes"] += 96 + len(heap) * 64 + len(out.getvalue())
        steps.append(step)
        return step

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != FILE:
            return None
        hidden_frame = frame.f_code.co_name.startswith("<") and frame.f_code.co_name != "<module>"
        if hidden_frame:
            return tracer
        if event == "call" and frame.f_code.co_name != "<module>":
            record(frame, "call", frame.f_lineno)
        elif event == "line":
            record(frame, "step", frame.f_lineno)
        elif event == "return" and frame.f_code.co_name != "<module>":
            s = record(frame, "return", frame.f_lineno, arg, True)
            state["incoming"] = s["returned"]
        return tracer

    g = {"__name__": "__main__", "__builtins__": __builtins__}
    error = None
    old_out = sys.stdout
    sys.stdout = out
    try:
        compiled = compile(code, FILE, "exec")
    except SyntaxError as e:
        sys.stdout = old_out
        msg = "SyntaxError: %s (line %s)" % (e.msg, e.lineno)
        return json.dumps({"steps": [{"line": e.lineno or 1, "event": "error", "frames": [], "heap": {}, "stdout": "", "error": msg}], "error": msg, "truncated": False, "bytes": 0})
    last_frame = {"f": None}
    try:
        sys.settrace(tracer)
        exec(compiled, g)
    except _StepVizLimit:
        error = "Step limit reached (%s steps). Execution stopped." % format(max_steps, ",")
    except BaseException as e:
        tb = e.__traceback__
        line = None
        while tb is not None:
            if tb.tb_frame.f_code.co_filename == FILE:
                line = tb.tb_lineno
            tb = tb.tb_next
        error = "%s: %s" % (type(e).__name__, e)
        if line is not None:
            error += " (line %d)" % line
    finally:
        sys.settrace(None)
        sys.stdout = old_out
    if error:
        last = steps[-1] if steps else {"line": 1, "frames": [], "heap": {}}
        steps.append({"line": last["line"], "event": "error", "frames": last["frames"], "heap": last["heap"], "stdout": out.getvalue(), "error": error})
    else:
        # final state: global frame after the program finished
        heap = {}
        vs = []
        for k, x in list(g.items()):
            if k in hidden or k.startswith("__stepviz") or isinstance(x, types.ModuleType):
                continue
            vs.append({"name": k, "val": val(x, heap, 0)})
        step = {"line": 0, "event": "step", "frames": [{"id": 0, "name": "Global", "vars": vs}], "heap": heap, "stdout": out.getvalue()}
        if state["incoming"] is not None:
            step["incoming"] = state["incoming"]
        steps.append(step)
    return json.dumps({"steps": steps, "error": error, "truncated": state["truncated"], "bytes": state["bytes"]})
`;

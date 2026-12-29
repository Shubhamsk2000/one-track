#!/usr/bin/env python3
"""Local learning platform. Start with: python3 server.py   (standard library only)

It runs the code you type, with your own user's permissions, so it listens on
this machine only and refuses requests that did not come from its own page.
"""
import argparse, json, os, re, secrets, signal, subprocess, sys, tempfile, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
STATE = ROOT / "data" / "progress.json"
TOKEN = secrets.token_urlsafe(24)
LOCK = threading.Lock()
MARK = "\x1eCHECK"
MAX_OUTPUT = 100_000
BUCKETS = {"done", "drafts", "notes", "cards", "settings", "days", "steps", "quiz", "ship"}
TYPES = {".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml"}

# ---------- course files ----------

def parse_quiz(text):
    out = []
    for line in text.splitlines():
        tag, body = line[:2], line[2:].strip()
        if tag == "? ":
            out.append({"q": body, "options": [], "why": ""})
        elif tag in ("+ ", "- "):
            out[-1]["options"].append({"t": body, "ok": tag == "+ "})
        elif tag == "> ":
            out[-1]["why"] = body
    return out


def parse_blocks(path):
    """Split a file into '@@ kind | arg | arg' headers and the text below each."""
    blocks = []
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.startswith("@@ "):
            blocks.append([[p.strip() for p in line[3:].split("|")], ""])
        else:
            blocks[-1][1] += line + "\n"
    return blocks


def parse_study(text):
    """= goal   * kind | who | what | url | why   ? question   ! answer   --- longer text"""
    head, _, deep = text.partition("\n---\n")
    out = {"goals": [], "sources": [], "questions": [], "deep": deep}
    for line in head.splitlines():
        tag, body = line[:2], line[2:].strip()
        if tag == "= ":
            out["goals"].append(body)
        elif tag == "* ":
            out["sources"].append(dict(zip(("kind", "from", "part", "url", "why"), (p.strip() for p in body.split("|")))))
        elif tag == "? ":
            out["questions"].append({"q": body, "a": ""})
        elif tag == "! ":
            out["questions"][-1]["a"] = body
    return out


def parse_milestones(text):
    out = []
    for line in text.splitlines():
        if line.startswith("## "):
            out.append({"title": line[3:], "intro": "", "tasks": [], "done": ""})
        elif line.startswith("- [ ] "):
            out[-1]["tasks"].append(line[6:])
        elif line.startswith("> Done when: "):
            out[-1]["done"] = line[13:]
        else:
            out[-1]["intro"] += line + "\n"
    return out


def load_project(path):
    (kind, pid, title, minutes, tier, stage, after), _ = (blocks := parse_blocks(path))[0]
    item = {"kind": kind, "id": pid, "title": title, "minutes": int(minutes), "tier": tier, "stage": stage, "after": after}
    item.update({args[0]: text.strip("\n") for args, text in blocks[1:]})
    item["milestones"] = parse_milestones(item["milestones"])
    item["stack"] = [t.strip() for t in item["stack"].split(",")]
    return item


def load_course():
    phases = []
    for path in sorted((ROOT / "content").glob("[0-9]*.md")):
        phase, item, section, part = None, None, None, ""
        for line in path.read_text(encoding="utf-8").splitlines():
            if line.startswith("@@ "):
                kind, *args = [p.strip() for p in line[3:].split("|")]
                if kind == "phase":
                    phase = {"id": args[0], "title": args[1], "lang": args[2], "items": [], "intro": ""}
                    item, section = phase, "intro"
                elif kind == "part":
                    part = args[0]
                elif kind == "lesson":
                    item = {"kind": kind, "part": part, "id": args[0], "title": args[1], "minutes": int(args[2]),
                            "lang": args[3] if len(args) > 3 else phase["lang"], "body": ""}
                    phase["items"].append(item)
                    section = "body"
                else:
                    section = kind
                    item[section] = ""
                continue
            item[section] += line + "\n"
        for it in phase["items"]:
            if "quiz" in it:
                it["quiz"] = parse_quiz(it["quiz"])
        phases.append(phase)
    lessons = {i["id"]: i for p in phases for i in p["items"]}
    for path in sorted((ROOT / "content").glob("study-*.md")):
        for args, text in parse_blocks(path):
            lessons[args[1]]["study"] = parse_study(text)
    # A project goes right after its lesson. Reversed, so that projects after the same lesson keep their order.
    for path in sorted((ROOT / "content" / "projects").glob("*.md"), reverse=True):
        project = load_project(path)
        items = next(p for p in phases if p["id"] == project["stage"])["items"]
        items.insert([i["id"] for i in items].index(project["after"]) + 1, project)
    playlists = [dict(zip(("title", "from", "id", "count", "fit"), args[1:]), text=text.strip())
                 for args, text in parse_blocks(ROOT / "content" / "playlists.md")]
    return {"phases": phases, "playlists": playlists, "resources": (ROOT / "content" / "resources.md").read_text(encoding="utf-8")}


def find_item(course, item_id):
    return next((i for p in course["phases"] for i in p["items"] if i["id"] == item_id), None)

# ---------- running code ----------

PY_CHECK = r'''
import json, sys, types
def _emit(label, ok, detail=""):
    print("\n" + MARK + json.dumps({"label": label, "ok": ok, "detail": detail}), flush=True)
def check(label, fn, want=True):
    try:
        got = fn()
    except Exception as e:
        return _emit(label, False, f"raised {type(e).__name__}: {e}")
    _emit(label, got == want, "" if got == want else f"expected {want!r}, got {got!r}")
def raises(label, fn, kind):
    try:
        got = fn()
    except kind:
        return _emit(label, True)
    except Exception as e:
        return _emit(label, False, f"expected {kind.__name__}, got {type(e).__name__}: {e}")
    _emit(label, False, f"expected {kind.__name__}, but it returned {got!r}")
_m = types.ModuleType("lesson"); sys.modules["lesson"] = _m
exec(compile(open("main.py", encoding="utf-8").read(), "main.py", "exec"), _m.__dict__)
_t = dict(_m.__dict__, check=check, raises=raises)
exec(compile(open("tests.py", encoding="utf-8").read(), "tests.py", "exec"), _t)
'''

GO_CHECK = r'''package main
import ("encoding/json"; "fmt"; "reflect"; "testing")
func expect(t *testing.T, label string, got, want any) {
	t.Helper()
	ok := reflect.DeepEqual(got, want)
	detail := ""
	if !ok { detail = fmt.Sprintf("expected %#v, got %#v", want, got); t.Fail() }
	b, _ := json.Marshal(map[string]any{"label": label, "ok": ok, "detail": detail})
	fmt.Printf("\n%s%s\n", MARK, b)
}
'''


def execute(cmd, cwd, limit):
    """Run cmd; return (output, exit code, note). Kills the whole process group on timeout."""
    try:
        proc = subprocess.Popen(cmd, cwd=cwd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                                stderr=subprocess.STDOUT, start_new_session=True)
    except FileNotFoundError:
        return f"'{cmd[0]}' is not installed or not on your PATH.", 127, ""
    note = []

    def kill(why):
        note.append(why)
        try:
            os.killpg(proc.pid, signal.SIGKILL)
        except ProcessLookupError:
            pass

    timer = threading.Timer(limit, kill, [f"Stopped after {limit} seconds. Is there a loop that never ends?"])
    timer.start()
    data = b""
    try:
        while chunk := proc.stdout.read1(8192):
            data += chunk
            if len(data) > MAX_OUTPUT:
                kill("Stopped: too much output.")
                break
        code = proc.wait()
    finally:
        timer.cancel()
        proc.stdout.close()
    return data[:MAX_OUTPUT].decode("utf-8", "replace"), code, note[0] if note else ""


def run_code(lang, code, tests=None):
    with tempfile.TemporaryDirectory(prefix="learn-") as tmp:
        d = Path(tmp)
        if lang == "go":
            (d / "go.mod").write_text("module lesson\n\ngo 1.22\n")
            (d / "main.go").write_text(code, encoding="utf-8")
            if tests:
                (d / "main_test.go").write_text(tests, encoding="utf-8")
                (d / "expect_test.go").write_text(GO_CHECK.replace("MARK", json.dumps(MARK).replace("\\u001e", "\\x1e")))
                cmd = ["go", "test", "-v", "-count=1", "-vet=off", "-timeout=10s", "."]
            else:
                cmd = ["go", "run", "."]
            limit = 90
        else:
            (d / "main.py").write_text(code, encoding="utf-8")
            cmd, limit = [sys.executable, "-u", "main.py"], 10
            if tests:
                (d / "tests.py").write_text(tests, encoding="utf-8")
                (d / "harness.py").write_text(f"MARK = {MARK!r}\n" + PY_CHECK)
                cmd[-1] = "harness.py"
        out, exit_code, note = execute(cmd, d, limit)
        out = out.replace(str(d) + "/", "")
    checks, text = [], []
    for line in out.split("\n"):
        if tests and line.startswith(MARK):
            checks.append(json.loads(line[len(MARK):]))
        elif not (tests and lang == "go" and re.match(r"\s*(=== |--- |PASS$|FAIL|ok\s)", line)):
            text.append(line)
    result = {"output": "\n".join(text).strip("\n"), "exit": exit_code, "note": note}
    if tests:
        result["checks"] = checks
        result["passed"] = bool(checks) and all(c["ok"] for c in checks) and exit_code == 0
    return result

# ---------- progress ----------

def read_state():
    try:
        state = json.loads(STATE.read_text(encoding="utf-8"))
    except FileNotFoundError:
        state = {}
    except ValueError:
        STATE.replace(STATE.with_suffix(".damaged.json"))  # keep it, never overwrite it silently
        state = {}
    return {b: state.get(b, {}) for b in BUCKETS}


def write_state(bucket, key, value):
    with LOCK:
        state = read_state()
        if value is None:
            state[bucket].pop(key, None)
        else:
            state[bucket][key] = value
        STATE.parent.mkdir(exist_ok=True)
        tmp = STATE.with_suffix(".tmp")
        tmp.write_text(json.dumps(state, indent=1, ensure_ascii=False), encoding="utf-8")
        tmp.replace(STATE)

# ---------- web ----------

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def send(self, status, body, ctype="application/json"):
        data = body if isinstance(body, bytes) else json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", ctype + "; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        self.wfile.write(data)

    def allowed(self, api):
        port = self.server.server_address[1]
        if self.headers.get("Host") not in (f"localhost:{port}", f"127.0.0.1:{port}"):
            return False
        return not api or secrets.compare_digest(self.headers.get("X-Token", ""), TOKEN)

    def do_GET(self):
        path = self.path.split("?")[0]
        if not self.allowed(path.startswith("/api/")):
            return self.send(403, {"error": "forbidden"})
        if path == "/api/course":
            with LOCK:
                state = read_state()
            return self.send(200, {"course": load_course(), "state": state})
        name = "index.html" if path == "/" else path[1:]
        if name not in ("index.html", "figures.js", "core.js", "app.js", "style.css"):
            return self.send(404, {"error": "not found"})
        data = (ROOT / "web" / name).read_bytes()
        if name == "index.html":
            data = data.replace(b"__TOKEN__", TOKEN.encode())
        self.send(200, data, TYPES[Path(name).suffix])

    def do_POST(self):
        if not self.allowed(True):
            return self.send(403, {"error": "forbidden"})
        try:
            size = int(self.headers.get("Content-Length", 0))
            if size > 1_000_000:
                return self.send(413, {"error": "too large"})
            req = json.loads(self.rfile.read(size))
            if self.path == "/api/run":
                tests = None
                if req.get("check"):
                    item = find_item(load_course(), req["check"])
                    if not item or "tests" not in item:
                        return self.send(404, {"error": "no exercise there"})
                    tests, req["lang"] = item["tests"], item["lang"]
                return self.send(200, run_code(req["lang"], req["code"], tests))
            if self.path == "/api/state":
                if req["bucket"] not in BUCKETS:
                    raise ValueError("unknown bucket")
                write_state(req["bucket"], str(req["key"]), req["value"])
                return self.send(200, {"ok": True})
        except (KeyError, ValueError, TypeError, AttributeError) as e:
            return self.send(400, {"error": f"bad request: {e}"})
        self.send(404, {"error": "not found"})


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Local learning platform")
    ap.add_argument("--port", type=int, default=8420)
    ap.add_argument("--data", type=Path, default=STATE.parent, help="folder for progress.json")
    args = ap.parse_args()
    port, STATE = args.port, args.data / "progress.json"
    load_course()  # fail early if a course file is broken
    try:
        server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    except OSError as e:
        sys.exit(f"Could not use port {port} ({e.strerror}). Try: python3 server.py --port {port + 1}")
    print(f"Learning platform: http://localhost:{port}   (Ctrl+C stops it)", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped. Your progress is saved.")

"use strict";
// Runs Python inside the visitor's browser, away from the page. online.js starts it, and stops it when code runs too long.
const BASE = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/", MAX_OUTPUT = 100000;
const SETUP = `
import asyncio, linecache, os, shutil, sys, tempfile, time, traceback, types

class _Waiter:                                  # there is no network to watch, so waiting is just sleeping
    def select(self, timeout):
        if timeout is None: raise RuntimeError("deadlock: every task is waiting and nothing can wake one up")
        if timeout > 0: time.sleep(timeout)
        return []

class _Loop(asyncio.BaseEventLoop):             # asyncio.run that really waits, in every browser
    def __init__(self):
        super().__init__(); self._selector = _Waiter()
    def _process_events(self, events): pass
    def _write_to_self(self): pass

def _run(main, *, debug=None, loop_factory=None):
    outer = asyncio._get_running_loop()
    asyncio._set_running_loop(None)
    try:
        with asyncio.Runner(debug=debug, loop_factory=loop_factory or _Loop) as runner:
            return runner.run(main)
    finally:
        asyncio._set_running_loop(outer)
asyncio.run = _run

import hashlib, hmac
def _pbkdf2(name, password, salt, rounds, dklen=None):   # the browser's Python comes without this function
    inner = hmac.new(password, None, name); size = inner.digest_size; out = b""
    for block in range(1, -(-(dklen or size) // size) + 1):
        h = inner.copy(); h.update(salt + block.to_bytes(4, "big")); u = h.digest(); total = int.from_bytes(u, "big")
        for _ in range(rounds - 1):
            h = inner.copy(); h.update(u); u = h.digest(); total ^= int.from_bytes(u, "big")
        out += total.to_bytes(size, "big")
    return out[:dklen or size]
if not hasattr(hashlib, "pbkdf2_hmac"): hashlib.pbkdf2_hmac = _pbkdf2

def _execute(files, start):
    """Run one program in its own folder and namespace, like a fresh 'python3 main.py'. Returns the exit code."""
    folder = tempfile.mkdtemp(); os.chdir(folder)
    for name, text in files.items():
        with open(name, "w", encoding="utf-8") as f: f.write(text)
    linecache.clearcache()
    old, module = sys.modules["__main__"], types.ModuleType("__main__")
    sys.modules["__main__"] = module
    try:
        exec(compile(files[start], start, "exec"), module.__dict__)
        return 0
    except SystemExit as e:
        if e.code is None or isinstance(e.code, int): return e.code or 0
        print(e.code, file=sys.stderr); return 1
    except BaseException as e:
        e.__traceback__ = e.__traceback__.tb_next    # leave this function out of what the learner sees
        traceback.print_exc(); return 1
    finally:
        sys.stdout.flush(); sys.stderr.flush()
        sys.modules["__main__"] = old; sys.modules.pop("lesson", None)
        os.chdir("/"); shutil.rmtree(folder, ignore_errors=True)
`;
let size = 0;
const ready = (async () => {
  const { loadPyodide } = await import(BASE + "pyodide.mjs");
  const py = await loadPyodide({ indexURL: BASE });
  const decoder = {};
  const out = name => { decoder[name] = new TextDecoder(); return { write(bytes) {
    if (size <= MAX_OUTPUT) { size += bytes.length; postMessage({ out: decoder[name].decode(bytes, { stream: true }), full: size > MAX_OUTPUT }); }
    return bytes.length;
  } }; };
  py.setStdout(out("out")); py.setStderr(out("err")); py.setStdin({ stdin: () => null });
  py.runPython(SETUP);
  return py;
})();
ready.then(() => postMessage({ ready: true }), e => postMessage({ failed: String(e.message || e) }));
onmessage = async ({ data: { files, start } }) => {
  const py = await ready;
  try {
    await py.loadPackagesFromImports(Object.values(files).join("\n"), { messageCallback() {}, errorCallback() {} });
  } catch { /* not valid Python yet: running it shows the error */ }
  size = 0;
  postMessage({ started: true });
  const input = py.toPy(files), execute = py.globals.get("_execute");
  try { postMessage({ exit: execute(input, start) }); }
  catch (e) { postMessage({ out: String(e.message || e), exit: 1 }); }
  finally { input.destroy(); execute.destroy(); }
};

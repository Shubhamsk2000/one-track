#!/usr/bin/env python3
"""Builds the online version into dist/: plain files, no server.

Python runs in the visitor's browser (web/online.js, web/pyworker.js) and progress is saved there.
server.py is never deployed: it runs any code it is sent, which is only safe on your own computer.
"""
import json, shutil
import server

DIST = server.ROOT / "dist"
shutil.rmtree(DIST, ignore_errors=True)
DIST.mkdir()
for name in ("figures.js", "core.js", "app.js", "style.css", "online.js", "pyworker.js"):
    shutil.copy(server.ROOT / "web" / name, DIST)
page = (server.ROOT / "web" / "index.html").read_text(encoding="utf-8")
for old, new in (('content="__TOKEN__"', 'content=""'),
                 ('<script src="core.js">', '<script src="online.js"></script><script src="core.js">'),
                 ("Is the server still running?", "Your browser may be blocking storage, or it is full.")):
    assert page.count(old) == 1, f"web/index.html changed, not found once: {old}"
    page = page.replace(old, new)
(DIST / "index.html").write_text(page, encoding="utf-8")
harness = f"MARK = {server.MARK!r}\n{server.PY_CHECK}"  # the same checks as the local version
(DIST / "course.json").write_text(json.dumps({"course": server.load_course(), "harness": harness, "mark": server.MARK},
                                             ensure_ascii=False), encoding="utf-8")
print("Built", DIST, *sorted(p.name for p in DIST.iterdir()))

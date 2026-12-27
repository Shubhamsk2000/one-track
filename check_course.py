#!/usr/bin/env python3
"""Checks the course itself: every solution must pass its tests, every starter must not.

Usage: python3 check_course.py [stage ...]   for example: python3 check_course.py go ai
"""
import sys
from concurrent.futures import ThreadPoolExecutor
import server

course = server.load_course()
items = [i for p in course["phases"] for i in p["items"]]
bad = []
ids = [i["id"] for i in items]
if len(ids) != len(set(ids)):
    bad.append("duplicate ids")
for i in items:
    if i["kind"] == "lesson":
        for part in ("exercise", "starter", "tests", "solution", "hint", "quiz"):
            if not i.get(part):
                bad.append(f"{i['id']}: no {part}")
        for q in i.get("quiz", []):
            if sum(o["ok"] for o in q["options"]) != 1 or not q["why"]:
                bad.append(f"{i['id']}: quiz needs one right answer and a reason: {q['q']}")

        study = i.get("study")
        if not study or not (study["goals"] and study["sources"] and study["deep"].strip()):
            bad.append(f"{i['id']}: study guide missing or incomplete")
        for s in (study or {}).get("sources", []):
            if len(s) != 5 or not s["url"].startswith("https://"):
                bad.append(f"{i['id']}: source needs kind, from, part, url and why: {s}")
        for q in (study or {}).get("questions", []):
            if not q["a"]:
                bad.append(f"{i['id']}: no answer for: {q['q']}")
    else:
        for part in ("summary", "stack", "skills", "body", "milestones", "stretch", "judge", "resume", "linkedin", "reddit"):
            if not i.get(part):
                bad.append(f"{i['id']}: no {part}")
        for m in i["milestones"]:
            if not m["tasks"] or not m["done"]:
                bad.append(f"{i['id']}: milestone needs tasks and 'Done when': {m['title']}")
        if i["tier"] not in ("mini", "milestone") or not i["reddit"].startswith("r/"):
            bad.append(f"{i['id']}: wrong tier, or the Reddit draft doesn't start with a community")

def snippets(i):
    out, cur, lang = [], None, None
    for line in i["body"].splitlines():
        if cur is None and line.startswith("```") and line.endswith(" run"):
            cur, lang = [], line[3:].split()[0]
        elif cur is not None and line == "```":
            out.append((lang, "\n".join(cur) + "\n")); cur = None
        elif cur is not None:
            cur.append(line)
    return out

only = set(sys.argv[1:])
jobs = []
for i in [i for p in course["phases"] if not only or p["id"] in only for i in p["items"]]:
    if i.get("tests"):
        jobs += [(i["id"], "solution", i["lang"], i["solution"], i["tests"]), (i["id"], "starter", i["lang"], i["starter"], i["tests"])]
    jobs += [(i["id"], f"example {n+1}", l, c, None) for n, (l, c) in enumerate(snippets(i))]

def go(job):
    name, kind, lang, code, tests = job
    return job, server.run_code(lang, code, tests)

with ThreadPoolExecutor(4) as ex:
    for (name, kind, *_), r in ex.map(go, jobs):
        if kind == "solution" and not r["passed"] or kind == "starter" and r["passed"] or kind.startswith("example") and r["exit"]:
            bad.append(f"{name} {kind}: {str(r)[-600:]}")
        if kind == "starter" and not r["checks"]:
            bad.append(f"{name} starter does not reach the checks: {r['output'][-400:]}")
print(f"{len(jobs)} programs run, {len(bad)} problems")
print("\n".join(bad))
sys.exit(bool(bad))

"use strict";
// Takes the place of server.py in the online version (see build.py). Same answers, but everything stays in this browser.
const online = (() => {
  const KEY = "one-track-progress", LIMIT = 10;
  const BUCKETS = ["done", "drafts", "notes", "cards", "settings", "days", "steps", "quiz", "ship"];
  const isObject = v => v !== null && typeof v === "object" && !Array.isArray(v);
  let info, worker, starting;

  function read() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; }
    catch { try { localStorage.setItem(KEY + "-damaged", localStorage.getItem(KEY)); } catch { /* storage is blocked: start empty */ } }
    return Object.fromEntries(BUCKETS.map(b => [b, isObject(saved[b]) ? saved[b] : {}]));
  }
  function write({ bucket, key, value }) {       // read first, so two open tabs don't undo each other's work
    const all = read();
    if (value === null) delete all[bucket][key]; else all[bucket][key] = value;
    localStorage.setItem(KEY, JSON.stringify(all));
  }

  // ---------- Python ----------
  function boot() {
    worker = new Worker("pyworker.js", { type: "module" });
    starting = new Promise((ok, no) => {
      const w = worker, fail = m => { if (worker === w) { w.terminate(); worker = null; } no(new Error(m)); };
      w.onmessage = ({ data }) => { if (data.ready) ok(); if (data.failed) fail("Python could not be downloaded. Check your connection and try again."); };
      w.onerror = () => fail("Python could not start in this browser.");
    });
    starting.catch(() => {});
  }
  async function execute(files, start, tell) {
    if (!worker) boot();
    tell("Getting Python ready. The first time takes a moment…");
    await starting;
    tell("Running…");
    return new Promise(done => {
      const w = worker; let text = "", timer;
      const end = (exit, note = "") => { clearTimeout(timer); w.onmessage = w.onerror = null; done({ text, exit, note }); };
      const stop = note => { w.terminate(); boot(); end(-9, note); };
      w.onmessage = ({ data }) => {
        if (data.started) timer = setTimeout(stop, LIMIT * 1000, `Stopped after ${LIMIT} seconds. Is there a loop that never ends?`);
        if (data.out) text += data.out;
        if (data.full) stop("Stopped: too much output.");
        else if ("exit" in data) end(data.exit);
      };
      w.onerror = () => stop("Python stopped unexpectedly. Try again.");
      w.postMessage({ files, start });
    });
  }
  let turn = Promise.resolve();                  // one program at a time
  function run({ lang, code, check }, tell = () => {}) {
    const mine = turn.then(async () => {
      if (lang !== "python") throw new Error("Go runs only in the version on your own computer.");
      const files = { "main.py": code };
      if (check) { files["tests.py"] = info.course.phases.flatMap(p => p.items).find(i => i.id === check).tests; files["harness.py"] = info.harness; }
      const r = await execute(files, check ? "harness.py" : "main.py", tell), checks = [], lines = [];
      for (const l of r.text.split("\n")) if (check && l.startsWith(info.mark)) { try { checks.push(JSON.parse(l.slice(info.mark.length))); } catch { /* cut off when it was stopped */ } } else lines.push(l);
      const result = { output: lines.join("\n").replace(/^\n+|\n+$/g, ""), exit: r.exit, note: r.note };
      return check ? { ...result, checks, passed: checks.length > 0 && checks.every(c => c.ok) && r.exit === 0 } : result;
    });
    turn = mine.catch(() => {});
    return mine;
  }

  return {
    run,
    async load() {
      const r = await fetch("course.json");
      if (!r.ok) throw new Error(r.status);
      info = await r.json();
      return { course: info.course, state: read() };
    },
    async save(change) { write(change); },
    exportText: () => JSON.stringify(read(), null, 1),
    importText(text) {                           // the same format as data/progress.json
      const data = JSON.parse(text);
      if (!isObject(data) || !BUCKETS.some(b => isObject(data[b]))) throw new Error("not a progress file");
      const all = read();
      for (const b of BUCKETS) if (isObject(data[b])) Object.assign(all[b], data[b]);
      localStorage.setItem(KEY, JSON.stringify(all));
      return read();
    },
  };
})();

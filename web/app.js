"use strict";
// The pages. Each one fills <main>. Shared parts are in core.js.

// ---------- progress ----------
const isDone = i => !!state.done[i.id];
const isProject = i => i.kind === "project";
const stageOf = it => course.phases.find(p => p.items.includes(it));
const time = m => m >= 120 ? Math.round(m / 60) + " h" : m + " min";
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const tasks = p => p.milestones.flatMap(m => m.tasks);
const checked = p => tasks(p).filter((_, i) => state.steps[p.id + ":" + i]).length;
const status = i => isDone(i) ? "done" : (isProject(i) ? checked(i) : state.quiz[i.id] || state.drafts[i.id]) ? "part" : "";
const statusWord = { done: "done", part: "in progress", "": "not started" };
function finish(it, done) {
  save("done", it.id, done ? today() : null);
  if (done) save("days", today(), (state.days[today()] || 0) + 1);
}

// Which projects belong to which path. "all" has no list: it includes everything.
const PATHS = {
  short: { name: "Essentials", text: "Every lesson, and one project for each stage.", ids: ["py-project", "go-project", "sd-project", "ai-docs-project"] },
  portfolio: { name: "Portfolio", text: "Every lesson, the projects that build on each other, and Scribe as the main piece for your resume.", ids: ["py-project", "pulse", "go-project", "miniredis", "jobqueue", "sd-project", "whisper-local", "whisper-api", "semsearch", "ai-docs-project", "mcp", "scribe"] },
  all: { name: "Everything", text: "Every lesson and all projects, up to the final one." },
};
const path = () => PATHS[state.settings.path] || PATHS.portfolio;
const onPath = i => !isProject(i) || !path().ids || path().ids.includes(i.id);
const nextLesson = () => items.find(i => !isProject(i) && !isDone(i));
function nextProject() {
  const open = items.filter(i => isProject(i) && !isDone(i));
  return open.find(i => status(i) === "part") || open.find(onPath) || open[0];
}
const ready = p => items.slice(0, items.indexOf(p)).every(i => isProject(i) || isDone(i));

// ---------- small pieces ----------
const meter = (n, of) => `<div class="bar-p" role="img" aria-label="${n} of ${of} done"><i style="width:${of ? n / of * 100 : 0}%"></i></div>`;
const tag = i => isProject(i) ? `<span class="tag ${i.tier === "milestone" ? "big" : ""}">${i.tier === "milestone" ? "Milestone project" : "Mini project"}</span>` : "<span></span>";
const line = (i, note) => `<li><a href="#${i.id}"><span class="dot ${status(i)}" role="img" aria-label="${statusWord[status(i)]}"></span><span>${esc(i.title)}</span>${tag(i)}<small>${note || time(i.minutes)}</small></a></li>`;
const seg = (name, options, now) => `<div class="seg" role="group" aria-label="${name}">${Object.entries(options).map(([k, v]) => `<button data-${name}="${k}" aria-pressed="${k === now}">${v}</button>`).join("")}</div>`;
const lessonsOf = p => p.items.filter(i => !isProject(i));

// ---------- overview ----------
function home() {
  const n = nextLesson(), p = nextProject(), lessons = items.filter(i => !isProject(i)), projects = items.filter(isProject);
  const started = items.some(status);
  let week = 0; for (let i = 0; i < 7; i++) week += state.days[today(-i)] || 0;
  main.innerHTML = `<h1>${n ? (started ? "Continue learning" : "Learn to build AI applications") : "All lessons done"}</h1>
    <p class="lead">${n ? (started ? "Pick up where you stopped, or go back to your project." : "Python, Go, system design and AI, in one order. Read a lesson, solve its exercise here, then build something real with it.") : "What's left is building. Keep the reviews going, so that it stays."}</p>
    ${n ? `<section class="next"><div><span class="dim small">${started ? "Next lesson" : "First lesson"} · ${esc(stageOf(n).title)} · ${time(n.minutes)}</span><h2>${esc(n.title)}</h2>
      <ul>${n.study.goals.map(g => `<li>${inline(g)}</li>`).join("")}</ul><a class="btn go" href="#${n.id}">${status(n) ? "Continue lesson" : "Start lesson"}</a></div>
      <div><dl class="stat"><div><dt>Lessons</dt><dd>${lessons.filter(isDone).length} <small>of ${lessons.length}</small></dd></div><div><dt>Projects shipped</dt><dd>${projects.filter(isDone).length} <small>of ${projects.length}</small></dd></div>
      <div><dt>Finished this week</dt><dd>${week}</dd></div><div><dt>To review today</dt><dd>${dueCards().length ? `<a href="#review">${dueCards().length}</a>` : 0}</dd></div></dl></div></section>` : ""}
    ${p ? `<div class="headrow"><h2>${status(p) ? "Your current project" : "Next project"}</h2><a href="#projects">All projects</a></div>${projectCard(p)}
      ${ready(p) || status(p) ? "" : `<p class="dim small" style="margin-top:10px">It uses what you learn up to “${esc(items.find(i => i.id === p.after).title)}”.</p>`}` : ""}
    <div class="headrow"><h2>Stages</h2><a href="#plan">Study plan</a></div>
    <div class="stages">${course.phases.map(s => { const l = lessonsOf(s), d = l.filter(isDone).length; return `<a href="#curriculum/${s.id}"><strong>${esc(s.title)}</strong>${meter(d, l.length)}<small>${d} of ${l.length} lessons, ${plural(s.items.length - l.length, "project")}</small></a>`; }).join("")}</div>`;
}

// ---------- curriculum ----------
function curriculum(stage) {
  const n = nextLesson(), open = stage || (n ? stageOf(n).id : "");
  main.innerHTML = `<h1>Curriculum</h1><p class="lead">Four stages that build on each other. Projects stand where you have learned enough to build them.</p>
    ${course.phases.map(s => { const l = lessonsOf(s), d = l.filter(isDone).length; return `<details class="stage" id="s-${s.id}" ${s.id === open ? "open" : ""}><summary><h2>${esc(s.title)}</h2>${meter(d, l.length)}<span class="dim small">${d} of ${l.length} lessons</span></summary>
      <div><div class="md">${md(s.intro)}</div><ul class="list">${s.items.map(i => line(i)).join("")}</ul></div></details>`; }).join("")}`;
  if (stage) $("#s-" + stage)?.scrollIntoView();
}

// ---------- projects ----------
function projectCard(p) {
  const all = tasks(p).length, d = checked(p);
  return `<a class="card" href="#${p.id}"><div class="row">${tag(p)}${isDone(p) ? '<span class="tag big">Shipped</span>' : ""}</div><h3>${esc(p.title)}</h3><p>${inline(p.summary)}</p>
    ${d && !isDone(p) ? meter(d, all) : ""}<div class="meta"><span>${time(p.minutes)}</span><span>${plural(p.milestones.length, "milestone")}</span><span>${esc(p.stack.slice(0, 3).join(", "))}</span></div></a>`;
}
let filter = "every";
function projects() {
  const all = items.filter(isProject), names = { every: "All", ...Object.fromEntries(course.phases.map(p => [p.id, p.title.replace("Building AI applications", "AI")])) };
  const shown = all.filter(p => filter === "every" || p.stage === filter), done = shown.filter(isDone);
  const group = (title, text, list) => list.length ? `<h2>${title}</h2><p class="dim">${text}</p><div class="cards">${list.map(projectCard).join("")}</div>` : "";
  main.innerHTML = `<h1>Projects</h1><p class="lead">Mini projects take an evening or a weekend and practise one idea. Milestone projects are complete products for your resume. Each comes with steps, tests of your own work, and drafts for your resume, LinkedIn and Reddit.</p>
    <div style="margin-top:20px">${seg("filter", names, filter)}</div>
    ${group("Shipped", "Finished, with a write-up you can share.", done)}
    ${group("Milestone projects", "One of these, done well, says more than ten small ones.", shown.filter(p => p.tier === "milestone" && !isDone(p)))}
    ${group("Mini projects", "Several of them become parts of a milestone project later.", shown.filter(p => p.tier === "mini" && !isDone(p)))}`;
  main.querySelectorAll("[data-filter]").forEach(b => b.onclick = () => { filter = b.dataset.filter; projects(); $(`[data-filter=${filter}]`).focus(); });
}
const README = p => `# ${p.title}

${p.summary}

[screenshot or short recording]

Demo: {demo}

## Why I built it

[two sentences: the problem, and who has it]

## How it works

[diagram, and one paragraph on the path of a request or a file]

Built with ${p.stack.join(", ")}.

## Run it

[the exact commands, tested in an empty folder]

## Results

{result}

How I measured it: [data, hardware, command]

## Decisions

- I chose [A] over [B] because [reason]. The cost: [what you gave up]

## Limits, and what's next

- [what it doesn't do yet]
`;
const BLANKS = { repo: "[link to your repository]", demo: "[link to a demo]", result: "[one sentence with a number you measured]" };
function publish(p) {
  let kind = "resume";
  const box = $("#ship"), info = () => state.ship[p.id] || {};
  box.innerHTML = `<div class="grid"><label class="field">Repository<input id="f-repo" type="url" placeholder="https://github.com/you/${esc(p.id)}"></label><label class="field">Demo or video<input id="f-demo" type="url" placeholder="https://"></label>
    <label class="field wide">Your most important result<input id="f-result" placeholder="A sentence with a number that you measured"></label></div>
    ${seg("kind", { resume: "Resume", readme: "README", linkedin: "LinkedIn", reddit: "Reddit" }, kind)}<div id="draft"></div>`;
  const show = () => {
    const i = info(); let text = kind === "readme" ? README(p) : p[kind], note;
    const fill = t => t.replace(/\{(repo|demo|result)\}/g, (_, k) => i[k] || BLANKS[k]);
    let where = "", title = "";
    if (kind === "reddit") { const l = text.split("\n"); where = l[0]; title = l[1]; text = l.slice(2).join("\n").trim(); }
    if (kind === "resume") text = text.split("\n").map(l => "• " + l).join("\n");
    text = fill(text);
    const left = (text + title).match(/\[[^\]]+\]/g)?.length || 0;
    note = { resume: "Start with what you built and end with a number. Be ready to explain every word in an interview.", readme: "Most visitors read only the first screen: what it is, a picture, and how to run it.",
      linkedin: "Attach a picture or a short recording. Write it in your own voice, and answer every comment.", reddit: `Suggested community: ${where}. Read its rules first: some allow projects only on certain days or in one thread. Take part before you post, say that it's yours, and stay to answer.` }[kind];
    const mark = t => esc(t).replace(/\[[^\]]+\]/g, m => `<mark>${m}</mark>`);
    $("#draft").innerHTML = `<p class="dim small" style="margin:14px 0 0">${esc(note)}</p>${title ? `<div class="draft"><strong>${mark(title)}</strong></div>` : ""}<div class="draft" tabindex="0">${mark(text)}</div>
      <div class="row"><button data-copy="${esc(text)}">Copy text</button>${title ? `<button data-copy="${esc(title)}">Copy title</button>` : ""}<span class="dim small">${left ? `${plural(left, "blank")} to fill in. Use only numbers you measured.` : "Nothing left to fill in."}</span></div>`;
  };
  for (const k of ["repo", "demo", "result"]) {
    const el = $("#f-" + k), put = debounce(() => save("ship", p.id, { ...info() }));
    el.value = info()[k] || "";
    el.oninput = () => { state.ship[p.id] = { ...info(), [k]: el.value.trim() }; put(); show(); };
  }
  box.querySelectorAll("[data-kind]").forEach(b => b.onclick = () => { kind = b.dataset.kind; box.querySelectorAll("[data-kind]").forEach(x => x.setAttribute("aria-pressed", x === b)); show(); });
  show();
}
function project(p) {
  const stage = stageOf(p), after = items.find(i => i.id === p.after); let at = 0;
  const steps = p.milestones.map((m, n) => {
    const from = at; at += m.tasks.length;
    return `<section class="ms" id="m${n}" data-from="${from}" data-n="${m.tasks.length}"><header><h3>${inline(m.title)}</h3><span class="dim small nums count"></span></header>${m.intro.trim() ? `<div class="md in">${md(m.intro)}</div>` : ""}
      <ul class="steps">${m.tasks.map((t, i) => `<li><label><input type="checkbox" id="t${from + i}" ${state.steps[p.id + ":" + (from + i)] ? "checked" : ""}><span>${inline(t)}</span></label></li>`).join("")}</ul><p class="donewhen"><strong>Done when</strong> ${inline(m.done)}</p></section>`;
  }).join("");
  main.innerHTML = `<div class="page"><article><p class="crumb"><a href="#projects">Projects</a> / ${esc(stage.title)}</p><h1>${esc(p.title)}</h1><p class="lead">${inline(p.summary)}</p>
    <div class="tags">${tag(p)}${p.stack.map(s => `<span class="tag">${esc(s)}</span>`).join("")}</div>
    <ul class="goals"><li><strong>Time</strong> about ${time(p.minutes)}</li><li><strong>You practise</strong> ${esc(p.skills)}</li><li><strong>Best after</strong> <a href="#${after.id}">${esc(after.title)}</a></li></ul>
    <h2 id="brief">The brief</h2><div class="md">${md(p.body)}</div>
    <h2 id="build">Build it</h2>${steps}
    <h2 id="judge">Judge your work</h2><div class="md">${md(p.judge)}</div>
    <h2 id="more">Go further</h2><div class="md">${md(p.stretch)}</div>
    <h2 id="publish">Publish it</h2><p class="dim">Fill in the fields once, and all four drafts use them.</p><div class="ship" id="ship"></div>
    ${notes()}<div class="finish row"><button id="done"></button><a class="btn" href="#projects">All projects</a></div></article>
    <aside class="toc"><b>On this page</b><a data-to="brief" href="#${p.id}">The brief</a>${p.milestones.map((m, n) => `<a data-to="m${n}" href="#${p.id}">${inline(m.title)}</a>`).join("")}<a data-to="judge" href="#${p.id}">Judge your work</a><a data-to="more" href="#${p.id}">Go further</a><a data-to="publish" href="#${p.id}">Publish it</a></aside></div>`;
  const count = () => main.querySelectorAll(".ms").forEach(m => { m.querySelector(".count").textContent = `${m.querySelectorAll("input:checked").length} of ${m.dataset.n}`; });
  main.querySelectorAll(".steps input").forEach((b, i) => b.onchange = () => { save("steps", p.id + ":" + i, b.checked || null); count(); });
  const done = () => { $("#done").textContent = isDone(p) ? "Shipped. Undo" : "Mark as shipped"; $("#done").className = isDone(p) ? "" : "go"; };
  $("#done").onclick = () => { finish(p, !isDone(p)); done(); };
  count(); done(); toc(); noteBox(p); publish(p);
}

// ---------- lesson ----------
const notes = () => `<h2 id="notes">My notes</h2><label for="note" class="dim">Explain the idea in your own words. If you can't, reread that part.</label><textarea id="note" class="note"></textarea>`;
function noteBox(it) { const put = debounce(v => save("notes", it.id, v || null)), n = $("#note"); n.value = state.notes[it.id] || ""; n.oninput = () => put(n.value); }
function toc() { main.querySelectorAll("[data-to]").forEach(a => a.onclick = e => { e.preventDefault(); const t = document.getElementById(a.dataset.to); t.scrollIntoView(); t.tabIndex = -1; t.focus({ preventScroll: true }); }); }
let pending = [];
const flush = () => { pending.forEach(f => f.flush?.()); };
function debounce(fn) { let t; const f = v => { clearTimeout(t); f.flush = () => { clearTimeout(t); fn(v); f.flush = null; }; t = setTimeout(() => f.flush?.(), 500); }; f.flush = null; pending.push(f); return f; }

const KIND = { book: "Book", lecture: "Lecture", video: "Video", docs: "Article", paper: "Paper" };
const sources = (list, id) => `<ul class="src">${list.map((s, i) => `<li><input type="checkbox" id="r${i}" data-read="${id}:${i}" ${state.steps[`read:${id}:${i}`] ? "checked" : ""} aria-label="I've read or watched this"><div><a href="${esc(s.url)}" target="_blank" rel="noreferrer">${esc(s.from)}</a> <span class="tag">${KIND[s.kind]}</span><p><strong>${inline(s.part)}</strong></p><p>${inline(s.why)}</p></div></li>`).join("")}</ul>`;
function bindSources() { main.querySelectorAll("[data-read]").forEach(b => b.onchange = () => save("steps", "read:" + b.dataset.read, b.checked || null)); }

function lesson(it) {
  const p = stageOf(it), at = items.indexOf(it), after = items[at + 1], st = it.study;
  main.innerHTML = `<div class="page"><article><p class="crumb"><a href="#curriculum/${p.id}">${esc(p.title)}</a> / Lesson ${lessonsOf(p).indexOf(it) + 1} of ${lessonsOf(p).length} · ${time(it.minutes)}</p><h1>${esc(it.title)}</h1>
    <ul class="goals"><li><strong>After this you can</strong></li>${st.goals.map(g => `<li>${inline(g)}</li>`).join("")}</ul>
    <div class="md" id="lesson">${md(it.body)}</div>
    <h2 id="deep">The deeper idea</h2><div class="md">${md(st.deep)}</div>
    <h2 id="ex">Your turn</h2><div class="md">${md(it.exercise)}</div><div id="edit"></div>
    <details class="fold"><summary>Give me a hint</summary><div class="md">${md(it.hint)}</div></details>
    <details class="fold"><summary>Show one solution (try for 15 minutes first)</summary><div class="md">${md("```" + it.lang + "\n" + it.solution.trim() + "\n```")}</div></details>
    <h2 id="check">Check yourself</h2><p class="dim">These questions come back in Review after 1, 3, 7, 21 and 60 days. A wrong answer starts again at 1.</p><div id="quiz">${it.quiz.map(() => "<div></div>").join("")}</div>
    <h2 id="think">Think it through</h2><p class="dim">Answer aloud before you open them. Interviewers ask questions like these.</p>${st.questions.map(q => `<details class="fold"><summary>${inline(q.q)}</summary><div class="md"><p>${inline(q.a)}</p></div></details>`).join("")}
    <h2 id="read">Read and watch</h2><p class="dim">One is enough. The lesson doesn't depend on them.</p>${sources(st.sources, it.id)}
    ${notes()}<div class="finish row"><button id="done"></button>${after ? `<a class="btn" href="#${after.id}">Next: ${esc(after.title)}</a>` : ""}<span id="need" class="dim small" role="status"></span></div></article>
    <aside class="toc"><b>On this page</b></aside></div>`;
  $("#lesson").querySelectorAll("h2").forEach((h, i) => { h.id = "h" + i; });
  $(".toc").insertAdjacentHTML("beforeend", [...main.querySelectorAll("article h2[id]")].map(h => `<a data-to="${h.id}" href="#${it.id}">${esc(h.textContent)}</a>`).join(""));
  minis(main); toc(); noteBox(it); bindSources();
  const quiz = state.quiz[it.id] || {};
  const update = () => {
    const d = isDone(it), left = [];
    if (!quiz.passed && canRun(it.lang)) left.push("the exercise");
    if (it.quiz.some((_, i) => !quiz[i])) left.push("the quiz");
    $("#done").textContent = d ? "Done. Undo" : left.length ? "Mark as done anyway" : "Mark as done"; $("#done").className = d ? "" : "go";
    $("#need").textContent = d || !left.length ? "" : `Still open: ${left.join(" and ")}.`;
    return left.length;
  };
  const progress = k => { quiz[k] = true; save("quiz", it.id, quiz); if (!update() && !isDone(it)) { finish(it, true); update(); $("#need").textContent = "Finished. Marked as done."; } };
  const start = it.starter.trimEnd(), draft = debounce(v => save("drafts", it.id, v === start ? null : v));
  const ed = editor($("#edit"), { lang: it.lang, code: state.drafts[it.id] ?? start, label: "Your solution", onInput: draft, actions: '<button class="go check">Check my code</button><button class="reset">Start over</button>' });
  $(".check").onclick = async () => { const r = await ed.run(it.id); if (r?.passed) progress("passed"); };
  const reset = $(".reset"); let armed = 0;
  reset.onclick = () => { if (Date.now() - armed < 4000) { ed.code = start; reset.textContent = "Start over"; armed = 0; } else { armed = Date.now(); reset.textContent = "Press again to erase my code"; setTimeout(() => { reset.textContent = "Start over"; }, 4000); } };
  it.quiz.forEach((q, i) => question($("#quiz").children[i], q, ok => { if (!state.cards[it.id + ":" + i] || !ok) card(it.id + ":" + i, ok); progress(i); }));
  $("#done").onclick = () => { finish(it, !isDone(it)); update(); };
  update();
}

// ---------- study plan ----------
const READING = 40;                             // minutes for one source, per lesson
function schedule(hours, reading) {
  const weeks = []; let week = [], room = hours * 60;
  const close = () => { weeks.push(week); week = []; room = hours * 60; };
  for (const i of items.filter(i => !isDone(i) && onPath(i))) {
    const total = isProject(i) ? Math.round(i.minutes * (1 - checked(i) / tasks(i).length)) : i.minutes + (reading ? READING : 0);
    if (!isProject(i) && total > room && week.length) close();  // don't cut a lesson in half, if it fits in the next week
    for (let left = total; left > 0;) {
      const part = Math.min(left, room); week.push({ i, part, whole: part === total }); left -= part; room -= part;
      if (room < 20) close();
    }
  }
  if (week.length) weeks.push(week);
  return weeks;
}
let allWeeks = false;
function plan() {
  const s = state.settings, hours = +s.hours || 7, reading = s.reading !== false, key = Object.keys(PATHS).find(k => PATHS[k] === path());
  const weeks = schedule(hours, reading), start = new Date(), show = allWeeks ? weeks : weeks.slice(0, 8);
  const day = (n, opts = { month: "short", day: "numeric" }) => { const d = new Date(start); d.setDate(d.getDate() + n); return d.toLocaleDateString(undefined, opts); };
  const total = Math.round(weeks.flat().reduce((a, b) => a + b.part, 0) / 60);
  main.innerHTML = `<h1>Study plan</h1><p class="lead">${weeks.length ? `About ${total} hours left. At ${plural(hours, "hour")} a week you finish around <strong>${day(weeks.length * 7 - 1, { month: "long", year: "numeric" })}</strong>, in ${plural(weeks.length, "week")}.` : "You've finished everything on this path."}</p>
    <div class="controls"><div class="field"><div class="small dim" style="margin-bottom:5px">Path</div>${seg("path", Object.fromEntries(Object.entries(PATHS).map(([k, v]) => [k, v.name])), key)}</div>
    <label class="field">Hours each week<input id="hours" type="number" min="1" max="60" value="${hours}"></label><label class="row" style="padding-bottom:7px"><input id="reading" type="checkbox" style="margin:0" ${reading ? "checked" : ""}>Include reading, ${READING} min for each lesson</label></div>
    <p class="dim">${path().text} The plan starts today and adapts when you finish something.</p>
    ${show.map((w, n) => { const r = reading && w.find(x => !isProject(x.i)); return `<section class="week"><div><h3>Week ${n + 1}</h3><span class="dim small">${day(n * 7)} to ${day(n * 7 + 6)}</span></div><div><ul class="list">${w.map(x => line(x.i, x.whole ? time(x.part) : `${x.part < 60 ? x.part + " min" : Math.round(x.part / 60) + " h"} of ${time(x.i.minutes)}`)).join("")}</ul>
      ${r ? `<p class="small dim" style="margin:8px">Start your reading with ${esc(r.i.study.sources[0].from)}: ${esc(r.i.study.sources[0].part)}</p>` : ""}</div></section>`; }).join("")}
    ${weeks.length > 8 ? `<button id="more">${allWeeks ? "Show the first 8 weeks" : `Show all ${weeks.length} weeks`}</button>` : ""}
    <h2>How to use an hour</h2><div class="two md"><div><h3>10 minutes: review</h3><p>Answer the questions that are due, from memory. Recalling something is what fixes it, not reading it again.</p><h3>35 minutes: one thing</h3><p>One lesson or one milestone step. Type the code, change it, and predict what happens before you press Run.</p></div>
      <div><h3>10 minutes: explain</h3><p>Write the idea into your notes, as if for a friend. Where you get stuck is what you haven't understood yet.</p><h3>5 minutes: next step</h3><p>Write down the very next thing to do. It makes starting tomorrow much easier.</p></div></div>
    ${isOnline ? `<h2>Your progress</h2><p>It is saved in this browser only. Clearing the browser's data deletes it, so download a copy now and then. You can load it on another device, or save it as <code>data/progress.json</code> in the version for your computer.</p>
    <div class="row"><button id="export">Download my progress</button><label class="btn" for="import">Load a progress file</label><input id="import" type="file" accept=".json,application/json"><span id="moved" class="dim small" role="status"></span></div><p class="dim small">Loading adds to what is here. Where both have the same lesson, the file wins.</p>` : ""}`;
  const set = (k, v) => { save("settings", k, v); plan(); };
  main.querySelectorAll("[data-path]").forEach(b => b.onclick = () => { set("path", b.dataset.path); $(`[data-path=${b.dataset.path}]`).focus(); });
  $("#hours").onchange = e => { set("hours", Math.min(60, Math.max(1, Math.round(+e.target.value) || 7))); $("#hours").focus(); };
  $("#reading").onchange = e => { set("reading", e.target.checked); $("#reading").focus(); };
  if (isOnline) {
    $("#export").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([online.exportText()], { type: "application/json" })); a.download = "progress.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    $("#import").onchange = async e => {
      let said = "Loaded.";
      try { const next = online.importText(await e.target.files[0].text()); state = next; plan(); badge(); } catch { said = "That file could not be loaded. Choose a progress.json from One Track."; e.target.value = ""; }
      $("#moved").textContent = said;
    };
  }
  if ($("#more")) $("#more").onclick = () => { allWeeks = !allWeeks; plan(); };
}

// ---------- review, playground, library ----------
function review() {
  const due = dueCards(), later = Object.values(state.cards).map(c => c.due).filter(d => d > today()).sort()[0];
  main.innerHTML = `<h1>Review</h1><p class="lead">${due.length ? `${plural(due.length, "question")} due today. Answer from memory before you look at the options.` : later ? `Nothing to do today. The next questions are due on ${esc(new Date(later + "T12:00").toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }))}.` : "Nothing here yet. When you finish a lesson's quiz, its questions come back here, just before you'd forget them."}</p>${due.length ? "" : `<a class="btn go" href="#${nextLesson()?.id || "projects"}">${nextLesson() ? "Go to the next lesson" : "Go to the projects"}</a>`}<div id="cards"></div>`;
  due.forEach(({ key, it, q }) => { const w = document.createElement("div"); w.innerHTML = `<p class="dim small" style="margin:32px 0 -14px">From <a href="#${it.id}">${esc(it.title)}</a></p><div></div>`; $("#cards").append(w); question(w.lastChild, q, ok => card(key, ok)); });
}
const BLANK = { python: 'print("Hello")', go: 'package main\n\nimport "fmt"\n\nfunc main() {\n\tfmt.Println("Hello")\n}' };
function playground() {
  let lang = state.settings.playLang === "go" ? "go" : "python";
  main.innerHTML = `<h1>Playground</h1><p class="lead">Try anything. Your code is saved separately for each language, and Ctrl+Enter runs it.</p>${seg("lang", { python: "Python", go: "Go" }, lang)}<div id="edit"></div>`;
  const get = () => state.drafts["play-" + lang] ?? BLANK[lang], put = debounce(({ l, v }) => save("drafts", "play-" + l, v));
  const ed = editor($("#edit"), { lang, code: get(), label: "Playground code", onInput: v => put({ l: lang, v }) });
  main.querySelectorAll(".seg [data-lang]").forEach(b => b.onclick = () => {
    put.flush?.(); lang = b.dataset.lang; save("settings", "playLang", lang);
    main.querySelectorAll(".seg [data-lang]").forEach(x => x.setAttribute("aria-pressed", x === b));
    const code = get(); ed.setLang(lang); if (ed.code !== code) ed.code = code;
  });
}
function library() {
  main.innerHTML = `<h1>Library</h1><p class="lead">The books, lectures and papers behind this course, and where each one helps.</p><div class="md">${md(course.resources)}</div>
    <h2>Reading for each lesson</h2>${course.phases.map(p => `<details class="stage"><summary><h2>${esc(p.title)}</h2><span></span><span class="dim small">${plural(lessonsOf(p).reduce((n, i) => n + i.study.sources.length, 0), "source")}</span></summary><div>${lessonsOf(p).map(i => `<h3><a href="#${i.id}">${esc(i.title)}</a></h3>${sources(i.study.sources, i.id)}`).join("")}</div></details>`).join("")}`;
  main.querySelectorAll(".src input").forEach(b => { b.id = "r-" + b.dataset.read; }); bindSources();
}

// ---------- search ----------
const dialog = $("#search"), query = $("#query"), hits = $("#hits"); let pick = 0;
function find() {
  const words = query.value.toLowerCase().split(/\s+/).filter(Boolean);
  const text = i => `${i.title} ${isProject(i) ? i.summary + i.stack.join(" ") + i.skills : i.study.goals.join(" ") + i.body}`.toLowerCase();
  const list = items.filter(i => words.every(w => text(i).includes(w))).sort((a, b) => words.some(w => b.title.toLowerCase().includes(w)) - words.some(w => a.title.toLowerCase().includes(w))).slice(0, 12);
  pick = 0;
  hits.innerHTML = list.map((i, n) => `<a href="#${i.id}" class="${n ? "" : "on"}"><span>${esc(i.title)}</span><span class="dim small">${isProject(i) ? "Project" : esc(stageOf(i).title)}</span></a>`).join("") || "<p>Nothing found. Try one word, such as “cache”.</p>";
}
function openSearch() { if (!items || dialog.open) return; query.value = ""; find(); dialog.showModal(); }
query.oninput = find;
query.onkeydown = e => {
  const all = hits.querySelectorAll("a"); if (!all.length) return;
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); pick = (pick + (e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length; all.forEach((a, n) => a.classList.toggle("on", n === pick)); all[pick].scrollIntoView({ block: "nearest" }); }
  if (e.key === "Enter") { e.preventDefault(); all[pick].click(); }
};
dialog.onclick = e => { if (e.target === dialog || e.target.closest("a")) dialog.close(); };
$("#find").onclick = openSearch;
addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openSearch(); } });

// ---------- frame ----------
const root = document.documentElement, dark = () => root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
const themeLabel = () => { $("#theme").textContent = dark() ? "Light theme" : "Dark theme"; };
$("#theme").onclick = () => { root.dataset.theme = dark() ? "light" : "dark"; try { localStorage.theme = root.dataset.theme; } catch { /* the choice then lasts until a reload */ } themeLabel(); };
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", themeLabel);
themeLabel();
const menu = open => { $("#sidebar").classList.toggle("open", open); $("#menu").setAttribute("aria-expanded", open); };
$("#menu").onclick = () => menu(!$("#sidebar").classList.contains("open"));
$(".skip").onclick = e => { e.preventDefault(); main.focus(); };

const PAGES = { home: ["Overview", home], curriculum: ["Curriculum", curriculum], projects: ["Projects", projects], plan: ["Study plan", plan], review: ["Review", review], playground: ["Playground", playground], library: ["Library", library] };
function route() {
  flush(); pending = []; menu(false);
  const [h, arg] = decodeURIComponent(location.hash.slice(1)).split("/"), it = items.find(i => i.id === h), name = it ? (isProject(it) ? "projects" : "curriculum") : PAGES[h] ? h : "home";
  scrollTo(0, 0);
  if (it) (isProject(it) ? project : lesson)(it); else PAGES[name][1](course.phases.some(p => p.id === arg) ? arg : undefined);
  document.title = (it ? it.title : PAGES[name][0]) + " · One Track";
  document.querySelectorAll("nav a").forEach(a => a.hash === "#" + name ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  badge(); main.focus({ preventScroll: true });
}
addEventListener("pagehide", flush);
(async () => {
  try {
    ({ course, state } = await load());
    items = course.phases.flatMap(p => p.items);
    addEventListener("hashchange", route); route();
  } catch (e) { main.innerHTML = `<h1>The course did not load</h1><p>${isOnline ? "Check your connection" : "Check that the server is running"}, then reload this page.</p>`; console.error(e); }
})();

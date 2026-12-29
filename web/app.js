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

// What belongs to a path. Without "stages" it has every lesson, without "ids" every project.
const PATHS = {
  short: { name: "Essentials", text: "Every lesson, and one project for each stage.", ids: ["py-project", "go-project", "sd-project", "ai-docs-project"] },
  portfolio: { name: "Balanced", text: "Every lesson, and a mix of fun and serious projects that build on each other.", ids: ["wrapped", "py-project", "sshsnake", "go-project", "miniredis", "whiteboard", "searchengine", "sd-project", "semsearch", "gamemaster", "ai-docs-project", "scribe"] },
  systems: { name: "System design", text: "Only the system design stage, with all of its projects. You should be able to read Python.", stages: ["systems"] },
  all: { name: "Everything", text: "Every lesson and every project." },
};
const path = () => PATHS[state.settings.path] || PATHS.portfolio;
const onPath = i => { const p = path(); return (!p.stages || p.stages.includes(stageOf(i).id)) && (!isProject(i) || !p.ids || p.ids.includes(i.id)); };
const nextLesson = () => { const open = items.filter(i => !isProject(i) && !isDone(i)); return open.find(onPath) || open[0]; };
function nextProject() {
  const open = items.filter(i => isProject(i) && !isDone(i));
  return open.find(i => status(i) === "part") || open.find(onPath) || open[0];
}
const ready = p => items.slice(0, items.indexOf(p)).every(i => isProject(i) || isDone(i));

// ---------- small pieces ----------
const meter = (n, of) => `<div class="bar-p" role="img" aria-label="${n} of ${of} done"><i style="width:${of ? n / of * 100 : 0}%"></i></div>`;
const tag = i => isProject(i) ? `<span class="tag ${i.tier === "milestone" ? "big" : ""}">${i.tier === "milestone" ? "Big project" : "Mini project"}</span>` : "<span></span>";
const line = (i, note) => `<li><a href="#${i.id}"><span class="dot ${status(i)}" role="img" aria-label="${statusWord[status(i)]}"></span><span>${esc(i.title)}</span>${tag(i)}<small>${note || time(i.minutes)}</small></a></li>`;
const seg = (name, options, now) => `<div class="seg" role="group" aria-label="${name}">${Object.entries(options).map(([k, v]) => `<button data-${name}="${k}" aria-pressed="${k === now}">${v}</button>`).join("")}</div>`;
const lessonsOf = p => p.items.filter(i => !isProject(i));

const icon = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const SHORT = { python: "Python", go: "Go", systems: "System design", ai: "AI apps" };
const badgeOf = s => `<span class="line-badge" data-line="${s.id}">${SHORT[s.id] || esc(s.title)}</span>`;

// ---------- home ----------
function home() {
  const n = nextLesson(), p = nextProject(), lessons = items.filter(i => !isProject(i)), projects = items.filter(isProject), started = items.some(status);
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i - 6); return [d.toLocaleDateString(undefined, { weekday: "narrow" }), state.days[today(i - 6)] || 0]; });
  let sign = `<section class="sign"><h1>Every lesson done</h1><p>Now build. And keep the reviews going, so that it stays.</p><a class="btn go" href="#projects">Choose a project</a></section>`;
  if (n) {
    const l = lessonsOf(stageOf(n)), at = l.indexOf(n), stop = (i, cls) => i ? `<li class="${cls}"><span>${esc(i.title)}</span></li>` : "";
    sign = `<section class="sign" data-line="${stageOf(n).id}"><div class="row">${badgeOf(stageOf(n))}<span>${started ? "Next stop" : "Start here"}, lesson ${at + 1} of ${l.length}</span></div>
      <h1>${esc(n.title)}</h1><p>${n.study.goals.map(g => inline(g)).join(". ")}.</p>
      <div class="row"><a class="btn go" href="#${n.id}">${status(n) ? "Continue" : "Start"}, ${time(n.minutes)}</a>${dueCards().length ? `<a class="btn ghost" href="#review">Review ${plural(dueCards().length, "question")} first</a>` : ""}</div>
      <ol class="stops" aria-label="Before and after">${stop(l[at - 1], "past")}${stop(n, "now")}${stop(l[at + 1], "later")}${stop(l[at + 2], "later")}</ol></section>`;
  }
  const others = projects.filter(i => !isDone(i) && i !== p && i.tier === "mini" && (!n || items.indexOf(i) > items.indexOf(n))).slice(0, 2);
  main.innerHTML = `${sign}
    <dl class="stat"><div><dt>This week</dt><dd class="days">${week.map(([d, c]) => `<i class="${c ? "on" : ""}" title="${c} finished">${d}</i>`).join("")}</dd></div><div><dt>Lessons</dt><dd>${lessons.filter(isDone).length}<small> of ${lessons.length}</small></dd></div><div><dt>Projects built</dt><dd>${projects.filter(isDone).length}<small> of ${projects.length}</small></dd></div><div><dt>To review today</dt><dd>${dueCards().length}</dd></div></dl>
    <div class="headrow"><h2>Your map</h2><a href="#plan">Study plan</a></div>
    <div class="map">${course.phases.map(s => { const l = lessonsOf(s), d = l.filter(isDone).length; return `<a href="#curriculum/${s.id}" data-line="${s.id}">${badgeOf(s)}<span class="track" aria-hidden="true">${l.map(i => `<i class="${status(i)}${i === n ? " now" : ""}"></i>`).join("")}</span><small>${d} of ${l.length}</small></a>`; }).join("")}</div>
    ${p ? `<div class="headrow"><h2>${status(p) ? "You're building" : "Build something"}</h2><a href="#projects">All ${projects.length} projects</a></div><div class="cards">${[p, ...others].map(projectCard).join("")}</div>` : ""}`;
}

// ---------- learn ----------
function curriculum(stage) {
  const n = nextLesson(), s = course.phases.find(p => p.id === stage) || (n ? stageOf(n) : course.phases[0]), l = lessonsOf(s); let part = "";
  main.innerHTML = `<h1>Learn</h1><p class="lead">Four lines, in this order. Each circle is a lesson, and each square is a project that uses what came before it.</p>
    <div class="lines" role="group" aria-label="Stage">${course.phases.map(p => `<a href="#curriculum/${p.id}" data-line="${p.id}" ${p === s ? 'aria-current="true"' : ""}><strong>${SHORT[p.id]}</strong><small>${lessonsOf(p).filter(isDone).length} of ${lessonsOf(p).length} lessons</small></a>`).join("")}</div>
    <section class="route" data-line="${s.id}"><h2>${esc(s.title)}</h2><div class="md">${md(s.intro)}</div>
    <p class="dim small">${plural(l.length, "lesson")}, about ${Math.round(l.reduce((a, i) => a + i.minutes, 0) / 60)} hours, and ${plural(s.items.length - l.length, "project")}</p>
    <ol>${s.items.map(i => { const head = !isProject(i) && i.part && i.part !== part ? `<li class="part"><h3>${esc(part = i.part)}</h3></li>` : ""; return `${head}<li class="${isProject(i) ? "proj " : ""}${status(i)}${i === n ? " now" : ""}"><a href="#${i.id}"><span class="stop" role="img" aria-label="${statusWord[status(i)]}"></span><span><strong>${esc(i.title)}</strong><small>${isProject(i) ? inline(i.summary) : inline(i.study.goals[0])}</small></span>${i === n ? '<span class="tag big">Next stop</span>' : isProject(i) ? tag(i) : ""}<time>${time(i.minutes)}</time></a></li>`; }).join("")}</ol></section>`;
}

// ---------- projects ----------
const LOOK = { dupes: "file", "py-project": "money", pulse: "search", linkcheck: "queue", "go-project": "key", miniredis: "cache", jobqueue: "worker", "sd-project": "shield", "whisper-local": "phone", "whisper-api": "cloud", extract: "money", semsearch: "search", "ai-docs-project": "file", mcp: "worker", injection: "lock", localllm: "clock", scribe: "phone", gateway: "balancer", capstone: "ai",
  asciicam: "client", chip8: "server", wrapped: "clock", sshsnake: "user", tunnel: "cloud", torrent: "balancer", minilog: "queue", whiteboard: "client", cityride: "car", searchengine: "search", chaos: "no", photosearch: "file", gamemaster: "ai", arena: "user", voicepal: "phone", reviewer: "ok" };
function projectCard(p) {
  const all = tasks(p).length, d = checked(p);
  return `<a class="card" href="#${p.id}" data-line="${stageOf(p).id}"><span class="look"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[LOOK[p.id] || "worker"]}"/></svg>${isDone(p) ? '<b class="tag big">Built</b>' : p.tier === "milestone" ? '<b class="tag">Big project</b>' : ""}</span><h3>${esc(p.title)}</h3><p>${inline(p.summary)}</p>
    ${d && !isDone(p) ? meter(d, all) : ""}<div class="meta"><span>${time(p.minutes)}</span><span>${esc(p.stack.slice(0, 3).join(", "))}</span></div></a>`;
}
let filter = "every", size = "any";
const SIZES = { any: ["Any size", () => true], evening: ["Up to 4 h", m => m <= 240], weekend: ["5 to 10 h", m => m > 240 && m <= 600], big: ["Longer", m => m > 600] };
function projects() {
  const all = items.filter(isProject), shown = all.filter(p => (filter === "every" || p.stage === filter) && SIZES[size][1](p.minutes));
  const group = (title, text, list) => list.length ? `<h2>${title}</h2><p class="dim">${text}</p><div class="cards">${list.map(projectCard).join("")}</div>` : "";
  const open = shown.filter(p => !isDone(p) && !status(p));
  main.innerHTML = `<h1>Projects</h1><p class="lead">You learn it when you build it. Each project has a brief, small steps and a way to tell when a step is done.</p>
    <div class="row" style="margin-top:20px">${seg("filter", { every: "All", ...SHORT }, filter)}${seg("size", Object.fromEntries(Object.entries(SIZES).map(([k, v]) => [k, v[0]])), size)}</div>
    ${group("You're building", "Pick up where you stopped.", shown.filter(p => status(p) === "part"))}
    ${group("Mini projects", "One idea each, from an evening to a few weekends. Choose what makes you curious.", open.filter(p => p.tier === "mini"))}
    ${group("Big projects", "Complete products that bring a whole stage together.", open.filter(p => p.tier === "milestone"))}
    ${group("Built", "Finished. Well done.", shown.filter(isDone))}
    ${shown.length ? "" : '<p class="empty">No project fits both filters. Choose another size or stage.</p>'}`;
  main.querySelectorAll("[data-filter]").forEach(b => b.onclick = () => { filter = b.dataset.filter; projects(); $(`[data-filter=${filter}]`).focus(); });
  main.querySelectorAll("[data-size]").forEach(b => b.onclick = () => { size = b.dataset.size; projects(); $(`[data-size=${size}]`).focus(); });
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
  const kinds = Object.fromEntries(Object.entries({ readme: "README", resume: "Resume", linkedin: "LinkedIn", reddit: "Reddit" }).filter(([k]) => k === "readme" || p[k])); let kind = "readme";
  const box = $("#ship"), info = () => state.ship[p.id] || {};
  box.innerHTML = `<div class="grid"><label class="field">Repository<input id="f-repo" type="url" placeholder="https://github.com/you/${esc(p.id)}"></label><label class="field">Demo or video<input id="f-demo" type="url" placeholder="https://"></label>
    <label class="field wide">Your most important result<input id="f-result" placeholder="A sentence with a number that you measured"></label></div>
    ${Object.keys(kinds).length > 1 ? seg("kind", kinds, kind) : ""}<div id="draft"></div>`;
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
  main.innerHTML = `<div class="page" data-line="${stage.id}"><article><p class="crumb">${badgeOf(stage)}<a href="#projects">Projects</a></p><h1>${esc(p.title)}</h1><p class="lead">${inline(p.summary)}</p>
    <div class="tags">${tag(p)}${p.stack.map(s => `<span class="tag">${esc(s)}</span>`).join("")}</div>
    <ul class="goals"><li><strong>Time</strong> about ${time(p.minutes)}</li><li><strong>You practise</strong> ${esc(p.skills)}</li><li><strong>Best after</strong> <a href="#${after.id}">${esc(after.title)}</a></li></ul>
    <h2 id="brief">The brief</h2><div class="md">${md(p.body)}</div>
    <h2 id="build">Build it</h2>${steps}
    <h2 id="judge">Judge your work</h2><div class="md">${md(p.judge)}</div>
    <h2 id="more">Go further</h2><div class="md">${md(p.stretch)}</div>
    <h2 id="publish">Write it up</h2><p class="dim">Explaining what you built is the last step of learning it. Fill in the fields, and the draft uses them.</p><div class="ship" id="ship"></div>
    ${notes()}<div class="finish row"><button id="done"></button><a class="btn" href="#projects">All projects</a></div></article>
    <aside class="toc"><b>On this page</b><a data-to="brief" href="#${p.id}">The brief</a>${p.milestones.map((m, n) => `<a data-to="m${n}" href="#${p.id}">${inline(m.title)}</a>`).join("")}<a data-to="judge" href="#${p.id}">Judge your work</a><a data-to="more" href="#${p.id}">Go further</a><a data-to="publish" href="#${p.id}">Write it up</a></aside></div>`;
  const count = () => main.querySelectorAll(".ms").forEach(m => { m.querySelector(".count").textContent = `${m.querySelectorAll("input:checked").length} of ${m.dataset.n}`; });
  main.querySelectorAll(".steps input").forEach((b, i) => b.onchange = () => { save("steps", p.id + ":" + i, b.checked || null); count(); });
  const done = () => { $("#done").textContent = isDone(p) ? "Built. Undo" : "Mark as built"; $("#done").className = isDone(p) ? "" : "go"; };
  $("#done").onclick = () => { finish(p, !isDone(p)); done(); };
  count(); done(); minis(main); toc(); noteBox(p); publish(p);
}

// ---------- lesson ----------
const notes = () => `<h2 id="notes">My notes</h2><label for="note" class="dim">Explain the idea in your own words. If you can't, reread that part.</label><textarea id="note" class="note"></textarea>`;
function noteBox(it) { const put = debounce(v => save("notes", it.id, v || null)), n = $("#note"); n.value = state.notes[it.id] || ""; n.oninput = () => put(n.value); }
function toc() { main.querySelectorAll("[data-to]").forEach(a => a.onclick = e => { e.preventDefault(); const t = document.getElementById(a.dataset.to); t.scrollIntoView(); t.tabIndex = -1; t.focus({ preventScroll: true }); }); }
addEventListener("scroll", () => {
  const links = main.querySelectorAll(".toc a"), room = document.documentElement.scrollHeight - innerHeight;
  $("#readbar").style.transform = `scaleX(${links.length && room > 0 ? Math.min(1, scrollY / room) : 0})`;
  let now = null; links.forEach(a => { if (document.getElementById(a.dataset.to)?.getBoundingClientRect().top < 140) now = a; });
  links.forEach(a => a.classList.toggle("on", a === now));
}, { passive: true });
let pending = [];
const flush = () => { pending.forEach(f => f.flush?.()); };
function debounce(fn) { let t; const f = v => { clearTimeout(t); f.flush = () => { clearTimeout(t); fn(v); f.flush = null; }; t = setTimeout(() => f.flush?.(), 500); }; f.flush = null; pending.push(f); return f; }

const KIND = { book: "Book", lecture: "Lecture", video: "Video", docs: "Article", paper: "Paper" };
const sources = (list, id) => `<ul class="src">${list.map((s, i) => `<li><input type="checkbox" id="r${i}" data-read="${id}:${i}" ${state.steps[`read:${id}:${i}`] ? "checked" : ""} aria-label="I've read or watched this"><div><a href="${esc(s.url)}" target="_blank" rel="noreferrer">${esc(s.from)}</a> <span class="tag">${KIND[s.kind]}</span><p><strong>${inline(s.part)}</strong></p><p>${inline(s.why)}</p>${embed(s.url) ? `<button class="watch" data-watch="${esc(s.url)}" data-title="${esc(s.part)}">${icon("play")}Watch here</button>` : ""}</div></li>`).join("")}</ul>`;
function embed(url) {                           // the address of the player alone, or nothing if it isn't a video
  const u = new URL(url), v = u.hostname === "www.youtube.com" && u.searchParams.get("v"), list = u.pathname === "/playlist" && u.searchParams.get("list");
  return v ? `https://www.youtube-nocookie.com/embed/${v}?rel=0&autoplay=1` : list ? `https://www.youtube-nocookie.com/embed/videoseries?list=${list}&rel=0` : "";
}
const player = $("#player");
document.addEventListener("click", e => {
  const b = e.target.closest("[data-watch]"); if (!b) return;
  $("#ptitle").textContent = b.dataset.title; $("#pout").href = b.dataset.watch;
  $("#pframe").innerHTML = `<iframe src="${esc(embed(b.dataset.watch))}" title="${esc(b.dataset.title)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  player.showModal();
});
player.onclose = () => { $("#pframe").innerHTML = ""; };
player.onclick = e => { if (e.target === player || e.target.id === "pclose") player.close(); };
function bindSources() { main.querySelectorAll("[data-read]").forEach(b => b.onchange = () => save("steps", "read:" + b.dataset.read, b.checked || null)); }

function lesson(it) {
  const p = stageOf(it), at = items.indexOf(it), after = items[at + 1], st = it.study;
  main.innerHTML = `<div class="page" data-line="${p.id}"><article><p class="crumb">${badgeOf(p)}<a href="#curriculum/${p.id}">Lesson ${lessonsOf(p).indexOf(it) + 1} of ${lessonsOf(p).length}</a><span>${time(it.minutes)}</span></p><h1>${esc(it.title)}</h1>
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
    ${show.map((w, n) => {
      const learn = w.filter(x => !isProject(x.i)), build = w.filter(x => isProject(x.i)), src = learn.flatMap(x => x.i.study.sources.map((s, k) => ({ s, x, k }))), pick = [src.find(x => embed(x.s.url)), src.find(x => !embed(x.s.url))].filter(Boolean);
      const box = (title, list) => list ? `<div><h4>${title}</h4>${list}</div>` : "", rows = l => l.length ? `<ul class="list">${l.map(x => line(x.i, x.whole ? time(x.part) : `${x.part < 60 ? x.part + " min" : Math.round(x.part / 60) + " h"} of ${time(x.i.minutes)}`)).join("")}</ul>` : "";
      return `<section class="week" data-line="${stageOf(w[0].i).id}"><div><h3>Week ${n + 1}</h3><span class="dim small">${day(n * 7)} to ${day(n * 7 + 6)}</span>${badgeOf(stageOf(w[0].i))}</div><div>${box("Learn", rows(learn))}${box("Build", rows(build))}${reading ? box("Watch or read", pick.length ? `<ul class="picks">${pick.map(({ s }) => `<li>${embed(s.url) ? `<button class="watch" data-watch="${esc(s.url)}" data-title="${esc(s.part)}">${icon("play")}Watch</button>` : `<a class="btn watch" href="${esc(s.url)}" target="_blank" rel="noreferrer">Read</a>`}<span><strong>${esc(s.from)}:</strong> ${inline(s.part)}</span></li>`).join("")}</ul>` : "") : ""}</div></section>`; }).join("")}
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
  main.innerHTML = `<h1>Library</h1><p class="lead">The videos, books and papers behind this course, and where each one helps. Videos play right here, with no feed beside them.</p>
    <h2>System design playlists</h2><div class="cards">${course.playlists.map(p => { const url = "https://www.youtube.com/playlist?list=" + p.id; return `<article class="card flat" data-line="systems"><span class="tag big">${esc(p.fit)}</span><h3>${esc(p.title)}</h3><small class="dim">${esc(p.from)}, ${esc(p.count)}</small><p>${inline(p.text)}</p><div><button class="watch" data-watch="${url}" data-title="${esc(p.title)}">${icon("play")}Watch here</button></div></article>`; }).join("")}</div>
    <h2>Books and sites</h2><div class="md">${md(course.resources)}</div>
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
$("#find").onclick = $("#find2").onclick = openSearch;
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

const PAGES = { home: ["Home", home], curriculum: ["Learn", curriculum], projects: ["Projects", projects], plan: ["Study plan", plan], review: ["Review", review], playground: ["Playground", playground], library: ["Library", library] };
function route() {
  flush(); pending = []; menu(false);
  const [h, arg] = decodeURIComponent(location.hash.slice(1)).split("/"), it = items.find(i => i.id === h), name = it ? (isProject(it) ? "projects" : "curriculum") : PAGES[h] ? h : "home";
  scrollTo(0, 0);
  if (it) (isProject(it) ? project : lesson)(it); else PAGES[name][1](course.phases.some(p => p.id === arg) ? arg : undefined);
  document.title = (it ? it.title : PAGES[name][0]) + " · One Track";
  const st = it && stageOf(it);                  // in a lesson, the sidebar shows the neighbours on the line
  $("#here").innerHTML = st ? `<b>${esc(it.part || SHORT[st.id])}</b><ol data-line="${st.id}">${st.items.filter(i => isProject(it) ? Math.abs(st.items.indexOf(i) - st.items.indexOf(it)) < 4 : !isProject(i) && i.part === it.part).map(i => `<li class="${status(i)}${i === it ? " now" : ""}"><a href="#${i.id}" ${i === it ? 'aria-current="true"' : ""}>${esc(i.title)}</a></li>`).join("")}</ol>` : "";
  $("#readbar").style.transform = "scaleX(0)"; $("#readbar").dataset.line = st?.id || "";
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

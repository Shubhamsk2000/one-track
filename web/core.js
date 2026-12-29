"use strict";
// Shared parts: talking to the server, showing text, the code editor and the quiz. Pages are in app.js.
const $ = (s, el = document) => el.querySelector(s);
const main = $("#main"), token = $("meta[name=token]").content;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
let course, state, items;

// ---------- server ----------
// The local version has a server and gets a token from it. The online version has neither, and online.js does the work.
const isOnline = !token, HOME = "https://github.com/Shubhamsk2000/one-track";
const canRun = lang => !isOnline || lang === "python";
async function load() {
  if (isOnline) return online.load();
  const r = await fetch("/api/course", { headers: { "X-Token": token } });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
async function post(path, body) {
  const r = await fetch(path, { method: "POST", headers: { "X-Token": token, "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: path === "/api/state" && JSON.stringify(body).length < 60000 });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error);
  return data;
}
let queue = Promise.resolve();
function save(bucket, key, value) {            // one after another, so an older draft never lands last
  if (value === null) delete state[bucket][key]; else state[bucket][key] = value;
  queue = queue.then(() => isOnline ? online.save({ bucket, key, value }) : post("/api/state", { bucket, key, value }))
    .then(() => { $("#saveerr").hidden = true; }, () => { $("#saveerr").hidden = false; });
}
const today = (plus = 0) => { const d = new Date(); d.setDate(d.getDate() + plus); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

// ---------- text ----------
const KW = {
  python: "and|as|assert|async|await|break|class|continue|def|del|elif|else|except|False|finally|for|from|if|import|in|is|lambda|None|nonlocal|not|or|pass|raise|return|True|try|while|with|yield",
  go: "break|case|chan|const|continue|default|defer|else|false|for|func|go|if|import|interface|map|nil|package|range|return|select|struct|switch|true|type|var",
};
function paint(code, lang) {
  if (!KW[lang]) return esc(code);
  const com = lang === "go" ? "//[^\\n]*" : "#[^\\n]*";
  const re = new RegExp(`(${com})|("""[\\s\\S]*?"""|\`[^\`]*\`|"(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*')|\\b(${KW[lang]})\\b|\\b(\\d[\\d_.]*)\\b`, "g");
  let out = "", at = 0;
  for (const m of code.matchAll(re)) {
    out += esc(code.slice(at, m.index)) + `<span class="${m[1] ? "m" : m[2] ? "s" : m[3] ? "k" : "n"}">${esc(m[0])}</span>`;
    at = m.index + m[0].length;
  }
  return out + esc(code.slice(at));
}
function inline(s) {
  const codes = [];                            // set code aside first, so * and [ inside it stay as they are
  s = s.replace(/`([^`]+)`/g, (_, c) => `\u0001${codes.push(`<code>${esc(c)}</code>`) - 1}\u0001`);
  return esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(\S[^*]*?)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+|#[\w-]+)\)/g, (_, t, u) => `<a href="${u}"${u[0] === "#" ? "" : ' target="_blank" rel="noreferrer"'}>${t}</a>`)
    .replace(/\u0001(\d+)\u0001/g, (_, i) => codes[i]);
}
function md(src) {
  const L = src.split("\n"), out = [];
  for (let i = 0; i < L.length;) {
    const l = L[i];
    if (l.startsWith("```")) {
      const [lang, run] = l.slice(3).split(" "), buf = [];
      for (i++; i < L.length && L[i] !== "```"; i++) buf.push(L[i]);
      i++;
      const code = buf.join("\n");
      if (lang === "diagram") out.push(diagram(code));
      else if (lang === "figure") out.push(figure(run));
      else if (lang === "flow") out.push(buf.map(r => `<div class="flow">${r.split(" > ").map((x, n, all) => `<div><span>${inline(x)}</span>${n < all.length - 1 ? '<i aria-hidden="true"></i>' : ""}</div>`).join("")}</div>`).join(""));
      else if (run) out.push(`<div class="mini" data-lang="${lang}" data-code="${esc(code)}"></div>`);
      else out.push(`<div class="code plain"><button class="copy" data-copy="${esc(code)}">Copy</button><div class="ed"><div><pre tabindex="0">${paint(code, lang)}</pre></div></div></div>`);
    } else if (/^#{2,3} /.test(l)) { const n = l.indexOf(" "); out.push(`<h${n}>${inline(l.slice(n + 1))}</h${n}>`); i++; }
    else if (/^([-*]|\d+\.) /.test(l)) {
      const tag = /^\d/.test(l) ? "ol" : "ul", buf = [];
      while (i < L.length && /^([-*]|\d+\.) /.test(L[i])) buf.push(`<li>${inline(L[i++].replace(/^([-*]|\d+\.) /, ""))}</li>`);
      out.push(`<${tag}>${buf.join("")}</${tag}>`);
    } else if (l.startsWith("|")) {
      const rows = [];
      while (i < L.length && L[i].startsWith("|")) rows.push(L[i++].slice(1, -1).split("|").map(c => inline(c.trim())));
      out.push(`<div class="scroll"><table><thead><tr>${rows[0].map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${rows.slice(2).map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
    } else if (l.startsWith("> ")) {
      const buf = []; while (i < L.length && L[i].startsWith("> ")) buf.push(L[i++].slice(2));
      out.push(`<blockquote><p>${inline(buf.join(" "))}</p></blockquote>`);
    } else if (!l.trim()) i++;
    else {
      const buf = []; do buf.push(L[i++]); while (i < L.length && L[i].trim() && !/^(```|#{2,3} |[-*] |\d+\. |\||> )/.test(L[i]));
      out.push(`<p>${inline(buf.join(" "))}</p>`);
    }
  }
  return out.join("");
}

// ---------- editor ----------
function editor(host, { lang, code, label, onInput, actions = "" }) {
  host.className = "code";
  host.innerHTML = `<div class="ed"><div><pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="${esc(label)}"></textarea></div></div>
    <div class="bar"><button class="run">Run</button>${actions}<span class="status" role="status"></span></div><div class="result"></div>`;
  const ta = $("textarea", host), pre = $("pre", host), res = $(".result", host), status = $(".status", host);
  const ed = { host, lang, get code() { return ta.value; }, set code(v) { ta.value = v; draw(); onInput?.(v); }, setLang(l) { ed.lang = l; draw(); allow(); } };
  function draw() { pre.innerHTML = paint(ta.value, ed.lang) + "\n "; }
  function insert(t, a = ta.selectionStart, b = ta.selectionEnd) {
    ta.setSelectionRange(a, b);
    if (!document.execCommand("insertText", false, t)) ta.setRangeText(t, a, b, "end"); // execCommand keeps undo working
    draw(); onInput?.(ta.value);
  }
  let leave = false;
  ta.value = code; draw();
  ta.addEventListener("input", () => { draw(); onInput?.(ta.value); });
  ta.addEventListener("keydown", e => {
    const unit = ed.lang === "go" ? "\t" : "    ", a = ta.selectionStart, start = ta.value.lastIndexOf("\n", a - 1) + 1;
    if (e.key === "Escape") { leave = true; status.textContent = "Tab now moves to the buttons"; return; }
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); }
    else if (e.key === "Tab" && !leave) {
      e.preventDefault();
      const end = ta.selectionEnd, block = ta.value.slice(start, end);
      if (e.shiftKey || block.includes("\n")) {
        const next = block.split("\n").map(l => e.shiftKey ? (l.startsWith(unit) ? l.slice(unit.length) : l.replace(/^[ \t]+/, "")) : unit + l).join("\n");
        insert(next, start, end); ta.setSelectionRange(start, start + next.length);
      } else insert(unit);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const line = ta.value.slice(start, a);
      insert("\n" + line.match(/^[ \t]*/)[0] + (/[:{(\[]\s*$/.test(line) ? unit : ""));
    }
    if (e.key !== "Shift" && e.key !== "Tab") leave = false;
  });
  async function run(check) {
    if (!canRun(ed.lang)) return null;
    const btns = host.querySelectorAll("button"); btns.forEach(b => b.disabled = true);
    status.textContent = ed.lang === "go" ? "Compiling and running…" : "Running…"; res.innerHTML = "";
    let r = null;
    try {
      const job = { lang: ed.lang, code: ta.value, check };
      r = isOnline ? await online.run(job, t => { status.textContent = t; }) : await post("/api/run", job);
      const checks = r.checks?.length ? `<ul class="checks">${r.checks.map(c => `<li class="${c.ok ? "ok" : "no"}"><b>${c.ok ? "✓" : "✗"}</b>${esc(c.label)}${c.detail ? ": " + esc(c.detail) : ""}</li>`).join("")}</ul>` : "";
      const text = [r.output, r.note].filter(Boolean).join("\n");
      res.innerHTML = checks + (text || !checks ? `<div class="out">${esc(text || "(no output)")}</div>` : "");
      status.textContent = check ? (r.passed ? "All checks pass" : r.checks.length ? "Not yet. Read the first ✗" : "The code stopped before the checks") : r.exit ? "Finished with an error" : "Done";
    } catch (e) { status.textContent = (isOnline ? "" : "Could not run it. Is the server still running? ") + e.message; }
    btns.forEach(b => b.disabled = false);
    return r;
  }
  $(".run", host).onclick = () => run();
  const note = document.createElement("p"); note.className = "golocal small"; $(".bar", host).after(note);
  note.innerHTML = `Go code can't run on this website. Copy it into the <a href="https://go.dev/play/" target="_blank" rel="noreferrer">Go Playground</a>, or run and check it here with the <a href="${HOME}" target="_blank" rel="noreferrer">version for your computer</a>. <button class="gocopy">Copy code</button>`;
  $(".gocopy", note).onclick = async e => { const b = e.target; try { await navigator.clipboard.writeText(ta.value); b.textContent = "Copied"; } catch { b.textContent = "Press Ctrl+C"; ta.focus(); ta.select(); } setTimeout(() => { b.textContent = "Copy code"; }, 1500); };
  function allow() { const ok = canRun(ed.lang); note.hidden = ok; host.querySelectorAll(".run, .check").forEach(b => { b.hidden = !ok; }); res.innerHTML = status.textContent = ""; }
  allow();
  ed.run = run;
  return ed;
}
function minis(el) { mountLabs(el); el.querySelectorAll(".mini").forEach(d => { const { lang, code } = d.dataset; editor(d, { lang, code, label: "Example code" }); }); }

// ---------- quiz ----------
function question(host, q, onAnswer) {
  const opts = q.options.map((o, i) => ({ ...o, i })).sort(() => Math.random() - .5);
  host.innerHTML = `<fieldset class="q"><legend>${inline(q.q)}</legend>${opts.map(o => `<button data-i="${o.i}">${inline(o.t)}</button>`).join("")}<p role="status"></p></fieldset>`;
  host.querySelectorAll("button").forEach(b => b.onclick = () => {
    const ok = q.options[b.dataset.i].ok;
    host.querySelectorAll("button").forEach(x => { x.disabled = true; if (q.options[x.dataset.i].ok) x.className = "right"; });
    if (!ok) b.className = "wrong";
    $("[role=status]", host).innerHTML = `<strong>${ok ? "Correct." : "Not quite."}</strong> ${inline(q.why)}`;
    onAnswer(ok);
  });
}
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-copy]"); if (!b) return;
  const label = b.textContent;
  try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = "Copied"; } catch { b.textContent = "Press Ctrl+C"; }
  setTimeout(() => { b.textContent = label; }, 1500);
});
const GAPS = [1, 3, 7, 21, 60];
function card(key, ok) {
  const box = ok ? Math.min((state.cards[key]?.box ?? -1) + 1, GAPS.length - 1) : 0;
  save("cards", key, { box, due: today(GAPS[box]) }); badge();
}
function dueCards() {
  return Object.entries(state.cards).filter(([, c]) => c.due <= today()).map(([key]) => {
    const at = key.lastIndexOf(":"), it = items.find(i => i.id === key.slice(0, at));
    return { key, it, q: it?.quiz?.[key.slice(at + 1)] };
  }).filter(c => c.q);
}
function badge() { document.querySelectorAll(".due").forEach(b => { b.textContent = dueCards().length || ""; }); }

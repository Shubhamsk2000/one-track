"use strict";
// Drawings for lessons. Three kinds, all used from Markdown:
//   ```diagram        boxes and arrows from a few lines of text (format: see diagram() below)
//   ```figure NAME    a drawing from FIGURES
//   ```figure NAME    or a small experiment from LABS
let figureId = 0;
const ICONS = {
  client: "M4 5h16v11H4zM2 19h20", phone: "M8 3h8v18H8zM11 18h2", server: "M4 4h16v7H4zM4 13h16v7H4zM7.5 7.5h.01M7.5 16.5h.01", db: "M5 6c0-4 14-4 14 0v12c0 4-14 4-14 0zM5 6c0 4 14 4 14 0M5 12c0 4 14 4 14 0",
  cache: "M13 2L5 14h6l-1 8 9-13h-6z", queue: "M3 8h4v8H3zM10 8h4v8h-4zM17 8h4v8h-4z", balancer: "M12 3v5M12 8L5 16M12 8l7 8M12 8v8M3 16h4v4H3zM10 16h4v4h-4zM17 16h4v4h-4z", cloud: "M7 18a4 4 0 010-8 5.5 5.5 0 0110.5-1A4.5 4.5 0 0117 18z",
  worker: "M12 9a3 3 0 100 6 3 3 0 000-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1", file: "M6 3h8l4 4v14H6zM14 3v4h4", user: "M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c0-8 16-8 16 0", key: "M8 11a4 4 0 100 8 4 4 0 000-8zM11 12l9-9M16 7l3 3",
  search: "M10 4a6 6 0 100 12 6 6 0 000-12zM15 15l6 6", ai: "M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z", lock: "M6 11h12v10H6zM8.5 11V7a3.5 3.5 0 017 0v4", car: "M4 16v-4l2-6h12l2 6v4zM4 12h16M7 16v3M17 16v3", money: "M3 6h18v12H3zM12 9a3 3 0 100 6 3 3 0 000-6z", ok: "M4 12l5 6L20 6", no: "M5 5l14 14M19 5L5 19", clock: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l4 2", shield: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z",
};
const frame = (w, h, body, caption) => `<figure class="fig"><div class="figscroll" tabindex="0" role="group" aria-label="Diagram"><svg viewBox="0 0 ${w} ${h}" style="--w:${w}px" role="img" aria-label="${esc(caption)}">${body}</svg></div><figcaption>${inline(caption)}</figcaption></figure>`;
const T = (x, y, s, cls = "", anchor = "middle") => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${esc(s)}</text>`;
const R = (x, y, w, h, cls = "f-box", r = 8) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${cls}"/>`;
const P = (d, cls = "f-line") => `<path d="${d}" class="${cls}"/>`;

/* = what the drawing shows
   name: icon | Label / second line | column,row        (add ! or + after the row for red or green)
   name -> other: label      -> arrow   --> dashed   <-> both ways   (a label may start with ! or +)
   [ Label | column,row | column,row ]                  a frame around part of the drawing */
function diagram(src) {
  const W = 136, H = 76, COL = 218, ROW = 126, nodes = {}, edges = [], groups = [];
  let caption = "";
  for (const l of src.split("\n").filter(l => l.trim())) {
    let m;
    if (l.startsWith("= ")) caption = l.slice(2);
    else if ((m = l.match(/^\[ (.+?) \| ([\d.]+),([\d.]+) \| ([\d.]+),([\d.]+) \]$/))) groups.push({ label: m[1], at: m.slice(2).map(Number) });
    else if ((m = l.match(/^(\w+) (<?--?>) (\w+)(?:: ([!+]?)(.*))?$/))) edges.push({ a: m[1], kind: m[2], b: m[3], tone: m[4], label: m[5] || "" });
    else if ((m = l.match(/^(\w+): (\w+) \| (.+?) \| ([\d.]+),([\d.]+)([!+]?)$/))) nodes[m[1]] = { icon: m[2], text: m[3].split(" / "), x: +m[4] * COL + W / 2, y: +m[5] * ROW + H / 2, tone: m[6] };
    else throw new Error("diagram line not understood: " + l);
  }
  const all = Object.values(nodes), pad = groups.length ? 24 : 8, id = "fg" + ++figureId;
  const width = Math.max(...all.map(n => n.x)) + W / 2 + pad * 2, height = Math.max(...all.map(n => n.y)) + H / 2 + pad * 2;
  const tone = t => t === "!" ? " bad" : t === "+" ? " good" : "";
  let out = `<defs>${["", " bad", " good"].map(t => `<marker id="${id}${t.trim()}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M1 1l8 4-8 4" class="f-head${t}"/></marker>`).join("")}</defs><g transform="translate(${pad} ${pad})">`;
  for (const { label, at: [a, b, c, d] } of groups) out += R(a * COL - 15, b * ROW - 20, (c - a) * COL + W + 30, (d - b) * ROW + H + 35, "f-group", 14) + T(a * COL - 3, b * ROW - 6, label, "f-small", "start");
  const labels = [], taken = all.map(n => [n.x - W / 2, n.y - H / 2, n.x + W / 2, n.y + H / 2]);
  let left0 = 0, right0 = width - pad * 2;       // a label may need more room than the boxes
  for (const e of edges) {
    const A = nodes[e.a], B = nodes[e.b];
    if (!A || !B) throw new Error("diagram: no box called " + (A ? e.b : e.a));
    const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy), pair = edges.some(o => o.a === e.b && o.b === e.a), off = pair ? 9 : 0;
    const ox = -dy / len * off, oy = dx / len * off, cut = 1 / Math.max(Math.abs(dx) / (W / 2 + 5), Math.abs(dy) / (H / 2 + 5));
    const x1 = A.x + dx * cut + ox, y1 = A.y + dy * cut + oy, x2 = B.x - dx * cut + ox, y2 = B.y - dy * cut + oy, d = `M${x1} ${y1}L${x2} ${y2}`, m = `url(#${id}${tone(e.tone).trim()})`;
    out += `<path d="${d}" class="f-line${tone(e.tone)}${e.kind.includes("--") ? " dash" : ""}" marker-end="${m}"${e.kind[0] === "<" ? ` marker-start="${m}"` : ""}/>`;
    if (!e.kind.includes("--")) out += `<path d="${d}" class="f-move${tone(e.tone)}"/>`;
    if (e.label) {
      const lines = e.label.split(" / "), flat = Math.abs(dy) < 5, mx = (x1 + x2) / 2, my = (y1 + y2) / 2, below = pair && oy > 0;
      if (flat) lines.forEach((s, i) => labels.push(T(mx, below ? my + 16 + i * 14 : my - 7 - (lines.length - 1 - i) * 14, s, "f-label" + tone(e.tone))));
      else {                                     // beside a sloping line: take the first place that touches nothing
        const w = Math.max(...lines.map(s => s.length)) * 7.2, h = lines.length * 14 + 4, sides = Math.abs(dy) < Math.abs(dx) ? [0] : pair && ox < 0 ? [-1, 1] : [1, -1];
        const spots = [.5, .4, .6, .3, .7, .2, .8].flatMap(t => sides.map(s => [x1 + (x2 - x1) * t + s * 9, y1 + (y2 - y1) * t, s]));
        const box = ([x, y, s]) => { const l = s > 0 ? x : s ? x - w : x - w / 2; return [l, y - h / 2, l + w, y + h / 2]; };
        const free = p => { const b = box(p); return !taken.some(t => b[0] < t[2] + 3 && t[0] < b[2] + 3 && b[1] < t[3] + 3 && t[1] < b[3] + 3); };
        const spot = spots.find(free) || spots[0], b = box(spot);
        taken.push(b); left0 = Math.min(left0, b[0]); right0 = Math.max(right0, b[2]);
        lines.forEach((s, i) => labels.push(T(spot[0], spot[1] + 4 + (i - (lines.length - 1) / 2) * 14, s, "f-label" + tone(e.tone), spot[2] < 0 ? "end" : spot[2] ? "start" : "middle")));
      }
    }
  }
  for (const n of all) {
    const x = n.x - W / 2, y = n.y - H / 2, two = n.text.length > 1;
    out += R(x, y, W, H, "f-box" + tone(n.tone), 10) + `<path d="${ICONS[n.icon] || (() => { throw new Error("no icon " + n.icon); })()}" class="f-icon${tone(n.tone)}" transform="translate(${n.x - 11} ${y + (two ? 6 : 11)}) scale(.92)"/>` + T(n.x, y + (two ? 46 : 57), n.text[0], "f-name") + (two ? T(n.x, y + 63, n.text[1], "f-small") : "");
  }
  return frame(right0 - left0 + pad * 2, height, `<g transform="translate(${-left0} 0)">${out}${labels.join("")}</g></g>`, caption);
}

const FIGURES = {
  latency() {
    const rows = [["Memory", "100 ns", "1 second", 26], ["SSD", "100 µs", "17 minutes", 150], ["Same data centre", "0.5 ms", "83 minutes", 185], ["Another continent", "150 ms", "17 days", 300]];
    return frame(660, 214, T(150, 18, "What you read from", "f-small", "end") + T(170, 18, "Real time", "f-small", "start") + T(652, 18, "If memory took one second", "f-small", "end")
      + rows.map(([a, b, c, w], i) => { const y = 32 + i * 45; return T(150, y + 22, a, "f-name", "end") + R(168, y, w, 32, i === 3 ? "f-fill bad" : "f-fill", 6) + T(180 + w, y + 21, b, "f-label", "start") + T(652, y + 22, c, "f-name", "end"); }).join(""),
      "Distance and disks are slow. Stretched to human time, one trip to another continent takes 17 days. (The bars are not to scale: they grow by powers of ten.)");
  },
  percentiles() {
    const h = [8, 40, 92, 120, 96, 60, 34, 20, 12, 8, 6, 5, 4, 3, 3, 2, 2, 2, 6, 9], x = i => 40 + i * 30;
    const mark = (i, y, a, b, cls) => P(`M${i} ${y}V176`, "f-line dash " + cls) + T(i + 7, y + 10, a, "f-name " + cls, "start") + T(i + 7, y + 25, b, "f-small", "start");
    return frame(660, 212, h.map((v, i) => R(x(i), 176 - v, 24, v, i > 16 ? "f-fill bad" : "f-fill", 3)).join("") + P("M30 176H650") + T(40, 198, "fast", "f-small", "start") + T(644, 198, "slow", "f-small", "end")
      + mark(148, 26, "p50", "half are faster", "") + mark(290, 60, "average", "describes nobody", "") + mark(548, 92, "p99", "1 in 100 is worse", "bad"),
      "Response times have a long tail. The average sits where almost nobody is, and p99 shows what your unluckiest users feel.");
  },
  btree() {
    const node = (x, y, keys, on) => R(x, y, keys.length * 44, 34, "f-box" + (on ? " good" : "")) + keys.map((k, i) => T(x + 22 + i * 44, y + 22, k, "f-name")).join("");
    const leaf = [[14, [5, 12, 20]], [172, [31, 36, 40]], [330, [45, 52, 60]], [488, [71, 88, 95]]];
    return frame(650, 236, P("M325 44L160 88M325 44L490 88M160 122L80 166M160 122L238 166M490 122L554 166") + P("M325 44L490 88M490 122L396 166", "f-line good") + node(303, 10, [40], 1) + node(138, 88, [20], 0) + node(468, 88, [60], 1)
      + leaf.map(([x, k], i) => node(x, 166, k, i === 2)).join("") + [146, 304, 462].map(x => P(`M${x} 183h26`, "f-line dash")).join("") + T(24, 32, "Find 52", "f-name", "start") + T(24, 50, "more than 40, go right", "f-small", "start") + T(24, 66, "at most 60, go left", "f-small", "start") + T(325, 226, "The leaves are sorted and linked, so ranges and ORDER BY are cheap too", "f-small"),
      "A B-tree index. Three steps are enough here. With hundreds of keys in each block, four steps cover hundreds of millions of rows.");
  },
  raft() {
    const lane = (y, n) => T(14, y + 5, n, "f-name", "start") + P(`M50 ${y}H640`, "f-line dash"), seg = (x, y, w, t, c) => R(x, y - 14, w, 28, "f-fill " + c, 6) + T(x + w / 2, y + 4, t, "f-tag");
    return frame(660, 214, lane(40, "A") + lane(90, "B") + lane(140, "C") + seg(60, 40, 180, "leader, term 1", "good") + seg(60, 90, 220, "follows A", "plain") + seg(60, 140, 260, "follows A", "plain") + T(262, 45, "✕ crash", "f-name bad", "start")
      + seg(290, 90, 90, "asks for votes", "") + P("M335 104L352 125", "f-line good") + seg(390, 90, 240, "leader, term 2", "good") + seg(330, 140, 60, "votes B", "") + seg(400, 140, 230, "follows B", "plain") + seg(520, 40, 110, "back: follows B", "plain") + P("M50 176H640") + T(50, 198, "time", "f-small", "start") + T(262, 198, "silence longer than the timeout", "f-small", "start"),
      "An election. B hears nothing from A, starts term 2 and gets two votes of three. When A returns it sees the higher term, and steps down.");
  },
  windows() {
    const ev = [40, 75, 98, 150, 210, 236, 262, 280, 345, 420, 440, 470, 540, 610];
    const late = 178;
    return frame(660, 190, [0, 1, 2, 3].map(i => R(20 + i * 158, 30, 150, 78, i % 2 ? "f-box" : "f-group", 10) + T(30 + i * 158, 48, `10:0${i} to 10:0${i + 1}`, "f-small", "start") + T(95 + i * 158, 142, `${ev.filter(e => e >= 20 + i * 158 && e < 178 + i * 158).length + (i === 0 ? 1 : 0)} clicks`, "f-name")).join("")
      + ev.map(e => `<circle cx="${e}" cy="80" r="7" class="f-fill"/>`).join("") + `<circle cx="130" cy="80" r="7" class="f-fill bad"/>` + P(`M232 170Q${late} 176 134 92`, "f-line bad dash") + T(240, 174, "arrives late, but belongs to the first minute", "f-label bad", "start"),
      "A stream has no end, so you count in windows. Sort events by when they happened, not by when they arrived, and wait a little for late ones.");
  },
  geohash() {
    const S = 46, cars = [[1.3, 1.6], [2.8, 1.3], [3.5, 2.6], [2.2, 3.4], [5.4, .5], [6.3, 3.6], [.5, .4], [5.7, 2.2]]; let o = "";
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) o += R(14 + c * S, 12 + r * S, S - 3, S - 3, c === 2 && r === 2 ? "f-fill" : c > 0 && c < 4 && r > 0 ? "f-box good" : "f-box", 5);
    o += cars.map(([x, y]) => `<circle cx="${14 + x * S}" cy="${12 + y * S}" r="6" class="${x > 1 && x < 4 && y > 1 ? "f-dot good" : "f-dot"}"/>`).join("") + T(14 + 2.47 * S, 12 + 2.57 * S, "you", "f-tag");
    return frame(660, 208, o + T(366, 48, "1. Which cell am I in?", "f-name", "start") + T(366, 66, "Position becomes a short text, such as tdr1y", "f-small", "start") + T(366, 100, "2. Read that cell and its 8 neighbours", "f-name", "start") + T(366, 118, "A car just across the border is near, too", "f-small", "start") + T(366, 152, "3. Measure the real distance", "f-name", "start") + T(366, 170, "Only for these few cars, not for all of them", "f-small", "start"),
      "Finding what's near. Cells turn a two-dimensional question into a few simple lookups.");
  },
  chunks() {
    const row = (y, label, names, changed) => T(14, y + 24, label, "f-name", "start") + names.map((n, i) => R(130 + i * 84, y, 76, 38, i === changed ? "f-fill bad" : "f-fill", 6) + T(168 + i * 84, y + 24, n, "f-tag")).join("");
    return frame(660, 196, row(14, "Monday", ["a91f", "77c2", "e05b", "3d18", "b6aa", "09f4"]) + row(76, "Tuesday", ["a91f", "77c2", "c4d9", "3d18", "b6aa", "09f4"], 2) + P("M336 118V146", "f-line bad") + T(336, 166, "only this block is uploaded: 4 MB in place of 24", "f-label bad") + T(14, 188, "The names are hashes of the content. Same content, same name, stored once.", "f-small", "start"),
      "Splitting a file into blocks. One changed block means one upload, and a broken connection repeats one block, not the whole file.");
  },
  ladder() {
    const q = ["1080p", "720p", "480p", "240p"], pick = [2, 1, 0, 0, 2, 3, 2, 1, 0]; let o = "";
    q.forEach((n, r) => { o += T(62, 35 + r * 36, n, "f-small", "end"); pick.forEach((p, i) => { o += R(74 + i * 64, 16 + r * 36, 58, 28, p === r ? "f-fill" : "f-box", 5); }); });
    return frame(660, 200, o + P("M103 102L167 66 231 30 295 30 359 102 423 138 487 102 551 66 615 30", "f-line good") + T(391, 178, "the train enters a tunnel", "f-label bad") + T(74, 178, "each box is 4 seconds of video", "f-small", "start"),
      "Adaptive streaming. The player picks the quality again for every small piece, so the picture gets softer in the tunnel and doesn't stop.");
  },
};

// ---------- labs: small experiments ----------
const hash32 = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return (h ^ h >>> 16) >>> 0; };
const num = n => n >= 1e12 ? (n / 1e12).toFixed(1) + " trillion" : n >= 1e9 ? (n / 1e9).toFixed(1) + " billion" : n >= 1e6 ? (n / 1e6).toFixed(1) + " million" : n >= 1e4 ? Math.round(n / 1e3) + " thousand" : Math.round(n).toLocaleString("en");
const bytes = n => { const u = ["bytes", "KB", "MB", "GB", "TB", "PB", "EB"]; let i = 0; while (n >= 1000 && i < 6) { n /= 1000; i++; } return `${n < 10 ? n.toFixed(1) : Math.round(n)} ${u[i]}`; };
const slider = (id, label, min, max, value, step = 1) => `<label class="slide"><span>${label} <output id="${id}-o"></output></span><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
const LABS = {
  estimate: ["Try it: how big is this system?", host => {
    host.innerHTML = `<div class="labgrid">${slider("e-u", "Users each day", 3, 9, 7, .25)}${slider("e-r", "Reads per user", 1, 200, 20)}${slider("e-w", "Writes per user", 1, 50, 1)}${slider("e-b", "Size of one write", 2, 7, 3, .25)}</div><dl class="facts" id="e-f"></dl><p id="e-v" role="status"></p>`;
    const v = id => +$("#" + id, host).value, draw = () => {
      const u = 10 ** v("e-u"), r = u * v("e-r") / 86400, w = u * v("e-w") / 86400, b = 10 ** v("e-b"), year = u * v("e-w") * b * 365, peak = 3 * r;
      $("#e-u-o", host).textContent = num(u); $("#e-r-o", host).textContent = v("e-r"); $("#e-w-o", host).textContent = v("e-w"); $("#e-b-o", host).textContent = bytes(b);
      $("#e-f", host).innerHTML = [["Reads a second", num(r)], ["At peak, 3 times", num(peak)], ["Writes a second", num(w)], ["New data a year", bytes(year)]].map(([a, x]) => `<div><dt>${a}</dt><dd>${x}</dd></div>`).join("");
      $("#e-v", host).textContent = [w < 5000 && year < 5e12 ? "One good database can take the writes." : year >= 5e12 && b >= 1e5 ? "These are large files. They belong in object storage, not in a database." : "Too much for one database. Plan to split the data.", peak > 20000 ? "The reads need caches or copies." : "The reads need nothing special yet."].join(" ");
    };
    host.oninput = draw; draw();
  }],
  hitrate: ["Try it: what a cache hides", host => {
    host.innerHTML = `${slider("h-r", "Hit rate", 50, 99.9, 99, .1)}<div class="loadbar"><i></i></div><p role="status"></p>`;
    const draw = () => { const h = +$("#h-r", host).value, db = Math.round(10000 * (100 - h) / 100); $("#h-r-o", host).textContent = h.toFixed(1) + "%"; $("i", host).style.width = Math.max(.5, db / 50) + "%"; $("p", host).innerHTML = `Of 10,000 requests a second, <strong>${db.toLocaleString("en")}</strong> reach the database. That's ${(db / 100).toFixed(1)} times as many as with a hit rate of 99%.`; };
    host.oninput = draw; draw();
  }],
  balancer: ["Try it: choose how to spread requests", host => {
    let how = "round";
    host.innerHTML = `${seg("how", { round: "In turn", random: "Random", least: "Fewest open" }, how)}${slider("b-l", "Load", 40, 95, 75)}<label class="check"><input type="checkbox" id="b-s"> One server is three times slower</label><div class="bars" id="b-b"></div><p role="status"></p>`;
    const draw = () => {
      const load = +$("#b-l", host).value / 100, slow = $("#b-s", host).checked, n = 5, speed = Array.from({ length: n }, (_, i) => slow && i === 2 ? 1 / 3 : 1), sum = speed.reduce((a, b) => a + b);
      let seed = 7; const rnd = () => { seed = Math.imul(seed ^ seed >>> 15, 1 | seed) + 0x6D2B79F5 | 0; const t = seed ^ seed >>> 14; return (t >>> 0) / 4294967296; };
      const free = Array(n).fill(0), open = Array.from({ length: n }, () => []), count = Array(n).fill(0), most = Array(n).fill(0), waits = []; let t = 0;
      for (let k = 0; k < 6000; k++) {
        t += -Math.log(1 - rnd()) / (load * sum);
        open.forEach((q, i) => { while (q.length && q[0] <= t) q.shift(); });
        let s = how === "round" ? k % n : Math.floor(rnd() * n);
        if (how === "least") { const min = Math.min(...open.map(q => q.length)), c = open.map((q, i) => i).filter(i => open[i].length === min); s = c[Math.floor(rnd() * c.length)]; }
        const end = Math.max(t, free[s]) + -Math.log(1 - rnd()) / speed[s]; free[s] = end; open[s].push(end); count[s]++; most[s] = Math.max(most[s], open[s].length); waits.push(end - t);
      }
      waits.sort((a, b) => a - b); const top = Math.max(20, ...most), ms = x => Math.round(x * 20).toLocaleString("en") + " ms";
      $("#b-l-o", host).textContent = Math.round(load * 100) + "%";
      $("#b-b", host).innerHTML = most.map((m, i) => `<div><span>Server ${i + 1}${slow && i === 2 ? ", slow" : ""}</span><i style="width:${m / top * 100}%" class="${m > 30 ? "bad" : ""}"></i><b>longest queue ${m}</b></div>`).join("");
      $("p", host).innerHTML = `Typical request (p50): <strong>${ms(waits[3000])}</strong>. Slowest 1% (p99): <strong>${ms(waits[5940])}</strong> or more.`;
    };
    host.querySelectorAll("[data-how]").forEach(b => b.onclick = () => { how = b.dataset.how; host.querySelectorAll("[data-how]").forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); });
    host.oninput = draw; draw();
  }],
  ring: ["Try it: add and remove servers", host => {
    const N = 48, keys = Array.from({ length: N }, (_, i) => ({ h: hash32("user:" + i * 7) })); let count = 4, points = 1, before = null, note = "Each small dot is a key. It belongs to the next server, going clockwise.";
    const at = h => h / 4294967296 * Math.PI * 2 - Math.PI / 2, own = (n, p) => { const ring = Array.from({ length: n * p }, (_, i) => ({ s: Math.floor(i / p), h: hash32(`server ${Math.floor(i / p)} point ${i % p}`) })).sort((a, b) => a.h - b.h); return [ring, keys.map(k => (ring.find(r => r.h >= k.h) || ring[0]).s)]; };
    host.innerHTML = `<div class="ringlab"><svg viewBox="0 0 300 300" role="img" aria-label="Ring with servers and keys"></svg><div><div class="row"><button data-n="1">Add a server</button><button data-n="-1">Remove one</button></div><div class="row"><span class="small dim">Points for each server</span>${seg("pts", { 1: "1", 8: "8", 40: "40" }, "1")}</div><div class="bars"></div><p role="status"></p></div></div>`;
    const draw = () => {
      const [ring, now] = own(count, points), xy = (h, r) => `cx="${150 + Math.cos(at(h)) * r}" cy="${150 + Math.sin(at(h)) * r}"`;
      $("svg", host).innerHTML = `<circle cx="150" cy="150" r="112" class="f-ring"/>` + keys.map((k, i) => `<circle ${xy(k.h, 92)} r="5" class="s${now[i]}${before && before[i] !== now[i] ? " moved" : ""}"/>`).join("") + ring.map(r => `<circle ${xy(r.h, 112)} r="${points === 1 ? 12 : points === 8 ? 7 : 4}" class="s${r.s} srv"/>`).join("") + T(150, 146, count + " servers", "f-name") + T(150, 164, N + " keys", "f-small");
      const load = Array(count).fill(0); now.forEach(s => load[s]++);
      $(".bars", host).innerHTML = load.map((l, i) => `<div><span>Server ${i + 1}</span><i class="s${i}" style="width:${l / N * 100}%"></i><b>${l}</b></div>`).join("");
      $("p", host).textContent = note;
    };
    host.querySelectorAll("[data-n]").forEach(b => b.onclick = () => { const next = Math.min(7, Math.max(2, count + +b.dataset.n)); if (next === count) return; before = own(count, points)[1]; const after = own(next, points)[1], moved = after.filter((s, i) => s !== before[i]).length, modulo = keys.filter(k => k.h % count !== k.h % next).length; count = next; note = `${moved} of ${N} keys moved (outlined). With hash modulo servers it would have been ${modulo}.`; draw(); });
    host.querySelectorAll("[data-pts]").forEach(b => b.onclick = () => { points = +b.dataset.pts; before = null; note = points === 1 ? "With one point each, the parts are very uneven." : "More points for each server make the load more even."; host.querySelectorAll("[data-pts]").forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); });
    draw();
  }],
  bucket: ["Try it: a token bucket", host => {
    const size = 10; let tokens = size, last = performance.now(), yes = 0, no = 0;
    host.innerHTML = `<div class="tokens" role="img" aria-label="Tokens left in the bucket"></div><div class="row"><button class="go" data-n="1">Send 1 request</button><button data-n="6">Send 6 at once</button><span class="small dim">10 tokens fit. One comes back every second.</span></div><p role="status">Send a burst, then wait and watch it refill.</p>`;
    const draw = () => { const now = performance.now(); tokens = Math.min(size, tokens + (now - last) / 1000); last = now; $(".tokens", host).innerHTML = Array.from({ length: size }, (_, i) => `<i style="--f:${Math.max(0, Math.min(1, tokens - i))}"></i>`).join(""); };
    host.querySelectorAll("[data-n]").forEach(b => b.onclick = () => { draw(); let a = 0; for (let i = 0; i < +b.dataset.n; i++) if (tokens >= 1) { tokens--; a++; yes++; } else no++; draw(); $("p", host).innerHTML = `${a} let through${a < +b.dataset.n ? `, <strong class="no">${+b.dataset.n - a} refused with 429</strong>` : ""}. In total: ${yes} let through, ${no} refused.`; });
    draw(); const timer = setInterval(() => host.isConnected ? draw() : clearInterval(timer), 100);
  }],
  bloom: ["Try it: a Bloom filter", host => {
    const M = 32, bits = Array(M).fill(0), added = []; let look = [];
    const spots = w => [0, 1, 2].map(i => hash32(i + ":" + w) % M);
    host.innerHTML = `<form class="row"><input id="bl-w" aria-label="A word" value="asha" maxlength="20" size="12"><button class="go" value="add">Add it</button><button type="button" id="bl-c">Is it in there?</button><button type="button" id="bl-m">Add 5 more names</button></form><div class="bits" role="img" aria-label="32 bits"></div><p role="status">Each word sets three bits. Add one, then ask for another.</p>`;
    const draw = () => { $(".bits", host).innerHTML = bits.map((b, i) => `<i class="${b ? "on" : ""}${look.includes(i) ? " look" : ""}">${b}</i>`).join(""); }, say = h => { $("p", host).innerHTML = h; }, word = () => $("#bl-w", host).value.trim().toLowerCase();
    const add = w => { spots(w).forEach(i => { bits[i] = 1; }); if (!added.includes(w)) added.push(w); };
    $("form", host).onsubmit = e => { e.preventDefault(); if (!word()) return; add(word()); look = spots(word()); draw(); say(`Added “${esc(word())}”: bits ${look.join(", ")} are now 1. ${bits.filter(Boolean).length} of ${M} bits are set.`); };
    $("#bl-c", host).onclick = () => { if (!word()) return; look = spots(word()); draw(); const hit = look.every(i => bits[i]), real = added.includes(word()); say(hit ? `<strong>Maybe.</strong> All three bits are 1. ${real ? "And it really was added." : "But it was never added. This is a false positive."}` : `<strong>Definitely not.</strong> At least one of its bits is 0, so it can't have been added.`); };
    $("#bl-m", host).onclick = () => { const pool = ["ravi", "meera", "tom", "lena", "omar", "yuki", "sofia", "ivan", "nina", "paul", "zoe", "liam", "aria", "kofi", "mei"].filter(n => !added.includes(n)).slice(0, 5); pool.forEach(add); look = []; draw(); say(pool.length ? `Added ${pool.join(", ")}. The fuller the filter, the more often it says maybe.` : "That's everyone. Now ask for words that you never added."); };
    draw();
  }],
};
function figure(name) {
  if (FIGURES[name]) return FIGURES[name]();
  if (LABS[name]) return `<section class="lab" data-lab="${name}"></section>`;
  throw new Error("no figure called " + name);
}
function mountLabs(el) { el.querySelectorAll("[data-lab]").forEach(s => { const [title, start] = LABS[s.dataset.lab]; s.innerHTML = `<h3>${title}</h3><div></div>`; start(s.lastChild); }); }

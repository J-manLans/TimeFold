// Drawing the figures and the entry lists, and the numbers counting.
"use strict";

// ---- Drawing ----
var NS = "http://www.w3.org/2000/svg";
function el(name, attrs) { var e = document.createElementNS(NS, name); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
// Stepped scales: the smallest whose 90% holds the balance; back down only within 80% of the smaller one.
var STEPS = [600, 1200, 2400, 4800], scale = 1200;
function pickScale(abs) {
  var fit = STEPS[STEPS.length - 1];
  for (var i = 0; i < STEPS.length; i++) if (abs <= 0.9 * STEPS[i]) { fit = STEPS[i]; break; }
  if (fit > scale) return fit;
  var s = scale;
  while (STEPS.indexOf(s) > 0 && abs <= 0.8 * STEPS[STEPS.indexOf(s) - 1]) s = STEPS[STEPS.indexOf(s) - 1];
  return s;
}
function settleScale(abs, animate) {
  var next = pickScale(abs); if (next === scale) return;
  var from = shown.scale || scale, t0 = performance.now(), D = animate && !still() ? 500 : 0; scale = next;
  (function frame(now) { var k = D ? Math.min(1, (now - t0) / D) : 1; shown.scale = from + (next - from) * (1 - Math.pow(1 - k, 3)); drawBar(); if (k < 1) requestAnimationFrame(frame); })(performance.now());
}
function drawBar() {
  var c = resolved("bar"), v = shown.balance;
  paintBar($("balSvg"), { v: v, S: shown.scale || scale, end: scale, c: c });
  var n = $("balNum"); n.textContent = hm(v);
  n.style.color = Math.round(v) === 0 ? "var(--f-fg)" : v > 0 ? c.over : c.base;   // the number follows the bar
}
// The flex bar alone, for the dashboard and the report. fig: v the balance, S the scale drawn, end the scale named at
// its ends, c its colours, and for the report text, its labels' size.
function paintBar(svg, fig) {
  var c = fig.c, S = fig.S, v = fig.v, size = fig.text || 9; clear(svg);
  // The bar is centred on the 0 line (y 2 to 36), its thickness a share of the wheel's band.
  var share = parseFloat(getComputedStyle(app).getPropertyValue("--bar-share")) || 0.5;
  var half = 180, h = WHEEL.w * share, y = 19 - h / 2, a = Math.abs(v);
  var w = Math.min(a, S) / S * half;
  if (Math.round(v) === 0) svg.appendChild(el("rect", { class: "zero", x: 192, y: y, width: 16, height: h, rx: Math.min(8, h / 2), fill: c.dim }));
  else {
    // Rounded only at the outer end; square against the 0 line.
    var len = Math.max(w, 2), r = Math.min(9, len, h / 2), sd = v > 0 ? 1 : -1, x0 = 200, x1 = 200 + sd * len;
    var d = "M" + x0 + "," + y + " L" + (x1 - sd * r) + "," + y + " A" + r + "," + r + " 0 0 " + (sd > 0 ? 1 : 0) + " " + x1 + "," + (y + r) +
      " L" + x1 + "," + (y + h - r) + " A" + r + "," + r + " 0 0 " + (sd > 0 ? 1 : 0) + " " + (x1 - sd * r) + "," + (y + h) + " L" + x0 + "," + (y + h) + " Z";
    svg.appendChild(el("path", { d: d, fill: v > 0 ? c.over : c.base }));
  }
  svg.appendChild(el("line", { x1: 200, x2: 200, y1: 2, y2: 36, style: "stroke: var(--f-zero)", "stroke-width": 1.5 }));
  [-1, 1].forEach(function (sd) {
    // Each side's end mark and its label wear that side's colour, so both of the profile's colours are always on screen.
    var side = sd < 0 ? c.base : c.over;
    // Ten marks on each side, from the 0 line out to the scale's end; the end mark a little taller.
    for (var k = 1; k <= 10; k++) {
      svg.appendChild(el("line", { x1: 200 + sd * half * k / 10, x2: 200 + sd * half * k / 10, y1: k === 10 ? 30 : 32, y2: 36, style: "stroke: " + (k === 10 ? side : "var(--f-ink)"), "stroke-width": 1 }));
    }
    var lab = el("text", { x: 200 + sd * half, y: 38 + size, "text-anchor": "middle", "font-family": "JetBrains Mono, monospace", "font-size": size, style: "fill: " + side });
    lab.textContent = (sd < 0 ? "−" : "+") + Math.round(fig.end / 60) + "h"; svg.appendChild(lab);
  });
}
function drawWheel() {
  CEILING = monthCeiling();
  var who = prof(pick && !pick.el.hidden && pick.owner ? pick.owner : onScreen), c = resolved("wheel"), bg = panelBg();
  var top = Math.min(shown.used, 2 * CEILING);
  paintWheel($("wheelSvg"), {
    used: shown.used, ceiling: CEILING, c: c, fadedBase: faded(c.base, bg), fadedOver: faded(c.over, bg),
    runs: who.balance ? [{ from: 0, to: top, lit: true }] : wheelRuns(who.id, top),
    back: peekAmt, number: shown.used > CEILING && !peekTo ? c.over : c.base, of: true
  });
  $("trendNum").textContent = hm(ceilingTrend());
  $("payNum").textContent = "≈ " + Math.round(shown.pay * (payTax.before ? 1 : 1 - payTax.pct / 100)).toLocaleString("sv-SE") + " €";
}
// The ceiling wheel alone, for the dashboard and the report. fig: used and ceiling, c its colours and the faded ones,
// runs the hours in the order worked, back how far the over lap is wound back (0 to 1), number the number's colour,
// of, whether "AV 42:00 H" stands under it, and for the report edge, its white lines' width.
function paintWheel(svg, fig) {
  var CEILING = fig.ceiling, c = fig.c, runs = fig.runs, fadedBase = fig.fadedBase, fadedOver = fig.fadedOver;
  var r = WHEEL.r, w = WHEEL.w, circ = 2 * Math.PI * r; clear(svg);
  var g = el("g", { transform: "rotate(-90 100 100)" });
  // The ring is a timeline: every piece stays where it was worked. The wheel's profile's pieces are lit, the
  // others' faded; past the ceiling the same order goes on in the over lap. The balance profile's grey wheel is
  // not sliced.
  var top = Math.min(fig.used, 2 * CEILING), lapEnd = Math.min(top, CEILING), overEnd = Math.max(top - CEILING, 0);
  // While the pointer is on the wheel the over lap winds back to 12 o'clock, showing the first lap whole.
  overEnd *= 1 - fig.back;
  // What shows at each place round the ring, as pieces that do not overlap: the over lap, then what is left of the
  // first lap, then the unused part. Nothing lies under another colour, so no colour shows along another's rim.
  var segs = [];
  function seg(from, to, colour) {
    var last = segs[segs.length - 1];
    if (to <= from) return;
    if (last && last.colour === colour) last.to = to; else segs.push({ from: from, to: to, colour: colour });
  }
  runs.forEach(function (n) { seg(Math.max(n.from, CEILING) - CEILING, Math.min(n.to - CEILING, overEnd), n.lit ? c.over : fadedOver); });
  runs.forEach(function (n) { seg(Math.max(n.from, overEnd), Math.min(n.to, CEILING), n.lit ? c.base : fadedBase); });
  seg(lapEnd, CEILING, c.dim);
  if (segs.length === 1) g.appendChild(el("circle", { cx: 100, cy: 100, r: r, fill: "none", stroke: segs[0].colour, "stroke-width": w }));
  // Each piece starts a hair early, under the end of the one before it (the first under the last), so no gap shows where two meet.
  else segs.forEach(function (n) {
    var from = n.from - WHEEL.lap;
    g.appendChild(el("circle", { cx: 100, cy: 100, r: r, fill: "none", stroke: n.colour, "stroke-width": w, "stroke-dasharray": ((n.to - from) / CEILING * circ) + " " + circ, "stroke-dashoffset": -from / CEILING * circ }));
  });
  svg.appendChild(g);
  // The report's white lines: where the hours over start, at 12 o'clock, and where they end (there too after a lap)
  if (fig.edge && overEnd > 0) [0, overEnd / CEILING].forEach(function (at) {
    var turn = at * 2 * Math.PI, x = Math.sin(turn), y = -Math.cos(turn);
    svg.appendChild(el("line", { "class": "edge", x1: 100 + (r - w / 2) * x, y1: 100 + (r - w / 2) * y, x2: 100 + (r + w / 2) * x, y2: 100 + (r + w / 2) * y, stroke: "#fff", "stroke-width": fig.edge }));
  });
  for (var i = 0; i < 40; i++) { var a = i / 40 * 2 * Math.PI, r1 = 52, r2 = i % 10 === 0 ? 46 : 49; svg.appendChild(el("line", { x1: 100 + r1 * Math.sin(a), y1: 100 - r1 * Math.cos(a), x2: 100 + r2 * Math.sin(a), y2: 100 - r2 * Math.cos(a), style: "stroke: var(--f-tick)", "stroke-width": 1 })); }
  var t = el("text", { x: 100, y: fig.of ? 106 : 112, "text-anchor": "middle", style: "font-family: var(--display); font-stretch: var(--display-stretch); font-weight: var(--display-weight); font-size: var(--size-wheel)", fill: fig.number, class: "wheel-num" });
  t.textContent = hmPlain(fig.used); svg.appendChild(t);
  if (!fig.of) return;
  var s = el("text", { x: 100, y: 126, "text-anchor": "middle", "font-family": "JetBrains Mono, monospace", "font-size": 10, style: "fill: var(--f-ink)", "letter-spacing": "1.5" });
  s.textContent = "AV " + hmPlain(CEILING) + " H"; svg.appendChild(s);
}
// A colour faded: the same hue, with less strength and its lightness a little toward the background's.
function faded(hex, bgRgb) {
  var c = labToLch(rgbToOklab(hexToRgb(hex))), bgL = rgbToOklab(bgRgb)[0];
  return rgbToHex(lchToRgb([c[0] + (bgL - c[0]) * WHEEL.fadeL, c[1] * (1 - WHEEL.fadeC), c[2]]));
}
// The peek: 0 the wheel as it is, 1 the over lap wound all the way back.
var peekAmt = 0, peekTo = 0, peekRaf = 0;
function peek(on) {
  peekTo = on ? 1 : 0;
  if (still()) { peekAmt = peekTo; drawWheel(); return; }
  cancelAnimationFrame(peekRaf);
  var from = peekAmt, t0 = performance.now();
  (function step(now) {
    var t = Math.min(1, (now - t0) / WHEEL.peek), e = 1 - Math.pow(1 - t, 3);
    peekAmt = from + (peekTo - from) * e; drawWheel();
    if (t < 1) peekRaf = requestAnimationFrame(step);
  })(t0);
}
function drawFigures() { drawBar(); drawWheel(); }
// The peek starts only on the ring's band, not its corners or its middle, and only while there is a ring: a 0 ceiling
// draws none, so its number stays in the neon. While peeking, the number takes the base colour, the sample for the
// first lap that now shows whole.
$("wheelSvg").addEventListener("pointermove", function (e) {
  var b = this.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 200 - 100, y = (e.clientY - b.top) / b.height * 200 - 100;
  var on = CEILING > 0 && Math.abs(Math.hypot(x, y) - WHEEL.r) <= WHEEL.w / 2;
  if (on !== !!peekTo) peek(on);
});
$("wheelSvg").addEventListener("pointerleave", function () { if (peekTo) peek(false); });
// How many calendar days after its start an entry ends: 0 on the same day.
function daysLater(start, end) {
  var a = new Date(start.getFullYear(), start.getMonth(), start.getDate()), b = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round((b - a) / 86400000);
}
// The recent list keeps five rows: a running entry and the four newest, or the five newest
function drawEntries(fresh) { fillList($("entryList"), entries.slice(0, running ? 4 : 5), fresh); fillList($("allList"), entries, false, true); }
// "Visa alla" (months set) opens each month with a line naming it and its year; the recent list has none.
// A running entry heads both lists: its start alone, "--:--" for its length, all in its neon; it opens as any row.
function fillList(ol, list, fresh, months) {
  clear(ol); var lastMonth = null;
  if (running) { running.isRunning = true; list = [running].concat(list); }
  // A gap shows its "+" only with room for the smallest entry, EDIT_SNAP minutes; a smaller one is spaced as rows that
  // touch, with nothing to click. The always-shown "+" is the first gap with that room: over the newest finished row,
  // up to now, or further down (just after a stop, or below a running entry after a switch of profile, there is none)
  var room = EDIT_SNAP * MIN, topAt = -1;
  function upper(k) { return list[k - 1] ? +list[k - 1].start : Date.now(); }
  for (var k = 0; k < list.length && topAt < 0; k++) {
    if (list[k].isRunning) continue;
    if (upper(k) - +list[k].end >= room) topAt = k;
  }
  list.forEach(function (e, i) {
    var ym = e.start.getFullYear() * 12 + e.start.getMonth();
    if (months && ym !== lastMonth) {
      var ml = document.createElement("li"); ml.className = "month"; ml.textContent = MONTH_FULL[e.start.getMonth()] + " " + e.start.getFullYear();
      ol.appendChild(ml); lastMonth = ym;
    }
    // "Visa alla": a forgotten entry is written in the gap where it belongs, a "+" with a line growing out to both
    // sides. Over the newest finished row the "+" always shows, its line growing at once on hover; between rows both
    // show after --peek-delay. With something running, nothing goes above it: the always-shown "+" is the next gap
    // down. Rows that touch keep the same space between them, with nothing to click. A gap sits just above its row,
    // under the month's line when the row opens a month.
    if (months && !(i === 0 && e.isRunning)) {
      var newer = list[i - 1], gap = { a: +e.end, b: newer ? +newer.start : Date.now() };
      var top = i === topAt, open = gap.b - gap.a >= room;
      var ins = document.createElement("li"); ins.className = "ins" + (top ? " top" : "") + (open ? "" : " spacer");
      ins.innerHTML = '<span class="rule l"></span><span class="plus">+</span><span class="rule r"></span>';
      // The gap up to now is measured again when clicked, since now has moved on since the list was drawn
      if (open) ins.addEventListener("click", function () {
        markPicked(null); startNew(newer ? gap : { a: +e.end, b: Date.now() }, true);
      });
      ol.appendChild(ins);
    }
    var li = document.createElement("li"); if (fresh && i === 0) li.className = "new";
    var p = prof(e.profile);
    var cells = [DAY[e.start.getDay()] + " " + e.start.getDate(), e.isRunning ? clock(e.start) : clock(e.start) + "–" + clock(e.end), p.name.charAt(0).toUpperCase()];
    cells.forEach(function (txt) { var s = document.createElement("span"); s.textContent = txt; li.appendChild(s); });
    // An entry that ends on a later day says how many days later, small after its end time: "21:30–07:00 +1"
    var later = e.isRunning ? 0 : daysLater(e.start, e.end);
    if (later) { var up = document.createElement("sup"); up.className = "later"; up.textContent = "+" + later; li.children[1].appendChild(up); }
    // The letter in its profile's base colour, so each profile's rows are found at a glance
    li.children[2].style.color = p.colour;
    if (e.isRunning) { li.classList.add("live"); li.style.color = li.children[2].style.color = profColour(e.profile); }
    // The tags: its break, and [e] when it was not clicked but edited or written afterwards
    var tags = document.createElement("span"); tags.className = "tags";
    if (e.brk) { var tg = document.createElement("span"); tg.className = "tag"; tg.textContent = "paus " + lengthText(e.brk); tags.appendChild(tg); }
    if (e.how === "edited" || e.how === "hand") { var te = document.createElement("span"); te.className = "tag"; te.textContent = "e"; tags.appendChild(te); }
    li.appendChild(tags);
    var d = document.createElement("span"); d.className = "dur"; d.textContent = e.isRunning ? "--:--" : hmPlain(dur(e)); li.appendChild(d);
    if (!e.isRunning && dur(e) <= SHORT_MINS) d.classList.add("short");
    // A row opens the edit popup: alone from "Senaste", on top of the list from "Alla poster".
    li.tabIndex = 0; li.setAttribute("role", "button"); li.setAttribute("aria-label", "Öppna posten " + cells[0] + " " + cells[1]);
    li.addEventListener("click", function () { openEntry(e); });
    li.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); openEntry(e); } });
    if (months && e.reason) { var why = document.createElement("span"); why.className = "reason"; why.textContent = (e.how === "hand" ? "tillagd: " : e.how === "edited" ? "ändrad: " : "") + e.reason; li.appendChild(why); }
    li._entry = e;
    ol.appendChild(li);
  });
}

// ---- Motion: numbers count to their new value ----
function tweenTo(target) {
  var from = { balance: shown.balance, used: shown.used, pay: shown.pay }, t0 = performance.now(), D = still() ? 0 : 900;
  function frame(now) {
    var k = D ? Math.min(1, (now - t0) / D) : 1, e = 1 - Math.pow(1 - k, 3);
    for (var key in target) shown[key] = from[key] + (target[key] - from[key]) * e;
    drawFigures();
    if (k < 1) requestAnimationFrame(frame); else { for (var key2 in target) shown[key2] = target[key2]; drawFigures(); }
  }
  requestAnimationFrame(frame);
}

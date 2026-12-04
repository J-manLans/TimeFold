// The edit popup: the entry line, gaps, joins, the break, the pill, the pickers and the reasons.
"use strict";

// ---- The entry line ("Editing an entry on its line", "Two entries join by docking") ----
// A dragged handle snaps to EDIT_SNAP minutes of the clock; a clicked one grows into a pill whose − and + step one
// minute. A dragged handle follows the pointer past the view's ends too, and the view never changes during it. Let
// go, it always eases to fit what is being edited to EDIT_FILL of its width, centred. The scale under it shows at
// most EDIT_TICKS labels, in the smallest unit that fits: minutes, hours, days, weeks, months, then years. A
// forgotten entry starts EDIT_NEW minutes.
var EDIT_SNAP = 5, MIN = 60000, EDIT_FILL = 0.65, EDIT_TICKS = 8, EDIT_NEW = 30;
var ADD_WRAP = 2;   // the times line taller than this many font sizes has wrapped: "Lägg till paus" becomes "+ paus"
// The pill wears the neon of the profile in colour; its − and + are black, turning white when black on that neon falls
// below PILL_INK_MIN contrast (WCAG: luminance from linear RGB, then (lighter + 0.05) / (darker + 0.05)). At 4.5,
// white is then always at least about 4.6:1, so the signs always read.
var PILL_INK_MIN = 4.5;
function luminance(hex) {
  return hexToRgb(hex).map(function (c) { return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); })
    .reduce(function (sum, c, i) { return sum + c * [0.2126, 0.7152, 0.0722][i]; }, 0);
}
function pillInk(neon) { return (luminance(neon) + 0.05) / 0.05 >= PILL_INK_MIN ? "#000" : "#fff"; }
var STEP_DELAY = 400, STEP_FASTEST = 30, STEP_SPEEDUP = 0.85;   // a held − or +: the wait before it repeats, and how it speeds up
var REASONS = ["Glömde stämpla in", "Glömde stämpla ut", "Fel profil", "Ärende", "Glömd paus", "Glömd post"];
// The picker learns: an "Annan orsak" text written three times joins the list. Texts are matched lowercased, without
// punctuation or extra spaces. A reason removed from the list is remembered, so it is never learned again.
// Sketch only: "Hämtade nycklar hos rektorn" has been written twice, so a third time adds it.
var OTHER_COUNTS = { "hämtade nycklar hos rektorn": 2 }, FORGOTTEN = [], LEARN_AT = 3;
function normReason(t) { return t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim(); }
function reasonTaken(t, except) { var k = normReason(t); return REASONS.some(function (x) { return x !== except && normReason(x) === k; }); }
function learnReason(t) {
  var k = normReason(t);
  if (!k || reasonTaken(t, null) || FORGOTTEN.indexOf(k) !== -1) return;
  OTHER_COUNTS[k] = (OTHER_COUNTS[k] || 0) + 1;
  if (OTHER_COUNTS[k] >= LEARN_AT) { var v = t.trim(); REASONS.push(v.charAt(0).toUpperCase() + v.slice(1)); }
}
var ed = null;
// A running entry is edited at its start and profile only: its end is now, the now-line, with no handle; saved, it
// runs on from its new start
// The running entry as the line sees it, stopping at now, for any edit but its own: a wall, touched freely by another
// profile; one of its own profile is never touched, its handles and placement stopping at the last EDIT_SNAP mark  // before it, and its profile, while the entry touches it, greyed in the picker with RUNNING_WORD after its name
// ("A running entry is edited at its start")
var RUNNING_WORD = " · pågår";   // after the name of a profile the picker blocks because it is running
function liveSpan(now) {
  return running ? { start: running.start, end: new Date(now), profile: running.profile, brk: running.brk || 0, isRunning: true } : null;
}
// Every entry the line has as walls and neighbours: the stopped ones and the running one
function lineEntries() { return ed && ed.live ? entries.concat([ed.live]) : entries; }
function startEdit(e, stacked) {
  // Now is read once, as the edit opens: the now-line, the running entry's end and the last wall hold still while it is open
  var now = Date.now(), s0 = +e.start, e0 = e.isRunning ? now : +e.end, prev = null, next = null, live = e.isRunning ? null : liveSpan(now);
  entries.concat(live ? [live] : []).forEach(function (x) {
    if (x === e) return;
    if (+x.end <= s0 && (!prev || +x.end > +prev.end)) prev = x;
    if (+x.start >= e0 && (!next || +x.start < +next.start)) next = x;
  });
  var w0 = Math.max(e0 - s0, MIN) / EDIT_FILL;   // an entry of no length is fitted as one of a minute
  ed = { e: e, live: live, s: s0, en: e0, o1: s0, o2: e0, profile: e.profile, mode: "shorten", prev: prev, next: next,
         view: { a: (s0 + e0) / 2 - w0 / 2, b: (s0 + e0) / 2 + w0 / 2 }, pill: null, joinsL: [], joinsR: [], reason: null, other: "", del: false, brk: null, split: null, brkEditing: false, mid: null, refused: false };
  ed.running = !!e.isRunning; ed.now = now;
  openEditUi(stacked);
}
// ---- A forgotten entry, written by hand ----
// Opened on a gap in "Visa alla" (the "+" over the newest row: from it to now). The line shows the gap fitted, its
// neighbours hatched; the first click in free time drops an EDIT_NEW-minute entry centred on it, sliding away from a
// wall it meets so it keeps its length, and filling the free time exactly when that is shorter; from then on it is
// edited as any entry. Touching a neighbour of its profile it takes it in at once, as a let go does: its own stretch
// green, its handle at the neighbour's far end. Before a running entry of its profile it stops short of touching. It
// starts on the active profile; it is saved marked written by hand.
function startNew(gap, stacked) {
  var now = Date.now(), e = { start: null, end: null, profile: onScreen, brk: 0, how: "hand" }, prev = null, next = null, live = liveSpan(now);
  entries.concat(live ? [live] : []).forEach(function (x) {
    if (+x.end <= gap.a && (!prev || +x.end > +prev.end)) prev = x;
    if (+x.start >= gap.b && (!next || +x.start < +next.start)) next = x;
  });
  var w0 = (gap.b - gap.a) / EDIT_FILL, c = (gap.a + gap.b) / 2;
  ed = { e: e, live: live, isNew: true, placing: true, s: gap.a, en: gap.a, o1: gap.a, o2: gap.a, profile: e.profile, mode: "shorten", prev: prev, next: next,
         view: { a: c - w0 / 2, b: c + w0 / 2 }, pill: null, joinsL: [], joinsR: [], reason: null, other: "", del: false, brk: null, split: null, brkEditing: false, mid: null, refused: false, now: now };
  openEditUi(stacked);
}
function placeNew(t) {
  if (lineEntries().some(function (x) { return +x.start < t && +x.end > t; })) return;
  var lo = -Infinity, hi = ed.now;
  lineEntries().forEach(function (x) { if (+x.end <= t) lo = Math.max(lo, +x.end); if (+x.start >= t) hi = Math.min(hi, wallAt(x)); });
  var len = EDIT_NEW * MIN, s0 = snapT(t - len / 2), e0 = s0 + len;
  // Slid away from a wall it meets; with less free time than its length, it fills the free time
  if (s0 < lo) { s0 = lo; e0 = lo + len; }
  if (e0 > hi) { e0 = hi; s0 = Math.max(lo, hi - len); }
  if (e0 - s0 < EDIT_SNAP * MIN) return;
  ed.s = ed.o1 = s0; ed.en = ed.o2 = e0; ed.placing = false;
  ed.prev = null; ed.next = null;
  lineEntries().forEach(function (x) {
    if (+x.end <= s0 && (!ed.prev || +x.end > +ed.prev.end)) ed.prev = x;
    if (+x.start >= e0 && (!ed.next || +x.start < +ed.next.start)) ed.next = x;
  });
  absorbDocked();
  settleView();
}
// Opening an edit puts the undo out, whether the edit is saved or not ("The last click can be undone for a few seconds")
function openEditUi(stacked) {
  clearUndo();
  var e = ed.e, day = ed.isNew ? new Date(ed.view.b) : e.start;
  var sel = $("edProfList"); clear(sel);
  profiles.forEach(function (q) {
    if (q.archived && q.id !== e.profile) return;
    var b = document.createElement("button"); b.type = "button"; b.dataset.v = q.id; b.textContent = q.name;
    b.addEventListener("click", function () { profOpen(false); pickProfile(this.dataset.v); });
    sel.appendChild(b);
  });
  profOpen(false);
  $("edDay").textContent = DAYS_LONG[day.getDay()] + " " + day.getDate() + " " + MONTH_FULL[day.getMonth()];
  // Nothing to remove on an entry not yet written
  $("edDel").hidden = !!ed.isNew || !!ed.running;
  listOpen(false); showReason(); disarmDel();
  var pop = $("edPop"); pop.classList.toggle("stacked", !!stacked); pop.classList.remove("peek"); pop.hidden = false;
  drawEdit();
}
// ---- The scale under the line ----
// The smallest unit and step whose labels number at most EDIT_TICKS across the view: minutes, hours (midnight naming its day),
// days, weeks (Mondays), months (January naming its year), years.
var TICK_MON = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
function isoWeek(d) {
  var t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3 - (d.getDay() + 6) % 7);
  var jan4 = new Date(t.getFullYear(), 0, 4);
  return 1 + Math.round(((t - jan4) / 86400000 - 3 + (jan4.getDay() + 6) % 7) / 7);
}
function tickMarks(a, b) {
  var H = 3600000, D = 24 * H, units = [["n", 5], ["n", 10], ["n", 15], ["n", 30], ["h", 1], ["h", 2], ["h", 3], ["h", 6], ["h", 12], ["d", 1], ["d", 2], ["w", 1],
    ["m", 1], ["m", 3], ["m", 6], ["y", 1], ["y", 2], ["y", 5], ["y", 10]];
  var len = { n: MIN, h: H, d: D, w: 7 * D, m: 30.44 * D, y: 365.25 * D };
  var u = units.filter(function (x) { return (b - a) / (len[x[0]] * x[1]) <= EDIT_TICKS; })[0];
  for (var n = 20; !u; n *= 2) if ((b - a) / (len.y * n) <= EDIT_TICKS) u = ["y", n];
  var kind = u[0], step = u[1], out = [], t = new Date(a);
  if (kind === "n") t.setSeconds(0, 0); else if (kind === "h") t.setMinutes(0, 0, 0); else t.setHours(0, 0, 0, 0);
  if (kind === "m" || kind === "y") t.setDate(1);
  if (kind === "y") t.setMonth(0);
  if (kind === "w") t.setDate(t.getDate() - (t.getDay() + 6) % 7);
  for (var i = 0; +t <= b && i < 500; i++) {
    var keep = +t >= a && (kind === "n" ? t.getMinutes() % step === 0 : kind === "h" ? t.getHours() % step === 0 : kind === "d" ? Math.round(+t / D) % step === 0 :
      kind === "m" ? t.getMonth() % step === 0 : kind === "y" ? t.getFullYear() % step === 0 : true);
    if (keep) out.push({ t: +t, label: kind === "n" ? (t.getHours() === 0 && t.getMinutes() === 0 ? DAY[t.getDay()] : clock(t)) : kind === "h" ? (t.getHours() === 0 ? DAY[t.getDay()] : String(t.getHours()).padStart(2, "0"))
      : kind === "d" ? DAY[t.getDay()] + " " + t.getDate() : kind === "w" ? "v. " + isoWeek(t)
      : kind === "m" ? (t.getMonth() === 0 ? String(t.getFullYear()) : TICK_MON[t.getMonth()]) : String(t.getFullYear()) });
    if (kind === "n") t.setMinutes(t.getMinutes() + 1); else if (kind === "h") t.setHours(t.getHours() + 1); else if (kind === "d") t.setDate(t.getDate() + 1);
    else if (kind === "w") t.setDate(t.getDate() + 7); else if (kind === "m") t.setMonth(t.getMonth() + 1); else t.setFullYear(t.getFullYear() + 1);
  }
  return out;
}
// What is being edited: the entry as it was and as it is becoming
// The original stays in view while the entry still overlaps it, so a shortening shows where it started; once the
// entry has left it altogether, or never had one, the view fits the entry alone
function edSpan() {
  var overlaps = !ed.isNew && ed.s < ed.o2 && ed.en > ed.o1;
  return overlaps ? { a: Math.min(ed.s, ed.o1), b: Math.max(ed.en, ed.o2) } : { a: ed.s, b: ed.en };
}
// The view fitted to it, centred, filling EDIT_FILL of the line
function fittedView() {
  var sp = edSpan(), w = Math.max(sp.b - sp.a, MIN) / EDIT_FILL, c = (sp.a + sp.b) / 2;
  return { a: c - w / 2, b: c + w / 2 };
}
// After a drag or a step: the view refits, eased over --speed-ui (at once in Stilla), so the line always looks the same
var settleRun = 0;
function settleView() {
  var from = { a: ed.view.a, b: ed.view.b }, to = fittedView(), run = ++settleRun;
  var ms = still() ? 0 : parseFloat(getComputedStyle(app).getPropertyValue("--speed-ui")) * 1000 || 200;
  if (!ms) { ed.view = to; drawEdit(); return; }
  var t0 = performance.now();
  (function frame(now) {
    if (!ed || run !== settleRun) return;
    var k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
    ed.view = { a: from.a + (to.a - from.a) * e, b: from.b + (to.b - from.b) * e }; drawEdit();
    if (k < 1) requestAnimationFrame(frame);
  })(t0);
}
function closeEdit() { ed = null; clearTimeout(peekT); $("edPop").classList.remove("peek"); $("edPop").hidden = true; }

// ---- Peeking at the list behind the edit popup ----
// The pointer resting on the "Alla poster" card, outside the edit, fades the edit after PEEK_DELAY ms; the scrim around
// the card is no peek, so the way out of the window never fades it; never mid-drag, since a
// dragged handle keeps the pointer on the line. A click outside the edit cancels it, as Esc does and as any popup
// closes; it counts only when the press began outside too, so a press inside let go outside closes nothing.
var PEEK_DELAY = (parseFloat(getComputedStyle(app).getPropertyValue("--peek-delay")) || 0.25) * 1000, peekT = null;
$("edPop").addEventListener("pointermove", function (ev) {
  var pop = this, card = $("allPop").querySelector(".card").getBoundingClientRect();
  var onCard = ev.clientX >= card.left && ev.clientX <= card.right && ev.clientY >= card.top && ev.clientY <= card.bottom;
  var behind = ev.target === pop && pop.classList.contains("stacked") && onCard;
  if (!behind) { clearTimeout(peekT); peekT = null; pop.classList.remove("peek"); return; }
  if (pop.classList.contains("peek") || peekT) return;
  peekT = setTimeout(function () { peekT = null; pop.classList.add("peek"); }, still() ? 0 : PEEK_DELAY);
});
$("edPop").addEventListener("pointerleave", function () { clearTimeout(peekT); peekT = null; this.classList.remove("peek"); });
var pressedBehind = false;
$("edPop").addEventListener("pointerdown", function (ev) {
  pressedBehind = ev.target === this;
  if (!$("edDel").contains(ev.target)) disarmDel();
  if (ed && ed.pill && !ev.target.closest(".ed-handle")) closePill();
});
$("edPop").addEventListener("click", function (ev) {
  if (ev.target === this && pressedBehind && ed) { closeEdit(); markPicked(null); }
  pressedBehind = false;
});

function edLo() { return ed.prev ? +ed.prev.end : -Infinity; }
function edHi() { return ed.next ? wallAt(ed.next) : ed.now; }
// Where a later entry stops the edit: its start, or for a running entry of the edit's profile the last EDIT_SNAP
// mark before it, so 07:00 with it running since 07:03 and 06:55 with it running since 07:00
function wallAt(x) { return x.isRunning && x.profile === ed.profile ? snapT(+x.start - 1, "down") : +x.start; }
// Whether the entry, as it stands, touches the running entry: its profile then cannot be picked
function touchesLive() {
  if (!ed.live || ed.placing) return false;
  var res = edResult(); return res.length > 0 && res[res.length - 1].b === +ed.live.start;
}
function snapT(t, way) {
  var q = EDIT_SNAP * MIN, off = new Date(t).getTimezoneOffset() * MIN, round = way === "up" ? Math.ceil : way === "down" ? Math.floor : Math.round;
  return round((t - off) / q) * q + off;
}
function inward() { return ed.s > ed.o1 && ed.en < ed.o2; }
// A gap filled by another profile may reach the entry's edges and go on past them, as any handle, to the next entry
// or now: the new entry then takes that end, the part of the entry's own on that side goes, and time past the old
// edge is added
function filling() { return !!ed.mid && ed.mode === "gap"; }
// Once made, a gap holds until it is left on purpose: a click on it, its edges let go together, or an edge let go
// at the entry's end. Its edges stay inside the entry, so a drag alone never turns it into a shortening.
function gapHolds() { return ed.mode === "gap" && ed.s >= ed.o1 && ed.en <= ed.o2 && !(ed.s === ed.o1 && ed.en === ed.o2); }
function divided() { return gapHolds() || filling(); }
function docked() {
  if (ed.mid || ed.placing) return { l: false, r: false };
  return { l: !!ed.prev && ed.s === +ed.prev.end && ed.prev.profile === ed.profile,
           r: !!ed.next && ed.en === +ed.next.start && ed.next.profile === ed.profile };
}
// A gap whose edges are its own to drag: not filled by another profile, which is a new entry with its own length
function gapOpen() { return ed.mode === "gap" && !ed.mid; }
// What the entry becomes: one or two stretches, joined with a docked neighbour. Divided, each part knows its side
// (0 before the gap, 1 after), so its break follows it even when the other part is gone. A gap whose edges meet
// shows as the whole entry.
function edResult() {
  if (gapOpen() && gapHolds() && ed.s === ed.en) return [{ a: ed.o1, b: ed.o2 }];
  var parts = divided() ? [{ a: ed.o1, b: ed.s, side: 0 }, { a: ed.en, b: ed.o2, side: 1 }].filter(function (r) { return r.b > r.a; }) : [{ a: ed.s, b: ed.en }];
  var d = docked();
  if (d.l && parts.length) parts[0].a = +ed.prev.start;
  if (d.r) parts[parts.length - 1].b = +ed.next.end;
  return parts;
}
// Kept, added (green) and taken away (red) stretches, against the entry as it was.
function edSegments() {
  var o1 = ed.o1, o2 = ed.o2, s = ed.s, e = ed.en, out = [];
  function seg(a, b, k) { if (b > a) out.push({ a: a, b: b, k: k }); }
  if (filling()) {
    seg(o1, s, "keep"); seg(Math.max(s, o1), Math.min(e, o2), "cut"); seg(e, o2, "keep"); seg(s, o1, "add"); seg(o2, e, "add");
    return out;
  }
  if (inward() || gapHolds()) {
    if (ed.mode === "gap") { seg(o1, s, "keep"); seg(s, e, "cut"); seg(e, o2, "keep"); }
    else { seg(o1, s, "cut"); seg(s, e, "keep"); seg(e, o2, "cut"); }
    return out;
  }
  var ka = Math.max(o1, s), kb = Math.min(o2, e);
  if (kb > ka) { seg(ka, kb, "keep"); seg(s, o1, "add"); seg(o2, e, "add"); seg(o1, s, "cut"); seg(e, o2, "cut"); }
  else { seg(o1, o2, "cut"); seg(s, e, "add"); }
  // A new entry docked to or joined with a neighbour of its profile is time added to it: its own stretch is green.
  // Alone it has no original, so nothing of it shows as added
  var dn = docked();
  if (ed.isNew && (dn.l || dn.r || ed.joinsL.length || ed.joinsR.length))
    out = out.map(function (g) { return g.k === "keep" && g.a >= o1 && g.b <= o2 ? { a: g.a, b: g.b, k: "add" } : g; });
  // A joined neighbour's own time is kept, not added; only the stretch dragged across to reach it is green
  ed.joinsL.concat(ed.joinsR).forEach(function (j) {
    var x = Math.max(+j.start, s), y = Math.min(+j.end, e);
    out = out.reduce(function (acc, g) {
      if (g.k !== "add" || g.b <= x || g.a >= y) { acc.push(g); return acc; }
      if (g.a < x) acc.push({ a: g.a, b: x, k: "add" });
      if (g.b > y) acc.push({ a: y, b: g.b, k: "add" });
      return acc;
    }, []);
    seg(x, y, "keep"); seg(+j.start, Math.min(x, +j.end), "cut"); seg(Math.max(y, +j.start), +j.end, "cut");
  });
  return out;
}
// Let go docked to a neighbour of the same profile: the two are one entry from then on, the handle at its far end
// and the view fitted to it all. Each side keeps its joined neighbours in order, the nearest first, so a handle
// dragged back lets them go one by one, outermost first, and the other handle walking over lets them go nearest first.
function joined(x) { return ed.joinsL.indexOf(x) !== -1 || ed.joinsR.indexOf(x) !== -1; }
// Let go, or stepped, onto the edge of a neighbour of its own profile, the entry takes it in, whichever way the handle
// was moving: entries of the same profile that touch are one. Dragging the handle back past the neighbour's edge
// lets it go again.
function absorbDocked() {
  // Docked back on its original, the entry takes its original time back, as any join does
  if (!ed.isNew && ed.s === ed.o2) { ed.s = ed.o1; return; }
  if (!ed.isNew && ed.en === ed.o1) { ed.en = ed.o2; return; }
  var d = docked();
  if (d.l) {
    ed.joinsL.push(ed.prev); ed.s = +ed.prev.start;
    ed.prev = lineEntries().filter(function (x) { return x !== ed.e && !joined(x) && +x.end <= ed.s; }).sort(function (x, y) { return y.end - x.end; })[0] || null;
  }
  if (d.r) {
    ed.joinsR.push(ed.next); ed.en = +ed.next.end;
    ed.next = lineEntries().filter(function (x) { return x !== ed.e && !joined(x) && +x.start >= ed.en; }).sort(function (x, y) { return x.start - y.start; })[0] || null;
  }
}
// Dragged or stepped back to a joined neighbour's end or past it, the join undoes itself: the neighbour is whole
// again, a wall, so a neighbour is never trimmed away to nothing; let go on its edge, it is taken in again. The other
// handle passing over all of a joined neighbour lets it go whole too, nearest first, and the entry walks on past it.
function releaseJoins() {
  var jl = ed.joinsL, jr = ed.joinsR;
  while (jl.length && ed.s >= +jl[jl.length - 1].end) { ed.prev = jl.pop(); ed.s = Math.max(ed.s, +ed.prev.end); }
  while (jr.length && ed.en <= +jr[jr.length - 1].start) { ed.next = jr.pop(); ed.en = Math.min(ed.en, +ed.next.start); }
  while (jr.length && ed.s >= +jr[0].end) ed.prev = jr.shift();
  while (jl.length && ed.en <= +jl[0].start) ed.next = jl.shift();
}
// ---- The break in the edit ----
// The break the result carries: the entry's own, plus a docked neighbour's when they join, unless set with the tag.
// Divided, the break is split at the click that makes the gap: whole on the larger part if it fits there; if not, it
// fills the larger part and the rest goes to the other (ed.split.b, one length per side). Until a tag is set, the
// split is the app's: a drag leaves the break where it fits and spills only the overflow to the other part, so
// dragged back, it returns; the wall is the two parts together. A tag kept sets both parts where they stand
// (ed.split.set): nothing spills, and each part is its own wall.
function edBreak() {
  if (ed.split) return ed.split.b[0] + ed.split.b[1];
  if (ed.brk !== null) return ed.brk;
  var d = docked(); return (ed.e.brk || 0) + (d.l ? ed.prev.brk || 0 : 0) + (d.r ? ed.next.brk || 0 : 0)
    + ed.joinsL.concat(ed.joinsR).reduce(function (sum, x) { return sum + (x.brk || 0); }, 0);
}
function partMins(r) { return Math.round((r.b - r.a) / MIN); }
// The minutes each side of the gap keeps, 0 for a side the filled middle has taken
function sideLens() { return [Math.max(0, Math.round((ed.s - ed.o1) / MIN)), Math.max(0, Math.round((ed.o2 - ed.en) / MIN))]; }
function splitShares() {
  var lens = sideLens(), b = ed.split.b.slice();
  if (ed.split.set) return b;
  if (b[0] > lens[0]) { b[1] += b[0] - lens[0]; b[0] = lens[0]; }
  if (b[1] > lens[1]) { b[0] += b[1] - lens[1]; b[1] = lens[1]; }
  return b;
}
function edShares(parts) {
  if (ed.split && parts.length && parts[0].side !== undefined) { var sh = splitShares(); return parts.map(function (r) { return sh[r.side]; }); }
  return parts.map(function (r, i) { return i === 0 ? edBreak() : 0; });
}
function newSplit() {
  var total = edBreak(), lens = sideLens(), big = lens[0] >= lens[1] ? 0 : 1, b = [0, 0];
  b[big] = Math.min(total, lens[big]); b[1 - big] = total - b[big];
  return { b: b, set: false };
}
// The split folds back into one break, the parts' sum, when the gap goes: a click on it, its edges meeting, or a
// handle no longer inward
function foldSplit() {
  if (!ed.split) return;
  var sum = ed.split.b[0] + ed.split.b[1]; ed.split = null; ed.brk = null;
  if (sum !== edBreak()) ed.brk = sum;
}
function edKept() { return edResult().reduce(function (sum, r) { return sum + partMins(r); }, 0); }
function edFits() {
  if (!ed.split || !divided()) return edKept() >= edBreak();
  var lens = sideLens(), b = ed.split.b;
  return ed.split.set ? b[0] <= lens[0] && b[1] <= lens[1] : b[0] + b[1] <= lens[0] + lens[1];
}
function edChanged() { if (ed.isNew) return !ed.placing; return ed.s !== ed.o1 || ed.en !== ed.o2 || ed.profile !== ed.e.profile || (ed.brk !== null && ed.brk !== (ed.e.brk || 0)) || !!ed.mid; }
function edReasonOk() { return ed.reason && (ed.reason !== "other" || ed.other.trim() !== ""); }
function drawEdit() {
  // A new entry has no original: what it was is always what it is, so it fits alone at EDIT_FILL wherever it is walked
  // and shows no time added or taken away
  // Joined, its own time runs between the nearest joined neighbours, so what it took in reads as any join's
  if (ed.isNew && !ed.placing) { ed.o1 = ed.joinsL.length ? +ed.joinsL[0].end : ed.s; ed.o2 = ed.joinsR.length ? +ed.joinsR[0].start : ed.en; }
  // Another profile fills only a gap: once the handles no longer make one, the entry is its own profile again
  if (ed.mid && !filling()) ed.mid = null;
  // A gap lives only while both handles are inward, or while another profile fills it; otherwise the default,
  // shortening, comes back, so an old gap never returns unasked
  if (!inward() && !filling() && !gapHolds()) { ed.mode = "shorten"; foldSplit(); }
  ed.running = !!ed.e.isRunning;    // The running entry's profile, while the entry touches it: greyed, its name saying why
  var touching = touchesLive();
  // The picker shows what is in colour, its line greyed in the list as the chosen reason's is
  var shown = ed.mid || ed.profile;
  setPick($("edProf"), Array.prototype.map.call($("edProfList").children, function (b) { return prof(b.dataset.v).name; }), prof(shown).name);
  $("edProfList").querySelectorAll("button").forEach(function (o) {
    var v = o.dataset.v, off = touching && v === ed.live.profile && v !== ed.profile;
    o.disabled = off || v === shown; o.textContent = prof(v).name + (off ? RUNNING_WORD : "");
  });
  var line = $("edLine"); clear(line);
  var a = ed.view.a, b = ed.view.b, pct = function (t) { return ((t - a) / (b - a) * 100) + "%"; };
  // Entries run on past the view's ends at the line's scale, out to the card's edges where the lane cuts them; drawn
  // only as far as a line's width past each end (ca, cb), well beyond the card
  var ca = a - (b - a), cb = b + (b - a);
  var p = prof(ed.profile); line.style.setProperty("--p", p.colour);
  tickMarks(a, b).forEach(function (m) {
    var tk = document.createElement("span"); tk.className = "ed-tick"; tk.style.left = pct(m.t); tk.textContent = m.label; line.appendChild(tk);
  });
  var d = docked();
  lineEntries().forEach(function (x) {
    if (x === ed.e || joined(x) || +x.end < ca || +x.start > cb) return;
    var o = document.createElement("div"); o.className = "ed-other";
    if (x.profile === ed.profile) { o.classList.add("same"); o.style.setProperty("--p", prof(x.profile).colour); }
    if ((d.l && x === ed.prev) || (d.r && x === ed.next)) o.classList.add("dock");
    if (+x.end >= ed.now) o.classList.add("at-now");
    o.style.left = pct(Math.max(+x.start, ca)); o.style.width = "calc(" + pct(Math.min(+x.end, cb)) + " - " + pct(Math.max(+x.start, ca)) + ")";
    line.appendChild(o);
  });
  // Where a joined neighbour meets the entry with no gap between, a thin line shows it, the point past which a drag
  // back undoes the join
  // Each meeting point along a chain of joins, the entry's own edge then each neighbour's in turn
  function meet(t) { if (t <= ca || t >= cb) return; var jm = document.createElement("div"); jm.className = "ed-join"; jm.style.left = pct(t); line.appendChild(jm); }
  ed.joinsL.forEach(function (j, i) { if (+j.end === (i ? +ed.joinsL[i - 1].start : ed.o1)) meet(+j.end); });
  ed.joinsR.forEach(function (j, i) { if (+j.start === (i ? +ed.joinsR[i - 1].end : ed.o2)) meet(+j.start); });
  var now = ed.now;
  if (now > ca && now < cb) { var n = document.createElement("div"); n.className = "ed-now"; n.style.left = pct(now); line.appendChild(n); }
  if (ed.placing) {
    $("edTimes").innerHTML = '<span class="ed-hint">Klicka där posten ska ligga</span>';
    $("edSave").disabled = true;
    return;
  }
  if (ed.isNew) { var dd = new Date(ed.s); $("edDay").textContent = DAYS_LONG[dd.getDay()] + " " + dd.getDate() + " " + MONTH_FULL[dd.getMonth()]; }
  var inw = inward() || filling() || gapHolds(), mid = filling() && ed.mid;
  if (mid) line.style.setProperty("--pm", prof(ed.mid).colour);
  edSegments().forEach(function (g) {
    var k = g.k, middle = inw && g.a === ed.s && g.b === ed.en;
    // Filled, the taken middle wears the new profile, time past the old edges stays green, the parts go grey
    if (mid) k = k === "cut" ? "mid" : k === "keep" ? "grey" : k;
    // Only red can be clicked: a filled middle is a new entry, not a gap
    // Cut where other entries are cut
    var ga = Math.max(g.a, ca), gb = Math.min(g.b, cb);
    if (gb <= ga) return;
    var el2 = document.createElement("div"); el2.className = "ed-seg " + k + (middle && !mid ? " pick" : "");
    if (g.b >= ed.now) el2.classList.add("at-now");
    // The original, docked onto by an entry moved clear of it, is outlined as any docked neighbour
    if (k === "cut" && g.a === ed.o1 && g.b === ed.o2 && ed.dragK && (ed.s === ed.o2 || ed.en === ed.o1)) el2.classList.add("dock");
    el2.style.left = pct(ga); el2.style.width = "calc(" + pct(gb) + " - " + pct(ga) + ")";
    if (k === "keep") el2.dataset.k = "bar";
    line.appendChild(el2);
  });
  // About to leave the gap: its edges meeting, or an edge at the entry's end. The part not dragged is outlined in the
  // base colour, as a docked neighbour is outlined in the colour of the stretch reaching it, green
  if (ed.dragK && gapOpen() && gapHolds() && (ed.s === ed.en || ed.s === ed.o1 || ed.en === ed.o2)) {
    var ka = ed.dragK === "a" ? ed.en : ed.o1, kb = ed.dragK === "a" ? ed.o2 : ed.s;
    var la = Math.max(ka, ca), lb = Math.min(kb, cb);
    if (lb > la) { var cl = document.createElement("div"); cl.className = "ed-close"; cl.style.left = pct(la); cl.style.width = "calc(" + pct(lb) + " - " + pct(la) + ")"; line.appendChild(cl); }
  }
  [["a", ed.s], ["b", ed.en]].forEach(function (h) {
    if (ed.running && h[0] === "b") return;
    // Every handle wears the neon of the profile in colour, as the colour picker's knob wears its neon
    var hd = document.createElement("div"); hd.className = "ed-handle"; hd.dataset.k = h[0]; hd.style.left = pct(h[1]); line.appendChild(hd);
    var neon = profPair(prof(ed.mid || ed.profile)).over;
    hd.style.background = neon; hd.style.setProperty("--pm-ink", pillInk(neon));
    if (ed.pillShrink === h[0] && !still()) { hd.classList.add("pill"); void hd.offsetWidth; hd.classList.add("shut"); }
    if (ed.pill === h[0]) {
      hd.classList.add("pill");
      [["−", -1], ["+", 1]].forEach(function (b) { var pm = document.createElement("span"); pm.className = "pm"; pm.textContent = b[0]; pm.dataset.step = b[1]; hd.appendChild(pm); });
      // Grown from a circle the first time it is drawn, not at every step
      if (ed.pillGrow && !still()) { hd.classList.add("shut", "fresh"); void hd.offsetWidth; hd.classList.remove("shut"); }
    }
    // Handles at one time share one label, centred over them
    if (h[0] === "b" && ed.s === ed.en) return;
    var lb = document.createElement("span"); lb.className = "ed-hlabel"; lb.dataset.k = h[0]; lb.textContent = clock(new Date(h[1])); lb.style.left = pct(h[1]); line.appendChild(lb);
  });
  // Handles closer than a label's width: the labels lean away from each other, the start's ending at its handle and
  // the end's starting at its, so they never touch; further apart they stay centred
  var la = line.querySelector('.ed-hlabel[data-k="a"]'), lbb = line.querySelector('.ed-hlabel[data-k="b"]') || la;
  var gapPx = (ed.en - ed.s) / (b - a) * line.clientWidth;
  if (lbb !== la && gapPx < (la.offsetWidth + lbb.offsetWidth) / 2 + 4) { la.classList.add("lean-l"); lbb.classList.add("lean-r"); }
  ed.pillGrow = false; ed.pillShrink = null;
  // The result in words, under the day
  var res = edResult(), words = res.map(function (r) { return clock(new Date(r.a)) + "–" + clock(new Date(r.b)); }).join(" och ");
  var mins = res.reduce(function (sum, r) { return sum + Math.round((r.b - r.a) / MIN); }, 0);
  // Each part's times, then its break as its tag, with no length: "07:58–12:10 paus 20min"
  var shares = edShares(res), changed = edChanged();
  // Red: a refused switch, or a handle at the limit, on the tag that holds the break there: a part full of break,
  // and while the split is the app's, only once the two parts together are full
  var atLimit = ed.split && divided() && res.length > 1 && !ed.split.set ? edKept() === edBreak() : true;
  function warnAt(m, i) { return ed.refused || (m > 0 && atLimit && m === partMins(res[i])); }
  function tagHtml(m, i) {
    // The field opens where the clicked tag was, holding that part's break alone
    if (ed.brkEditing && i === ed.brkAt) return '<input class="brk-in" id="edBrkIn" placeholder="00:00" autocomplete="off" style="width: ' + (ed.brkW || 60) + 'px" value="' + lengthField(m) + '">';
    // A part with no break offers its own; "+ paus" when the longer words would not fit on the line
    if (!m) return ed.mid ? "" : '<button type="button" class="tag add" data-i="' + i + '">' + (addShort ? "+ paus" : "Lägg till paus") + "</button>";
    return '<button type="button" class="tag' + (ed.mid ? " still" : warnAt(m, i) ? " warn" : "") + '" data-i="' + i + '">paus ' + lengthText(m) + "</button>";
  }
  var times = res.map(function (r) { return ed.running ? clock(new Date(r.a)) : clock(new Date(r.a)) + "–" + clock(new Date(r.b)); });
  // Divided, the parts are set apart by a centred dot. With the gap filled by another profile, the text follows the
  // line: the parts grey, as neighbours, and the new entry's time in that profile's base colour.
  function timesHtml() {
    var parts = res.map(function (r, i) { return ed.mid ? '<span class="nb">' + times[i] + tagHtml(shares[i], i) + "</span>" : "<b>" + times[i] + "</b>" + tagHtml(shares[i], i); });
    if (ed.mid) parts.splice(ed.s > ed.o1 ? 1 : 0, 0, '<b style="color: ' + prof(ed.mid).colour + '">' + clock(new Date(ed.s)) + "–" + clock(new Date(ed.en)) + "</b>");
    return res.length === 1 && !ed.mid
      ? (changed ? "<b>" + times[0] + "</b>" : times[0]) + tagHtml(shares[0], 0)
      : parts.join(" · ");
  }
  var addShort = false, tl = $("edTimes");
  tl.innerHTML = timesHtml();
  // Wrapped onto a second line: the short words instead
  if (tl.querySelector(".add") && tl.offsetHeight > parseFloat(getComputedStyle(tl).fontSize) * ADD_WRAP) { addShort = true; tl.innerHTML = timesHtml(); }
  // The same shape as every length field ("Entering a length of time"); no reading under it, the tag shows it on Enter
  if (ed.brkEditing) { var bi = $("edBrkIn"); keepOnly(bi, /[0-9:]/, /^(\d{0,3}|\d{0,2}:([0-5]\d?)?)$/); bi.focus(); bi.select(); }
  // A reason alone, with nothing else changed, may be saved on an entry already written
  $("edSave").disabled = ed.brkEditing || pressHeld || !(edReasonOk() && (edChanged() || !ed.isNew));
}
(function () {
  var line = $("edLine"), drag = null;
  function timeAt(x) { var r = line.getBoundingClientRect(); return ed.view.a + (x - r.left) / r.width * (ed.view.b - ed.view.a); }
  line.addEventListener("pointerdown", function (ev) {
    if (!ed) return;
    if (ed.placing) { placeNew(timeAt(ev.clientX)); return; }
    // The pill's − or +: one minute, repeating while held
    if (ev.target.dataset.step) { ev.preventDefault(); holdStep(ev.target.parentNode.dataset.k, +ev.target.dataset.step); return; }
    var k = ev.target.dataset.k || null;
    if (ed.running && k === "bar") k = null;
    drag = { k: k, x: ev.clientX, t0: timeAt(ev.clientX), s0: ed.s, e0: ed.en, moved: false };
    if (k) { line.setPointerCapture(ev.pointerId); ev.preventDefault(); }
  });
  line.addEventListener("pointermove", function (ev) {
    if (!drag || !drag.k || !ed) return;
    if (Math.abs(ev.clientX - drag.x) > 2) { drag.moved = true; ed.pill = null; }
    if (!drag.moved) return;
    ed.refused = false;
    // A handle follows the pointer at the line's scale, past the view's ends too and out of sight past the card's
    // edges, stopping only at the walls; the times above read where it is, and the view refits on let go
    var t = timeAt(ev.clientX), q = EDIT_SNAP * MIN, was = { s: ed.s, en: ed.en };
    var lo = edLo(), hi = edHi();
    // An entry moved clear of where it started meets its original as a neighbour of its own profile: the handle
    // facing it stops at its near edge, and docks there
    if (!ed.isNew && drag.k === "a" && drag.s0 >= ed.o2) lo = Math.max(lo, ed.o2);
    if (!ed.isNew && drag.k === "b" && drag.e0 <= ed.o1) hi = Math.min(hi, ed.o1);
    // While shortening the handles keep EDIT_SNAP minutes apart; a gap's edges keep none: the other edge is a point
    // the dragged one snaps to, even off the 5-minute marks, and meeting it closes the gap on let go
    // An open gap's edges stay inside the entry, and leave room for one part
    var open = gapOpen() && gapHolds(), snapped = snapT(t);
    // An edge reaches the entry's end only while the other part keeps a minute, so what a let go there leaves is an entry
    if (open) {
      lo = Math.max(lo, ed.o2 - ed.en < MIN && drag.k === "a" ? ed.o1 + q : ed.o1);
      hi = Math.min(hi, ed.s - ed.o1 < MIN && drag.k === "b" ? ed.o2 - q : ed.o2);
    }
    ed.dragK = drag.k;
    // A handle snaps to the entry's own start and end as it was too, where that is nearer than a 5-minute mark
    if (!ed.isNew) [ed.o1, ed.o2].forEach(function (p) { if (Math.abs(t - p) < Math.abs(t - snapped)) snapped = p; });
    if (drag.k === "a") {
      if (open && (snapped > ed.en || Math.abs(t - ed.en) < Math.abs(t - snapped))) snapped = ed.en;
      // Keeping the handles apart never pushes one past a wall, as after minute steps left the entry short
      ed.s = Math.max(Math.min(snapped, open ? ed.en : ed.en - q), Math.min(lo, ed.s));
    } else if (drag.k === "b") {
      if (open && (snapped < ed.s || Math.abs(t - ed.s) < Math.abs(t - snapped))) snapped = ed.s;
      ed.en = Math.min(Math.max(snapped, open ? ed.s : ed.s + q), Math.max(hi, ed.en));
    }
    else { var dt = Math.round((t - drag.t0) / q) * q; dt = Math.max(lo - drag.s0, Math.min(Math.max(hi, drag.e0) - drag.e0, dt)); ed.s = drag.s0 + dt; ed.en = drag.e0 + dt; }
    // The break is a wall too: step back toward where the handle was until the parts can hold it
    for (var n = 0; !edFits() && n < 2000; n++) {
      if (drag.k === "a" && ed.s !== was.s) ed.s += ed.s < was.s ? Math.min(q, was.s - ed.s) : -Math.min(q, ed.s - was.s);
      else if (drag.k === "b" && ed.en !== was.en) ed.en += ed.en < was.en ? Math.min(q, was.en - ed.en) : -Math.min(q, ed.en - was.en);
      else { ed.s = was.s; ed.en = was.en; break; }
    }
    releaseJoins();
    drawEdit();
  });
  line.addEventListener("pointerup", function () {
    if (drag && drag.moved && ed) { ed.dragK = null; closeGap(); absorbDocked(); settleView(); }
    // A click on a handle, not a drag, grows it into the pill; the other handle's pill, if open, shrinks
    if (drag && !drag.moved && ed && (drag.k === "a" || drag.k === "b")) { if (ed.pill !== drag.k) openPill(drag.k); drag = null; return; }
    // A click on the middle, not a drag, switches a shortening and a gap
    if (drag && !drag.moved && ed && !ed.mid && inward() && drag.t0 > ed.s && drag.t0 < ed.en) {
      // Made, the gap splits the break, larger part first; switched back, the parts' breaks fold into one
      var was = { mode: ed.mode, split: ed.split, brk: ed.brk };
      ed.mode = ed.mode === "gap" ? "shorten" : "gap";
      if (ed.mode === "gap") ed.split = newSplit(); else foldSplit();
      // A switch the break cannot fit in is refused, and the tag says why, red until the next change
      ed.refused = !edFits();
      if (ed.refused) { ed.mode = was.mode; ed.split = was.split; ed.brk = was.brk; }
      if (ed.mode === "shorten" && ed.mid) ed.mid = null;
      drawEdit();
    }
    drag = null;
  });
})();
// ---- The handle's pill: exact minutes ----
// A clicked handle grows into a pill, − on its left and + on its right, each one minute that way, as are the arrow
// keys; held, a − or + repeats, faster the longer it is held. Dragging it, a click elsewhere or Esc shrinks it back.
// The line is drawn afresh at every change, so a pill shrinking back is drawn wide and then told to shrink, as a
// growing one is drawn round and told to grow; opening one pill shrinks the other in the same draw
function openPill(k) { if (ed.pill && ed.pill !== k) ed.pillShrink = ed.pill; ed.pill = k; ed.pillGrow = true; drawEdit(); }
function closePill() {
  if (!ed || !ed.pill) return;
  ed.pillShrink = ed.pill; ed.pill = null; drawEdit();
}
function stepHandle(k, d) {
  var was = { s: ed.s, en: ed.en }, gap = gapOpen() && gapHolds(), open = gap ? 0 : MIN;
  if (k === "a") ed.s = Math.min(Math.max(ed.s + d * MIN, edLo(), gap ? (ed.en === ed.o2 ? ed.o1 + MIN : ed.o1) : -Infinity), ed.en - open);
  else ed.en = Math.max(Math.min(ed.en + d * MIN, Math.max(edHi(), ed.en), gap ? (ed.s === ed.o1 ? ed.o2 - MIN : ed.o2) : Infinity), ed.s + open);
  ed.refused = !edFits();
  if (ed.refused) { ed.s = was.s; ed.en = was.en; }
  releaseJoins(); closeGap(); absorbDocked(); settleView();
}
// A gap's edges let go, or stepped, onto each other: the entry is whole again, its handles back at its start and end
// as the view refits. An edge let go at the entry's end: that part goes, and what is left is a shortening, its
// handles at its ends. Either way the break is the parts' sum and no longer set, so a new gap splits it afresh.
function closeGap() {
  if (!gapOpen() || !gapHolds()) return;
  if (ed.s === ed.en) { ed.s = ed.o1; ed.en = ed.o2; }
  else if (ed.s === ed.o1) { ed.s = ed.en; ed.en = ed.o2; }
  else if (ed.en === ed.o2) { ed.en = ed.s; ed.s = ed.o1; }
  else return;
  ed.pill = null; ed.mode = "shorten"; foldSplit();
}
var holdT = null;
function holdStep(k, d) {
  var wait = STEP_DELAY;
  function again() { stepHandle(k, d); holdT = setTimeout(again, wait); wait = Math.max(STEP_FASTEST, wait * STEP_SPEEDUP); }
  stepHandle(k, d); holdT = setTimeout(function () { wait = STEP_DELAY * STEP_SPEEDUP; again(); }, STEP_DELAY);
}
window.addEventListener("pointerup", function () { clearTimeout(holdT); holdT = null; });
window.addEventListener("pointercancel", function () { clearTimeout(holdT); holdT = null; });
// Keys reach the pill first, wherever the focus is
document.addEventListener("keydown", function (e) {
  if (!ed || !ed.pill || e.target.tagName === "INPUT") return;
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); stepHandle(ed.pill, e.key === "ArrowLeft" ? -1 : 1); }
  else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closePill(); }
}, true);
// The picker names what is in colour: with a gap, the profile that fills it (the entry's own empties it again);
// otherwise the whole entry's
function pickProfile(v) {
  ed.refused = false;
  var was = { profile: ed.profile, mid: ed.mid };
  if ((inward() || ed.mid) && ed.mode === "gap") ed.mid = v === ed.profile ? null : v;
  else { ed.profile = v; ed.mid = null; }
  // A profile the break cannot fit in is refused: the tag says why
  if (!edFits()) { ed.profile = was.profile; ed.mid = was.mid; ed.refused = true; drawEdit(); return; }
  // Touching a neighbour of the profile picked, the entry takes it in; a switch never lets one go, so the whole
  // joined entry takes the profile picked
  absorbDocked(); settleView();
}
// The profile picker opens and closes its list as "Välj orsak" does; a profile clicked closes it
function profOpen(open) { $("edProfDd").classList.toggle("open", open); }
$("edProf").addEventListener("click", function () { profOpen(!$("edProfDd").classList.contains("open")); });
// Any open list closes on Esc, its field keeping the focus, and on a click outside its dropdown, as a field drops. A
// field inside a list handles its own Esc first; a click on a line the list redrew is still inside
$("edPop").addEventListener("keydown", function (e) {
  var open = e.key === "Escape" && this.querySelector(".dd.open");
  if (!open) return;
  e.preventDefault(); e.stopPropagation();
  open.classList.remove("open"); open.querySelector(".dd-pick").focus();
});
document.addEventListener("click", function (e) {
  if (!e.target.isConnected) return;
  document.querySelectorAll(".dd.open").forEach(function (d) { if (!d.contains(e.target)) d.classList.remove("open"); });
});
// The tag sets its part's break, as the field under "Lägg till paus" does: Enter keeps it, and Esc or a click away
// drops it, leaving it as it was; "Spara" is greyed while the field is open, so what it saves is what shows. Each part is saved as an entry of its own, with its own break, its length alone.
$("edTimes").addEventListener("click", function (ev) {
  if (!ed || !ev.target.classList.contains("tag") || ev.target.classList.contains("still")) return;
  ed.brkEditing = true; ed.brkAt = +ev.target.dataset.i || 0; ed.brkW = ev.target.getBoundingClientRect().width; drawEdit();
});
// A length longer than the time its part keeps is refused, its text red, the field left open until fixed or dropped
// with Esc. Kept, even unchanged, a divided entry's breaks are set where they stand: neither spills from then on.
function closeBrk(keep) {
  if (!ed || !ed.brkEditing) return;
  var bi = $("edBrkIn"), v = keep ? readLength(bi.value || "0") : null, res = edResult(), part = res[ed.brkAt] || res[0];
  if (v !== null && v > partMins(part)) { bi.classList.add("warn"); return; }
  ed.brkEditing = false; ed.refused = false;
  if (v !== null && ed.split && part.side !== undefined) { ed.split = { b: splitShares(), set: true }; ed.split.b[part.side] = v; }
  else if (v !== null) { foldSplit(); ed.brk = v; }
  drawEdit();
}
$("edTimes").addEventListener("input", function (ev) { if (ev.target.id === "edBrkIn") ev.target.classList.remove("warn"); });
$("edTimes").addEventListener("keydown", function (ev) {
  if (ev.target.id !== "edBrkIn") return;
  if (ev.key === "Enter") { ev.preventDefault(); closeBrk(true); }
  else if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); closeBrk(false); }
});
$("edTimes").addEventListener("focusout", function (ev) { if (ev.target.id === "edBrkIn") setTimeout(function () { closeBrk(false); }, 0); });
// A press anywhere but the field drops it, the greyed "Spara" included, so that press only shows the break unchanged:
// "Spara" stays greyed until the press is over, so the click it ends in lands on a greyed button and saves nothing.
var pressHeld = false;
document.addEventListener("pointerdown", function (ev) {
  if (!ed || !ed.brkEditing || ev.target.id === "edBrkIn") return;
  pressHeld = true; closeBrk(false);
}, true);
// Let go after the click has passed, then "Spara" may light.
function letGo() { if (!pressHeld) return; setTimeout(function () { pressHeld = false; if (ed) drawEdit(); }, 0); }
document.addEventListener("pointerup", letGo, true);
document.addEventListener("pointercancel", letGo, true);
// ---- The reason ----
// "Annan orsak" is itself a field in the list. Typed into, it is the reason from the first character; Enter, or a
// click elsewhere, keeps the text, and the picker shows it. Esc puts back the text it had
// when clicked. The text stays while the edit is open, so choosing another reason and coming back finds it again.
// The picker is as wide as its longest reason and cuts a longer typed one with "…".
function listOpen(open) { $("edPick").parentNode.classList.toggle("open", open); }
function isListOpen() { return $("edPick").parentNode.classList.contains("open"); }
// The text is monospaced, so its length in ch is its width; at rest no longer than the longest reason, and back at
// the text's start
function sizeOther(el, typing) {
  var cap = REASONS.reduce(function (n, x) { return Math.max(n, x.length); }, 1);
  // Never narrower than one character, so an emptied field keeps room for its caret
  var n = Math.max(1, el.value ? el.value.length : el.placeholder.length);
  el.style.width = (typing ? n : Math.min(n, cap)) + "ch";
  if (!typing) el.scrollLeft = 0;
}
// A closed field as wide as its widest choice: each choice stacked unseen in one cell, the shown text over them
function setPick(pick, choices, shown) {
  var box = document.createElement("span"); box.className = "dd-sizes";
  choices.concat([shown]).forEach(function (t, i, all) {
    var sp = document.createElement("span"); sp.textContent = t; if (i === all.length - 1) sp.className = "dd-shown"; box.appendChild(sp);
  });
  clear(pick); pick.appendChild(box);
}
function showReason() {
  var pick = $("edPick"), r = ed.reason;
  setPick(pick, ["Välj orsak"].concat(REASONS), !r ? "Välj orsak" : r === "other" ? ed.other : r);
  pick.classList.toggle("chosen", !!r);
  $("edList").querySelectorAll("button").forEach(function (b) { b.disabled = b.textContent === r; });
  var other = $("edList").querySelector(".other:not(.rename)"); if (other) other.classList.toggle("current", r === "other");
}
function keepOther() {
  ed.other = ed.other.trim();
  if (ed.other) ed.reason = "other"; else if (ed.reason === "other") ed.reason = null;
  showReason(); drawEdit();
}
var PEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/></svg>';
// A reason's pen turns its line into a field drawn as "Annan orsak", the old text in it. Enter keeps a new text, a
// name already in the list refused; emptied, Enter asks "Ta bort?" and a second Enter removes the reason. Esc or a
// click outside puts the line back as it was. Editing a line does not choose it; no entry changes.
function editReasonLine(row, old) {
  var inp = document.createElement("input"); inp.type = "text"; inp.className = "other rename"; inp.autocomplete = "off";
  inp.value = old; inp.placeholder = "";
  var warn = document.createElement("div"); warn.className = "ed-rwarn"; warn.hidden = true;
  clear(row); row.append(inp); row.after(warn);
  var asked = false, done = false;
  function back() { if (done) return; done = true; warn.remove(); renderReasons(); }
  sizeOther(inp, true); inp.focus(); inp.setSelectionRange(old.length, old.length);
  inp.addEventListener("input", function () {
    capFirst(this); asked = false; this.classList.remove("ask"); this.placeholder = ""; warn.hidden = true; sizeOther(this, true);
  });
  inp.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); back(); $("edPick").focus(); return; }
    if (e.key !== "Enter") return;
    e.preventDefault();
    var v = this.value.trim();
    if (!v) {
      if (!asked) { asked = true; this.value = ""; this.placeholder = "Ta bort?"; this.classList.add("ask"); sizeOther(this, true); return; }
      REASONS.splice(REASONS.indexOf(old), 1); FORGOTTEN.push(normReason(old));
      if (ed.reason === old) ed.reason = null;
    } else {
      if (reasonTaken(v, old)) { warn.textContent = "Orsaken finns redan"; warn.hidden = false; return; }
      REASONS[REASONS.indexOf(old)] = v; if (ed.reason === old) ed.reason = v;
    }
    back(); showReason(); drawEdit(); $("edPick").focus();
  });
  inp.addEventListener("blur", back);
}
function renderReasons() {
  var list = $("edList"), keep = list.querySelector(".other:not(.rename)");
  clear(list);
  // In alphabetical order, the Swedish way (Å, Ä, Ö after Z); "Annan orsak" always last
  REASONS.slice().sort(function (x, y) { return x.localeCompare(y, "sv"); }).forEach(function (r) {
    var row = document.createElement("div"); row.className = "ed-rrow";
    var bt = document.createElement("button"); bt.type = "button"; bt.textContent = r;
    bt.addEventListener("click", function () { ed.reason = r; listOpen(false); showReason(); drawEdit(); });
    var pen = document.createElement("button"); pen.type = "button"; pen.className = "ed-pen"; pen.innerHTML = PEN;
    pen.setAttribute("aria-label", "Ändra " + r);
    pen.addEventListener("click", function () { editReasonLine(row, r); });
    row.append(bt, pen); list.appendChild(row);
  });
  if (keep) list.appendChild(keep);
  showReason(); capList();
}
// The list stops after --ed-list-rows lines, "Annan orsak" counted as one: its height is where the next line starts.
function capList() {
  var list = $("edList"), rows = parseInt(getComputedStyle(list).getPropertyValue("--ed-list-rows"), 10) || 7;
  var lines = list.querySelectorAll(":scope > .ed-rrow, :scope > .other:not(.rename)");
  list.style.maxHeight = "";
  if (lines.length <= rows) return;
  list.style.maxHeight = (lines[rows].getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop) + "px";
}
$("edPick").addEventListener("click", function () {
  var list = $("edList");
  if (isListOpen()) { listOpen(false); return; }
  clear(list);
  renderReasons();
  var other = document.createElement("input"); other.className = "other"; other.type = "text";
  other.placeholder = "Annan orsak"; other.autocomplete = "off"; other.value = ed.other;
  sizeOther(other, false);
  var was = null;
  other.addEventListener("focus", function () {
    was = { text: ed.other, reason: ed.reason }; sizeOther(this, true);
    var el = this; setTimeout(function () { el.setSelectionRange(el.value.length, el.value.length); el.scrollLeft = el.scrollWidth; });
  });
  other.addEventListener("input", function () {
    ed.other = this.value; sizeOther(this, true);
    if (ed.other.trim()) ed.reason = "other"; else if (ed.reason === "other") ed.reason = null;
    showReason(); drawEdit();
  });
  other.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); listOpen(false); keepOther(); this.blur(); }
    else if (e.key === "Escape") {
      e.preventDefault(); e.stopPropagation();
      ed.other = was.text; ed.reason = was.reason; this.value = was.text; listOpen(false); showReason(); drawEdit(); this.blur();
    }
  });
  // Enter and Esc close the list first, so the blur that follows changes nothing
  other.addEventListener("blur", function () { sizeOther(this, false); if (ed && isListOpen()) keepOther(); });
  list.appendChild(other);
  showReason(); capList(); listOpen(true);
});
$("edCancel").addEventListener("click", function () { closeEdit(); markPicked(null); });
// The simulated figures follow: janitor minutes move the balance, the others the ceiling.
function bump(id, mins) {
  if (!mins) return;
  if (prof(id).balance) balance += mins; else if (mins > 0) { used += mins; addUsed(id, mins); } else setUsed(Math.max(0, used + mins));
}
function refigure() { syncSim(); settleScale(Math.abs(balance), true); tweenTo({ balance: balance, used: used, pay: pay }); drawEntries(false); }
$("edSave").addEventListener("click", function () {
  if (!ed || this.disabled) return;
  var why = ed.reason === "other" ? ed.other.trim() : ed.reason;
  if (ed.reason === "other") learnReason(why);
  if (ed.running) {
    ed.joinsL.forEach(function (x) { bump(x.profile, -dur(x)); entries.splice(entries.indexOf(x), 1); });
    running.start = new Date(ed.s); running.real = true; running.profile = ed.profile; running.brk = edBreak();
    if (edChanged()) running.how = "edited";
    running.reason = why;
    closeEdit(); refigure(); drawControls(); markPicked(null); return;
  }
  // Only a reason: the entry keeps its times and its mark
  if (!ed.isNew && !edChanged()) { var kept = ed.e; kept.reason = why; closeEdit(); refigure(); markPicked(kept); return; }
  var how = ed.isNew ? "hand" : "edited";
  var d = docked(), old = [ed.e].concat(d.l ? [ed.prev] : []).concat(d.r ? [ed.next] : []).concat(ed.joinsL).concat(ed.joinsR);
  old = old.filter(function (x) { return entries.indexOf(x) !== -1; });
  var res = edResult(), shares = edShares(res);
  // Parts divided by another profile say so themselves; the new entry carries the reason chosen
  var partWhy = ed.mid ? "Delad av " + prof(ed.mid).name : why;
  var made = res.map(function (r, i) { return { start: new Date(r.a), end: new Date(r.b), profile: ed.profile, brk: shares[i], how: how, reason: partWhy }; });
  if (ed.mid) made.push({ start: new Date(ed.s), end: new Date(ed.en), profile: ed.mid, brk: 0, how: how, reason: why });
  old.forEach(function (x) { bump(x.profile, -dur(x)); entries.splice(entries.indexOf(x), 1); });
  made.forEach(function (x) { bump(x.profile, dur(x)); entries.push(x); });
  entries.sort(function (x, y) { return y.start - x.start; });
  closeEdit(); refigure(); markPicked(made[0]);
});
// "Ta bort" asks once: "Ta bort?" in a red border, back to "Ta bort" when the focus or a click goes elsewhere
function disarmDel() { if (ed) ed.del = false; $("edDel").classList.remove("ask"); }
$("edDel").addEventListener("focusout", disarmDel);
$("edDel").addEventListener("click", function () {
  if (!ed) return;
  if (!ed.del) { ed.del = true; this.classList.add("ask"); return; }
  bump(ed.e.profile, -dur(ed.e)); entries.splice(entries.indexOf(ed.e), 1);
  closeEdit(); refigure();
});
$("allPop").addEventListener("click", function (e) { if (e.target === this) this.hidden = true; });

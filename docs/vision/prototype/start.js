// The theme, the popup for a running entry from an earlier day, the narrow window, and the first draw.
"use strict";

function renderMenu() { renderPayGlobal(); renderProfiles(); renderSettings(); calMonth = null; calUnlocked = false; renderCal(); renderReport(); }
// Theme: "system" follows the computer; the dark tokens live in one block, .app.dark.
var darkMq = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
function applyTheme() {
  var th = app.dataset.appTheme; app.classList.toggle("dark", th === "dark" || (th === "system" && !!darkMq && darkMq.matches));
  if (typeof drawFigures === "function") { applyColours(); drawFigures(); }
}
if (darkMq && darkMq.addEventListener) darkMq.addEventListener("change", applyTheme);
applyTheme();

// The theme button: only Ljust (sun) and Mörkt (moon), each click to the other. A fresh install follows the system
// until the first click; the button shows the theme in force either way.
var THEMES = [["light", "Ljust"], ["dark", "Mörkt"]];
function themeInForce() { return app.classList.contains("dark") ? "dark" : "light"; }
function drawThemeIcon() {
  var th = themeInForce(), svg = $("themeIcon"); clear(svg);
  var ink = "currentColor";
  if (th === "light") {
    svg.appendChild(el("circle", { cx: 12, cy: 12, r: 4, fill: "none", stroke: ink, "stroke-width": 1.8 }));
    for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4; svg.appendChild(el("line", { x1: 12 + 7 * Math.cos(a), y1: 12 + 7 * Math.sin(a), x2: 12 + 9.5 * Math.cos(a), y2: 12 + 9.5 * Math.sin(a), stroke: ink, "stroke-width": 1.8, "stroke-linecap": "round" })); }
  } else {
    svg.appendChild(el("path", { d: "M15.5 3.5a8.5 8.5 0 1 0 5 13.4A7 7 0 0 1 15.5 3.5z", fill: "none", stroke: ink, "stroke-width": 1.8, "stroke-linejoin": "round" }));
  }
  var name = THEMES.filter(function (x) { return x[0] === th; })[0][1];
  showWord($("themeLabel"), th); $("themeBtn").setAttribute("aria-label", "Tema: " + name + ". Klicka för nästa.");
}
$("themeBtn").addEventListener("click", function () {
  app.dataset.appTheme = themeInForce() === "dark" ? "light" : "dark"; applyTheme(); drawThemeIcon();
});
if (darkMq && darkMq.addEventListener) darkMq.addEventListener("change", drawThemeIcon);
drawThemeIcon();
// Sketch only: back to a fresh install's theme, following the system.

// ---- A running entry from an earlier day: the app opens on a later date and says so ----
// Asked only when the app opens, never while it runs. Stoppa stops the running entry as the start/stop button does,
// undo included, whichever profile is on screen; Fortfarande igång closes it, and nothing is remembered.
function showLate() {
  $("lateLine").textContent = prof(running.profile).name + " pågår sedan igår " + clock(running.start) + ".";
  $("lateScrim").hidden = false; $("lateStop").focus();
}
$("lateStop").addEventListener("click", function () {
  var snap = snapshot(), at = clock(new Date());
  $("lateScrim").hidden = true; stopRunning(); offerUndo("stopp " + at, snap); drawControls();
});
$("lateGo").addEventListener("click", function () { $("lateScrim").hidden = true; });
// Sketch only: three short entries, 0:00, 0:05 and 0:06, in the lists alone; the figures do not count them.
$("simShort").addEventListener("change", function () {
  entries = entries.filter(function (e) { return !e.sketchShort; });
  if (this.checked) {
    var three = [mk(1, 16, 10, 16, 16, "v"), mk(1, 16, 0, 16, 5, "u"), mk(1, 15, 50, 15, 50, "v")];
    three.forEach(function (e) { e.sketchShort = true; });
    entries = entries.concat(three).sort(function (a, b) { return b.start - a.start; });
  }
  drawEntries(false);
});
// Sketch only: as if the app were opened this morning with janitor work running since 21:30 yesterday.
$("simLate").addEventListener("click", function () {
  if (onboarding || app.classList.contains("locked")) return;
  setMenu(false); $("scrim").hidden = true; $("allPop").hidden = true;
  var start = new Date(); start.setDate(start.getDate() - 1); start.setHours(21, 30, 0, 0);
  running = { profile: balanceProfile().id, start: start, real: true };   // Stoppa records it from 21:30 yesterday
  drawControls(); showLate();
});

// ---- Today's pie: one slice per expected hour of the balance profile, live while it runs ----
// A slice clicks in whole as its hour is worked and lights; past the expected hours the next lap fills over the last,
// the neon and the base by turns; the slice filling at the end of a lap, the last of the first, grows in thirds. Counted again once a minute while that profile runs. Sketch only:
// "Worked today" in the toolbar stands for the day's earlier entries.
var EXPECTED = 360, pieShown = null, todayBase = 232;
function workedToday() {
  var q = balanceProfile(), day = new Date().toDateString(), m = todayBase;
  entries.forEach(function (e) { if (e.profile === q.id && e.start.toDateString() === day) m += dur(e); });
  if (running && running.profile === q.id && !running.real) m += Math.max(0, (Date.now() - running.start) / 60000);
  return Math.floor(m);
}
// A slice from a0 to a1, its gap set in along both sides; gEnd 0 ends it straight inside a slice, as a part's fill does
function pieSlice(a0, a1, ri, ro, g, gEnd) {
  var end = gEnd === undefined ? g : gEnd;
  var pt = function (a, r) { return [50 + r * Math.sin(a), 50 - r * Math.cos(a)]; };
  var off = function (gg, r) { return Math.asin(Math.min(1, gg / 2 / r)); };
  var o0 = pt(a0 + off(g, ro), ro), o1 = pt(a1 - off(end, ro), ro), i1 = pt(a1 - off(end, ri), ri), i0 = pt(a0 + off(g, ri), ri);
  return "M" + o0 + " A" + ro + " " + ro + " 0 0 1 " + o1 + " L" + i1 + " A" + ri + " " + ri + " 0 0 0 " + i0 + " Z";
}
// The pie's state, as the app's todaySlices(): each lap of slices is a slice's worth of the expected time per slice;
// laps take the base and the neon by turns; the slice filling at the end of a lap, the last of the first, grows in parts
function pieState(worked, expected, parts) {
  // In whole minutes times slices and parts, so a part clicks in on its exact minute, with no rounding drift
  var slices = Math.max(1, Math.round(expected / 60)), whole = Math.floor(worked * slices / expected);
  var lap = Math.floor(whole / slices), filled = whole % slices, split = lap === 0 ? slices - 1 : filled;
  var into = worked * slices * parts - (lap * slices + split) * expected * parts;
  var partsFilled = into > 0 ? Math.min(parts - 1, Math.floor(into / expected)) : 0;
  return { slices: slices, lap: lap, filled: filled, split: split, parts: parts, partsFilled: partsFilled };
}
function lapClass(lap) { return lap % 2 === 0 ? "done" : "over"; }
function sliceClass(k, st) { return k < st.filled ? lapClass(st.lap) : st.lap === 0 ? "empty" : lapClass(st.lap - 1); }
function drawPie() {
  if (!EXPECTED) return;   // drawControls can run before the pie's state is set up
  var svg = $("todayPie"), q = balanceProfile(), p = profPair(q), worked = workedToday();
  // Shown only while the balance profile works
  svg.style.display = running && running.profile === q.id ? "" : "none";
  var st = pieState(worked, EXPECTED, PIE.parts), n = st.slices, step = 2 * Math.PI / n, ri = 49 * PIE.inner / 100;
  var was = pieShown, fresh = was && (st.lap !== was.lap || st.filled !== was.filled) ? (st.filled + n - 1) % n : -1;
  var freshPart = was && fresh === -1 && st.partsFilled > was.partsFilled;
  pieShown = st;
  svg.style.setProperty("--pie-base", p.base); svg.style.setProperty("--pie-neon", p.over);
  clear(svg);
  for (var k = 0; k < n; k++) {
    var path = el("path", { d: pieSlice(k * step, (k + 1) * step, ri, 49, PIE.gap) });
    path.setAttribute("class", sliceClass(k, st));
    if (k === fresh) path.classList.add("fresh");
    svg.appendChild(path);
  }
  // The split slice's fill, a part at a time, straight where it stops inside the slice
  if (st.partsFilled > 0) {
    var a0 = st.split * step, part = el("path", { d: pieSlice(a0, a0 + step * st.partsFilled / st.parts, ri, 49, PIE.gap, 0) });
    part.setAttribute("class", lapClass(st.lap)); if (freshPart) part.classList.add("fresh");
    svg.appendChild(part);
  }
  $("simTodayVal").textContent = hmPlain(worked);
}

setInterval(function () { if (running) drawPie(); }, 60000);
$("simToday").addEventListener("input", function () { todayBase = +this.value; drawPie(); });

// Sketch toolbar
// Sketch only: the balance slider is curved, fine near 0 and coarse toward the ends. Its handle runs -1000 to 1000;
// the balance is the handle's share of the way out, raised to SIM_BAL_CURVE, times SIM_BAL_MAX.
var SIM_BAL_MAX = 6000;   // minutes at either end: 100 h
var SIM_BAL_CURVE = 3;    // 1 is even; higher gives finer steps around 0 and coarser at the ends
function balFromHandle(x) { return Math.sign(x) * Math.round(SIM_BAL_MAX * Math.pow(Math.abs(x) / 1000, SIM_BAL_CURVE)); }
function handleFromBal(b) { return Math.sign(b) * Math.round(1000 * Math.pow(Math.min(Math.abs(b), SIM_BAL_MAX) / SIM_BAL_MAX, 1 / SIM_BAL_CURVE)); }
// The toolbar follows the sketch's values, and the pay estimate follows the ceiling's hours and the pay settings.
function syncSim() { pay = payNow(); $("simBal").value = handleFromBal(balance); $("simUsed").value = used; $("simBalVal").textContent = hm(balance); $("simUsedVal").textContent = hmPlain(used); }
$("simBal").addEventListener("input", function () { balance = balFromHandle(+this.value); shown.balance = balance; syncSim(); settleScale(Math.abs(balance), true); drawFigures(); restate(); });
$("simUsed").addEventListener("input", function () { setUsed(+this.value); shown.used = used; syncSim(); shown.pay = pay; drawFigures(); restate(); });
// Where the profiles stand changed: the letter, the focus rings and the open menu's circles follow.
function restate() {
  drawControls(); if ($("menu").classList.contains("open")) renderProfiles();
  // The open profile popup's circles too; its buttons are the active profiles, in order.
  if (!$("scrim").hidden) Array.prototype.forEach.call($("popupList").children, function (b, i) {
    var d = b.querySelector(".mini-dot"); if (!d) return;   // "Skapa ny profil" has no circle
    var c = stateColours(activeProfiles()[i].id); d.style.color = c.letter; d.style.borderColor = c.ring;
  });
}
// Narrow: the box, or a page where the controls, beside the dashboard, would be narrower than the button block with
// its room on both sides. Judged by the page, not by the layout it gives, so it never flips back and forth
function setNarrow() {
  var page = app.parentElement, pad = getComputedStyle(page);
  var box = page.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight);
  var room = parseFloat(getComputedStyle(app).getPropertyValue("--block-room"));
  var dash = parseFloat(getComputedStyle(app).getPropertyValue("--dash-w"));
  var tight = box - dash < app.querySelector(".block").offsetWidth + 2 * room;
  app.classList.toggle("narrow", $("simNarrow").checked || tight);
}
$("simNarrow").addEventListener("change", setNarrow);
window.addEventListener("resize", setNarrow);
setNarrow();
scale = pickScale(Math.abs(balance));
applyColours(); syncSim(); drawControls(); drawEntries(false); drawFigures();

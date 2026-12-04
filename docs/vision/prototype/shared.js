// The record and its settings, the counting, the colour rule, the state and formatting.
"use strict";

var RED_HUE = 29;
// Counting settings change from a date; each keeps its history. Both are a week, in minutes; each weekday owes a fifth.
var settings = {
  fullTime: [{ from: "2026-01-01", v: 2295 }],  // 38 h 15 min a week: 7 h 39 min a weekday
  split: [{ from: "2026-01-01", v: 1800 }]      // janitor's expected minutes a week (6 h a weekday); the ceiling gets the rest
};
// The pay estimate before or after tax, for every profile: "Efter skatt" unchecked shows it before; checked, less
// "Skatt och avgifter", everything a payslip takes off (1 − net ÷ gross on one), 25% until the owner sets his own.
var payTax = { before: true, pct: 25 };
var WEEK_STEP = 15;   // minutes: the step a week is set in, Heltid and Fördelning; a quarter a week is 3 min a weekday
var WEEKDAYS = 5;     // a week's weekdays, each owing a fifth of it
// The month's ceiling in minutes: full time less the janitor's expected hours, on each weekday of this month
// ("The other profiles share a ceiling"); worked out afresh at every draw, so a setting changed in Tid shows at once
function monthCeiling() {
  var d = new Date(), m = d.getMonth(), day = new Date(d.getFullYear(), m, 1), n = 0;
  for (; day.getMonth() === m; day.setDate(day.getDate() + 1)) if (day.getDay() % 6 !== 0) n++;
  var full = settings.fullTime[settings.fullTime.length - 1].v, split = settings.split[settings.split.length - 1].v;
  return n * Math.max(0, full - split) / WEEKDAYS;
}
var CEILING = monthCeiling();
// Sketch only: the four months before this one, as hours over (+) or under (−) the ceiling those months had, oldest
// first: +3:00, −2:00, +4:30, +2:00, so +7:30 with the ceiling unchanged. Earlier months sit exactly at their ceiling.
var PAST_OFFSETS = [180, -120, 270, 120];
// A month's ceiling in minutes, each weekday under the full time and split in force on it in `st` ("The other
// profiles share a ceiling"); y and m as in Date (m from 0).
function ceilingOf(y, m, st) {
  var n = 0;
  for (var day = new Date(y, m, 1); day.getMonth() === ((m % 12) + 12) % 12; day.setDate(day.getDate() + 1)) {
    if (day.getDay() % 6 === 0) continue;
    var d = isoDay(day), full = inForce(st.fullTime, d), split = inForce(st.split, d);
    if (full !== undefined) n += Math.max(0, full - (split || 0)) / WEEKDAYS;
  }
  return n;
}
// The ceiling's trend ("The ceiling's trend"): each finished month's hours over or under its ceiling, summed from the
// month of the ceiling's latest change that has taken effect; the month under way never counts. A month's hours are
// its ceiling under the settings it was first sketched with, plus its offset, so a ceiling changed from a past date
// moves the trend as the real hours would.
var BASE = { fullTime: [{ from: "2026-01-01", v: 2295 }], split: [{ from: "2026-01-01", v: 1800 }] };
function ceilingTrend() {
  var t = new Date(), today = isoDay(t), last = "";
  settings.fullTime.concat(settings.split).forEach(function (e) { if (e.from <= today && e.from > last) last = e.from; });
  var start = new Date(+last.slice(0, 4), +last.slice(5, 7) - 1, 1), sum = 0;
  for (var k = PAST_OFFSETS.length; k >= 1; k--) {
    var mo = new Date(t.getFullYear(), t.getMonth() - k, 1);
    if (mo < start) continue;
    var worked = ceilingOf(mo.getFullYear(), mo.getMonth(), BASE) + PAST_OFFSETS[PAST_OFFSETS.length - k];
    sum += worked - ceilingOf(mo.getFullYear(), mo.getMonth(), settings);
  }
  return Math.round(sum);
}
// The figures panel's actual background, as the colour rule's "background" (it changes with the theme).
function panelBg() {
  var s = getComputedStyle(document.getElementById("panelProbe")).backgroundColor, m;
  if ((m = s.match(/^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/))) return [+m[1], +m[2], +m[3]];
  if ((m = s.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/))) return [m[1] / 255, m[2] / 255, m[3] / 255];
  return [13 / 255, 16 / 255, 20 / 255];
}
var RULE = { turn: 55, split: 170, strength: 1, darken: 1, minDiff: 0.15, dim: 0.7 };
// The colour pair rule ("Each profile carries its colours", in design-decisions/). A profile has one hue, the one its
// picker's strip sits on, and only the hue is picked. The base is that hue muted (below); the neon is the opposite
// hue at its most vivid, so both move only with the strip, and neither is picked by hand. The app takes a picked
// colour when the pointer is released, not while it drags.
var NEON = {
  start: 195,   // the balance profile's hue: cyan
  keep: 0.55,   // base: share of the hue's most vivid chroma kept
  pull: 0.4,    // base lightness: 0 the hue's own most vivid lightness, 1 the shared middle
  mid: 0.7,     // the shared middle lightness
  over: 1       // the neon: share of the opposite hue's most vivid chroma
};
var PIE = {
  inner: 30,    // today's pie: the ring's open middle, as a share of its radius
  gap: 6,       // the gap between slices, the same width all along their sides, in the pie's units (100 across)
  parts: 3      // the slice filling at the end of a lap grows in this many parts: thirds
};
var WHEEL = {
  r: 75, w: 28,   // the ceiling wheel's ring: radius to the middle of the band, and the band's width (of 200)
  fadeC: 0.45,    // faded, for the other profiles' hours: the share of the colour's strength taken away (the hue stays)
  fadeL: 0.2,     // faded: how far its lightness moves toward the panel's background
  peek: 300,      // ms for the over lap to wind back while the pointer is on the wheel, and to return
  lap: 3          // minutes each piece of the ring starts early, tucked under the one before it
};

// ---- Colour rule (as in "The ceiling wheel") ----
function toLin(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function fromLin(c) { return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; }
function rgbToOklab(rgb) {
  var r = toLin(rgb[0]), g = toLin(rgb[1]), b = toLin(rgb[2]);
  var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  var m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  var s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
}
function oklabToLinRgb(lab) {
  var l = lab[0] + 0.3963377774 * lab[1] + 0.2158037573 * lab[2];
  var m = lab[0] - 0.1055613458 * lab[1] - 0.0638541728 * lab[2];
  var s = lab[0] - 0.0894841775 * lab[1] - 1.2914855480 * lab[2];
  l = l * l * l; m = m * m * m; s = s * s * s;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
}
function lchToLab(c) { var h = c[2] * Math.PI / 180; return [c[0], c[1] * Math.cos(h), c[1] * Math.sin(h)]; }
function labToLch(l) { var h = Math.atan2(l[2], l[1]) * 180 / Math.PI; return [l[0], Math.hypot(l[1], l[2]), (h + 360) % 360]; }
function inGamut(rgb) { return rgb.every(function (v) { return v >= -0.0005 && v <= 1.0005; }); }
function maxChroma(L, h) { var lo = 0, hi = 0.4; for (var i = 0; i < 24; i++) { var mid = (lo + hi) / 2; if (inGamut(oklabToLinRgb(lchToLab([L, mid, h])))) lo = mid; else hi = mid; } return lo; }
function lchToRgb(c) { var L = Math.min(1, Math.max(0, c[0])); var C = Math.min(c[1], maxChroma(L, c[2])); return oklabToLinRgb(lchToLab([L, C, c[2]])).map(function (v) { return fromLin(Math.min(1, Math.max(0, v))); }); }
function cuspL(h) { var best = 0.5, bestC = -1; for (var L = 0.2; L < 0.985; L += 0.01) { var c = maxChroma(L, h); if (c > bestC) { bestC = c; best = L; } } return best; }
function hexToRgb(hex) { var n = parseInt(hex.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
function rgbToHex(rgb) { return "#" + rgb.map(function (v) { return Math.round(v * 255).toString(16).padStart(2, "0"); }).join(""); }
function derive(hex, bgRgb) {
  var baseLab = rgbToOklab(hexToRgb(hex)), base = labToLch(baseLab), grey = base[1] < 0.04;
  var up = (base[2] - RED_HUE + 360) % 360, d = up <= RULE.split - RED_HUE ? -up : 360 - up;
  var step = grey ? 0 : Math.sign(d) * Math.min(Math.abs(d), RULE.turn);
  var overHue = grey ? RED_HUE : (base[2] + step + 360) % 360;
  var L = base[0] + (cuspL(overHue) - base[0]) * RULE.darken;
  var rel = grey ? 0.6 : Math.min(1, base[1] / Math.max(1e-6, maxChroma(base[0], base[2])));
  var target = rel + (1 - rel) * RULE.strength, gap = RULE.minDiff;
  var darkerL = base[0] - Math.max(base[0] - L, gap);
  var lighter = (Math.abs(step) >= 10 && L - base[0] >= gap && base[0] + gap <= 0.9) || darkerL < 0.3;
  var newL = lighter ? base[0] + Math.max(L - base[0], gap) : darkerL;
  var over = lchToRgb([newL, target * maxChroma(newL, overHue), overHue]);
  var a = baseLab, b = rgbToOklab(bgRgb), t = RULE.dim;
  var dimLab = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  if (Math.abs(dimLab[0] - a[0]) < gap) {
    var away = b[0] > a[0] ? 1 : b[0] < a[0] ? -1 : (b[0] < 0.5 ? 1 : -1), tL = b[0] + away * gap;
    if (tL >= 0.05 && tL <= 0.98 && Math.abs(tL - a[0]) >= gap) dimLab = [tL, a[1] * (1 - t), a[2] * (1 - t)];
  }
  var dim = oklabToLinRgb(dimLab).map(function (v) { return fromLin(Math.min(1, Math.max(0, v))); });
  return { dim: rgbToHex(dim), over: rgbToHex(over) };
}

// ---- State ----
var $ = function (id) { return document.getElementById(id); };
var app = $("app");
// ---- Motion ("Motion can be switched off in the app"): Animerat or Stilla, following the system until the switch is
// first clicked; the sketch bar's box stands in for the system's setting. ----
var reduceMq = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : null;
$("simReduce").checked = !!reduceMq && reduceMq.matches;
app.dataset.appMotion = "system";
function systemStill() { return $("simReduce").checked; }
function still() { return app.classList.contains("still"); }
// A label's word in force: the one whose data-v matches.
function showWord(label, v) { Array.prototype.forEach.call(label.children, function (w) { w.classList.toggle("on", w.dataset.v === v); }); }
function applyMotion() {
  var m = app.dataset.appMotion; app.classList.toggle("still", m === "off" || (m === "system" && systemStill()));
  var v = still() ? "off" : "on", name = v === "on" ? "Animerat" : "Stilla";
  Array.prototype.forEach.call(document.querySelectorAll(".motion-label"), function (l) { showWord(l, v); });
  Array.prototype.forEach.call(document.querySelectorAll(".motion-btn"), function (b) { b.setAttribute("aria-label", "Rörelse: " + name + ". Klicka för att byta."); });
}
Array.prototype.forEach.call(document.querySelectorAll(".motion-btn"), function (b) {
  b.addEventListener("click", function () {
    app.dataset.appMotion = still() ? "on" : "off"; applyMotion();
    if ($("obMotion").contains(b)) $("obMotion").classList.add("clicked");
  });
});
$("simReduce").addEventListener("change", applyMotion);
applyMotion();
// Janitor work has a monthly salary (its hours move the balance, not the pay); the others a rate per hour.
var profiles = [{ id: "v", name: "Vaktmästare", balance: true, salary: 2000 }, { id: "u", name: "Utveckling", rate: 24 }];
var onScreen = "v", running = null; // running: { profile, start }
var balance = 270, used = 2280, pay = 0; // minutes, minutes, euro (worked out by payNow once the pay is set up)
var shown = { balance: 270, used: 2280, pay: 0 };
// The ceiling's hours in the order they were worked, each piece with its profile; `used` is their sum.
var usedLog = [{ p: "u", mins: 2280 }];
// The pay estimate ("A pay estimate per profile"): each salary in force today, plus each rate in force times its profile's
// hours in the ceiling this month; janitor's hours move the balance, not the pay.
function payNow() {
  var sum = 0;
  profiles.forEach(function (q) {
    var v = q.pay && inForce(q.pay.hist, isoDay(new Date()));
    if (v === undefined) return;
    if (q.pay.kind === "salary") sum += v;
    else sum += v * usedLog.reduce(function (a, x) { return a + (x.p === q.id ? x.mins : 0); }, 0) / 60;
  });
  return Math.round(sum);
}
function addUsed(id, mins) {
  var last = usedLog[usedLog.length - 1];
  if (last && last.p === id) last.mins += mins; else usedLog.push({ p: id, mins: mins });
}
// Sketch only: the toolbar's slider adds hours as the profile on screen (the first other profile when the balance
// profile is on screen), and takes them away from the latest worked.
function setUsed(total) {
  var diff = total - used, q = prof(onScreen);
  if (q.balance) q = activeProfiles().filter(function (x) { return !x.balance; })[0] || prof("u");
  if (diff > 0) addUsed(q.id, diff);
  while (diff < 0 && usedLog.length) {
    var last = usedLog[usedLog.length - 1], cut = Math.min(last.mins, -diff);
    last.mins -= cut; diff += cut; if (!last.mins) usedLog.pop();
  }
  used = total;
}
// The ceiling's minutes up to `upTo`, in the order worked, as runs that are lit (worked by profile `id`) or faded
// (worked by any other): [{ from, to, lit }]. Neighbouring pieces of the same kind are one run.
function wheelRuns(id, upTo) {
  var at = 0, runs = [];
  usedLog.forEach(function (e) {
    var from = at, to = Math.min(at + e.mins, upTo), lit = e.p === id, last = runs[runs.length - 1];
    at += e.mins;
    if (to <= from) return;
    if (last && last.lit === lit) last.to = to; else runs.push({ from: from, to: to, lit: lit });
  });
  return runs;
}
var DAY = ["sön", "mån", "tis", "ons", "tor", "fre", "lör"];
function mk(dayOffset, sh, sm, eh, em, p, brk) {
  var d = new Date(); d.setDate(d.getDate() - dayOffset);
  var s = new Date(d); s.setHours(sh, sm, 0, 0); var e = new Date(d); e.setHours(eh, em, 0, 0);
  return { start: s, end: e, profile: p, brk: brk || 0 };
}
var entries = [mk(1, 13, 5, 15, 40, "v"), mk(1, 7, 58, 12, 10, "v", 20), mk(2, 17, 30, 19, 0, "u"), mk(2, 12, 45, 15, 20, "v"),
               mk(2, 8, 2, 12, 0, "v"), mk(3, 13, 0, 16, 5, "v", 15), mk(3, 8, 10, 12, 5, "v"),
               mk(28, 8, 0, 14, 30, "v", 30), mk(29, 7, 45, 13, 50, "v"), mk(52, 8, 5, 14, 15, "v")];

// ---- Formatting ----
function hm(mins) { var s = mins < 0 ? "−" : mins > 0 ? "+" : ""; mins = Math.abs(Math.round(mins)); return s + Math.floor(mins / 60) + ":" + String(mins % 60).padStart(2, "0"); }
function hmPlain(mins) { mins = Math.max(0, Math.round(mins)); return Math.floor(mins / 60) + ":" + String(mins % 60).padStart(2, "0"); }
function clock(d) { return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }
function dur(e) { return Math.round((e.end - e.start) / 60000) - e.brk; }
var SHORT_MINS = 5;   // a stopped entry this short or shorter has its length in red in both lists
function prof(id) { for (var i = 0; i < profiles.length; i++) if (profiles[i].id === id) return profiles[i]; return profiles[0]; }

// ---- Colours: each profile carries a base and a neon; the figures follow the profiles ----
var GREY = "#9aa3ae", GREY_OVER = "#e2e6eb";   // the wheel while the balance profile is on screen: grey, over it a light grey
function balanceProfile() { for (var i = 0; i < profiles.length; i++) if (profiles[i].balance) return profiles[i]; return profiles[0]; }
function pairFor(base, over) { var s = derive(base, panelBg()); return { base: base, dim: s.dim, over: over || s.over, suggested: s.over }; }
function baseColour(h) { var L = cuspL(h); return rgbToHex(lchToRgb([L + (NEON.mid - L) * NEON.pull, maxChroma(L, h) * NEON.keep, h])); }
function neonColour(h) { var o = (h + 180) % 360, L = cuspL(o); return rgbToHex(lchToRgb([L, maxChroma(L, o) * NEON.over, o])); }
// The OKLCH hue of the colour at a place on the picker's strip, and the place on the strip of an OKLCH hue's neon.
function stripHue(strip) { return labToLch(rgbToOklab(hsvToRgb(strip, 1, 1)))[2]; }
function stripOf(h) { var L = cuspL(h), c = lchToRgb([L, maxChroma(L, h), h]); return rgbToHsv(c[0], c[1], c[2])[0]; }
function setHue(q, h) { q.hue = h; q.strip = stripOf(h); q.colour = baseColour(h); }
function profPair(q) { return pairFor(q.colour, neonColour(q.hue)); }
// The bar is always the balance profile's; the wheel is the profile on screen's, or grey for the balance profile.
// While a profile's colour picker is open, the wheel is that profile's instead.
function resolved(which) {
  if (which === "bar") return profPair(balanceProfile());
  var q = prof(pick && !pick.el.hidden && pick.owner ? pick.owner : onScreen); return q.balance ? pairFor(GREY, GREY_OVER) : profPair(q);
}
function applyColours() {
  var w = resolved("wheel");
  app.style.setProperty("--wheel-base", w.base); app.style.setProperty("--wheel-over", w.over);
  app.style.setProperty("--flex-base", profPair(balanceProfile()).base);
}
// A profile's colour for what is happening now: its neon (the running ring, the status dot, the label).
function profColour(id) { return profPair(prof(id)).over; }
// Where a profile stands: past its line when the balance is in plus, or the ceiling is passed; at 0 it is not.
function standsOver(id) { CEILING = monthCeiling(); return prof(id).balance ? Math.round(balance) > 0 : used > CEILING; }
// Its letter, its small circle and the focus rings follow where it stands: the letter in the neon past the
// line and in the base colour before it, the circle's ring in the other.
function stateColours(id) { var p = profPair(prof(id)); return standsOver(id) ? { letter: p.over, ring: p.base } : { letter: p.base, ring: p.over }; }
// A new profile's hue: the middle of the largest gap between the hues in use, each profile using two, its own and
// the opposite one its neon has (a random pick between equal gaps).
function nextProfileHue(others) {
  if (!others.length) return NEON.start;
  var hues = [];
  others.forEach(function (id) { var h = prof(id).hue; hues.push(h, (h + 180) % 360); });
  hues.sort(function (a, b) { return a - b; });
  var best = [], bestGap = -1;
  for (var i = 0; i < hues.length; i++) {
    var a = hues[i], b = i + 1 < hues.length ? hues[i + 1] : hues[0] + 360, gap = b - a;
    if (gap > bestGap + 0.5) { best = [a + gap / 2]; bestGap = gap; }
    else if (Math.abs(gap - bestGap) <= 0.5) best.push(a + gap / 2);
  }
  return best[Math.floor(Math.random() * best.length)] % 360;
}
function recolour() { applyColours(); drawFigures(); drawControls(); }

// The controls: start and stop, the light, the undo, the tip, lengths, the break and the profile popup.
"use strict";

// ---- Controls ----
function drawControls() {
  drawPie();
  var p = prof(onScreen);
  $("profileDot").textContent = p.name.charAt(0).toUpperCase();
  $("profileDot").classList.toggle("waiting", onboarding || app.classList.contains("locked") && $("profileDot").classList.contains("waiting"));
  $("profileDot").style.color = stateColours(onScreen).letter;
  app.style.setProperty("--accent", profColour(onScreen));
  app.style.setProperty("--state", stateColours(onScreen).letter);
  if (running) app.style.setProperty("--run", profColour(running.profile));
  $("profileBtn").setAttribute("aria-disabled", "false");   // it always opens: the profiles, or "Skapa ny profil" alone
  var mine = running && running.profile === onScreen;
  swapText($("startLabel"), function (el) { el.textContent = mine ? "Stoppa jobb" : "Starta jobb"; });
  $("startBtn").classList.toggle("running", !!mine);
  $("pauseBtn").disabled = !mine;
  $("exportBtn").disabled = $("importBtn").disabled = !!running; // no handover while any job runs
  if (!mine) closePause();
  refreshTip();
  swapText($("status"), function (st) {
    st.textContent = "";
    if (running) { var dot = document.createElement("span"); dot.className = "live"; dot.textContent = "● "; st.append(dot, prof(running.profile).name + " pågår sedan " + clock(running.start)); }
  });
}
// A text that changes swaps at once; an unchanged text is left alone.
function swapText(el, fill) {
  var probe = el.cloneNode(true); fill(probe);
  if (probe.innerHTML === el.innerHTML) return;
  fill(el);
}
// The pointer light: the position goes into two CSS variables, at most once a frame.
(function () {
  var c = document.querySelector(".controls"), x = 0, y = 0, queued = false;
  c.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    x = e.clientX; y = e.clientY; c.classList.add("lit");
    if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; c.style.setProperty("--mx", x + "px"); c.style.setProperty("--my", y + "px"); }); }
  });
  c.addEventListener("pointerleave", function () { c.classList.remove("lit"); });
})();
function stopRunning() {
  // Sketch only: a job not given a real start is made to look 2 h 15 long, but never reaching back past where the
  // newest entry ends, so quick starts and stops give short entries in a row, never overlapping ones
  var r = running, end = new Date(), start = r.real ? r.start : new Date(Math.max(end.getTime() - 135 * 60000, entries.length ? +entries[0].end : 0));
  entries.unshift({ start: start, end: end, profile: r.profile, brk: r.brk || 0, how: r.how, reason: r.reason });
  running = null;
  var p = prof(r.profile), t = { balance: balance, used: used };
  if (p.balance) t.balance = balance + 15; else { t.used = used + 135; addUsed(p.id, 135); }
  t.pay = payNow();
  balance = t.balance; used = t.used; pay = t.pay; syncSim();
  drawEntries(true); settleScale(Math.abs(t.balance), true); tweenTo(t); drawControls();
}
$("startBtn").addEventListener("click", function () {
  var snap = snapshot(), at = clock(new Date()), label;
  if (running && running.profile === onScreen) { stopRunning(); label = "stopp " + at; }
  else if (running) { var was = prof(running.profile).name; stopRunning(); running = { profile: onScreen, start: new Date() }; label = "byte " + at + " (" + was + " → " + prof(onScreen).name + ")"; }
  else { running = { profile: onScreen, start: new Date() }; label = "start " + at; }
  offerUndo(label, snap);
  drawControls(); drawEntries(false);
});

// ---- Undo: only the latest click, only within its minute ----
var undo = null;   // { label, snap, timer }
function snapshot() {
  return { running: running ? { profile: running.profile, start: running.start, brk: running.brk || 0, real: running.real } : null,
           n: entries.length, balance: balance, used: used, pay: pay, log: JSON.stringify(usedLog) };
}
function undoMs() {
  var v = getComputedStyle(document.documentElement).getPropertyValue("--undo-time").trim();
  var n = parseFloat(v); if (!n) return 15000;
  return /ms$/.test(v) ? n : n * 1000;   // "15s" and "15000ms" both work
}
function offerUndo(label, snap) {
  if (undo) { clearTimeout(undo.timer); cancelAnimationFrame(undo.raf); }
  var b = $("undoBtn");
  // One clock: the deadline. The fade's end and a backup timer both end the undo, and a press checks the deadline,
  // since a browser may delay timers in a hidden window.
  var ms = undoMs();
  undo = { label: label, snap: snap, deadline: performance.now() + ms, timer: setTimeout(clearUndo, ms + 50), raf: 0 };
  b.disabled = false; b.style.setProperty("--undo-fill", profColour(onScreen));
  b.classList.remove("live"); void b.offsetWidth; b.classList.add("live");   // restart the shrink
}
function clearUndo() {
  if (undo) { clearTimeout(undo.timer); cancelAnimationFrame(undo.raf); } undo = null;
  var b = $("undoBtn"); b.disabled = true; b.classList.remove("live");
  if (tipFor === "undo") { tipPt = null; refreshTip(); }
}
// A reload may bring the button back as the browser left it; the page sets its own state from the start.
$("undoBtn").disabled = true;
function undoExpired() { return !undo || performance.now() >= undo.deadline; }
$("undoBtn").addEventListener("animationend", function (e) { if (e.animationName === "undo-fade") clearUndo(); });
document.addEventListener("visibilitychange", function () { if (undo && undoExpired()) clearUndo(); });
$("undoBtn").addEventListener("click", function () {
  if (undoExpired()) { clearUndo(); return; }
  var s = undo.snap;
  running = s.running;
  while (entries.length > s.n) entries.shift();
  balance = s.balance; used = s.used; pay = s.pay; usedLog = JSON.parse(s.log); syncSim();
  drawEntries(false); settleScale(Math.abs(balance), true); tweenTo({ balance: balance, used: used, pay: pay });
  clearUndo(); drawControls();
});
// The warning label: appears at once on pointer enter, follows the pointer, shows under the button on keyboard focus.
var tipPt = null, tipFocus = null, tipFor = "start";   // tipFocus: which button has keyboard focus, if any
function tipText() {
  if (tipFor === "import" || tipFor === "rcimport") return "från fil";
  if (tipFor === "undo") return undo ? "Ångra: " + undo.label : "";
  return running && running.profile !== onScreen ? "stoppar " + prof(running.profile).name : "";
}
function refreshTip() {
  var tip = $("tip"), txt = tipText();
  // With the pointer gone, the label belongs to the button with keyboard focus, if there is one.
  if (!tipPt) { if (tipFocus) { tipFor = tipFocus; txt = tipText(); } else txt = ""; }
  if (!txt) { tip.classList.remove("show"); return; }
  tip.textContent = txt; tip.style.setProperty("--tipc", tipFor === "start" ? profColour(running.profile) : profColour(onScreen)); tip.classList.add("show");
  // By the pointer: to its right, centred on its height. With keyboard focus: under the button.
  if (tipPt) { tip.style.left = "calc(" + tipPt.x + "px + var(--tip-x))"; tip.style.top = "calc(" + tipPt.y + "px + var(--tip-y))"; tip.style.translate = "0 -50%"; }
  else { var r = $({ undo: "undoBtn", start: "startBtn", import: "obImport", rcimport: "rcImport" }[tipFor]).getBoundingClientRect(); tip.style.left = r.left + "px"; tip.style.top = "calc(" + r.bottom + "px + var(--tip-focus-gap))"; tip.style.translate = "0 0"; }
}
[["startBtn", "start"], ["undoBtn", "undo"], ["obImport", "import"], ["rcImport", "rcimport"]].forEach(function (pair) {
  var b = $(pair[0]);
  ["pointerenter", "pointermove"].forEach(function (ev) {
    b.addEventListener(ev, function (e) { if (e.pointerType === "touch") return; tipFor = pair[1]; tipPt = { x: e.clientX, y: e.clientY }; refreshTip(); });
  });
  b.addEventListener("pointerleave", function () { tipPt = null; refreshTip(); });
  // Only keyboard focus anchors the label under a button; a mouse click does not.
  b.addEventListener("focus", function () { if (b.matches(":focus-visible")) { tipFocus = pair[1]; refreshTip(); } });
  b.addEventListener("blur", function () { if (tipFocus === pair[1]) tipFocus = null; refreshTip(); });
});
window.addEventListener("scroll", function () { if (!tipPt) refreshTip(); }, { passive: true });

// A length in words, the unit against its number: "5min", "1h 20min", "23h" ("Entering a length of time").
function lengthText(mins) {
  var a = Math.abs(Math.round(mins)), h = Math.floor(a / 60), m = a % 60;
  return (h ? h + "h" : "") + (h && m ? " " : "") + (m || !h ? m + "min" : "");
}
// Only these characters reach a length field, and only in its shape: anything else typed or pasted does not appear,
// and a keystroke that would break the shape (a third digit of minutes) is refused.
// A field takes only what its value can hold: a change that does not fit is undone, the caret kept where it was. A
// letter made in two steps, "´" then "e", is checked once it is whole. Called before the field's other listeners.
function takesOnly(input, fits) {
  var kept = input.value, composing = false;
  function check() {
    if (composing || fits.test(input.value)) return;
    var at = Math.max(0, input.selectionStart - (input.value.length - kept.length)); input.value = kept; input.setSelectionRange(at, at);
  }
  input.addEventListener("beforeinput", function () { if (!composing) kept = input.value; });
  input.addEventListener("input", check);
  input.addEventListener("compositionstart", function () { kept = input.value; composing = true; });
  input.addEventListener("compositionend", function () { composing = false; check(); });
}
var AMOUNT = /^(\d[\d\s]*)?([.,]\d*)?$/, PERSON = /^[\p{L}\p{M} .'’-]*$/u;
function keepOnly(input, allowed, shape) {
  var last = "";
  input.addEventListener("input", function () {
    var kept = this.value.split("").filter(function (c) { return allowed.test(c); }).join("");
    if (!shape.test(kept)) kept = last;
    if (kept !== this.value) { var at = Math.max(0, this.selectionStart - (this.value.length - kept.length)); this.value = kept; this.setSelectionRange(at, at); }
    last = kept;
  });
  input.addEventListener("focus", function () { last = this.value; });
}
// A break: minutes alone, up to three digits, or hours and minutes, two digits each, the minutes at most 59.
keepOnly($("pauseInput"), /[0-9:]/, /^(\d{0,3}|\d{0,2}:([0-5]\d?)?)$/);
// "Lägg till paus": a length typed in place ("45" is minutes, "1:20" is hours and minutes).
function readLength(s) {
  s = s.trim(); var m = /^(\d{1,2}):(\d{1,2})$/.exec(s), n = /^\d{1,3}$/.exec(s);
  if (m) return +m[1] * 60 + +m[2]; if (n) return +s; return null;
}
function closePause() { $("pauseField").hidden = true; $("pauseBtn").hidden = false; $("pauseInput").value = ""; $("pauseReading").textContent = ""; }
// The field holds the running entry's whole break: it opens on what is there ("20", "1:20"), selected, so typing
// replaces it; Enter sets the new total, a lower number taking time back; Esc or a click away drops it. A length
// too long for the entry is refused: the field stays open, reading "för lång paus", until fixed or dropped.
function lengthField(m) { return m >= 60 ? Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0") : m ? String(m) : ""; }
$("pauseBtn").addEventListener("click", function () {
  $("pauseInput").style.width = $("pauseBtn").getBoundingClientRect().width + "px";   // the field takes the button's place exactly
  $("pauseBtn").hidden = true; $("pauseField").hidden = false;
  var inp = $("pauseInput"); inp.value = lengthField(running ? running.brk || 0 : 0);
  $("pauseReading").textContent = inp.value ? lengthText(readLength(inp.value)) : "";
  inp.focus(); inp.select();
});
$("pauseInput").addEventListener("keydown", function (e) { if (e.key === "Escape") { e.stopPropagation(); closePause(); } });
$("pauseInput").addEventListener("blur", function () { setTimeout(function () { if (!$("pauseField").hidden) closePause(); }, 0); });
$("pauseInput").addEventListener("input", function () {
  var v = readLength(this.value); $("pauseReading").textContent = v === null ? "" : lengthText(v);
});
$("pauseField").addEventListener("submit", function (e) { e.preventDefault(); keepPause(); });
function keepPause() {
  var v = readLength($("pauseInput").value);
  if (v === null || !running) { closePause(); return; }
  var was = running.brk || 0;
  if (v === was) { closePause(); return; }
  if (v > 135) { $("pauseReading").textContent = "för lång paus"; return; }
  var snap = snapshot();
  running.brk = v; closePause();
  offerUndo(was ? "paus " + lengthText(was) + " → " + lengthText(v) : "paus " + lengthText(v), snap); drawControls();
}

// The profile button opens the popup of the profiles; with only one profile not archived, the popup holds "Ny
// profil…" alone, which opens the menu on Profiler with the name field ready.
$("profileBtn").addEventListener("click", function () {
  var list = $("popupList"); clear(list);
  if (activeProfiles().length < 2) {
    var nb = document.createElement("button"); nb.type = "button"; nb.className = "pop-new"; nb.textContent = "Skapa ny profil";
    nb.addEventListener("click", function () { $("scrim").hidden = true; setMenu(true); openNew(); });
    list.appendChild(nb); $("scrim").hidden = false; return;
  }
  activeProfiles().forEach(function (q) {
    var b = document.createElement("button"); b.type = "button"; if (q.id === onScreen) b.setAttribute("aria-current", "true");
    var d = document.createElement("span"); d.className = "mini-dot"; d.textContent = q.name.charAt(0).toUpperCase(); d.style.color = stateColours(q.id).letter; d.style.borderColor = stateColours(q.id).ring;
    b.append(d, q.name + (running && running.profile === q.id ? "  ●" : ""));
    b.addEventListener("click", function () { onScreen = q.id; $("scrim").hidden = true; recolour(); });
    list.appendChild(b);
  });
  $("scrim").hidden = false;
});
$("scrim").addEventListener("click", function (e) { if (e.target === this) this.hidden = true; });
function toast(msg) { $("toast").textContent = msg; clearTimeout(toast.t); toast.t = setTimeout(function () { $("toast").textContent = ""; }, 2200); }

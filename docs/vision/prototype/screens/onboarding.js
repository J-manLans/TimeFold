// The onboarding and the recovery screen, on the locked panel.
"use strict";

// ---- The onboarding: the menu's panel, locked open, at the first start ----
var onboarding = false;
var ownerName = "";   // the owner's name for the report, kept in the record; empty on a record from before it was asked
function obStep(name) {
  Array.prototype.forEach.call(document.querySelectorAll(".ob-step"), function (st) { st.classList.toggle("on", st.dataset.step === name); });
  var focus = { choice: "obFresh", balance: "obBal", owner: "obOwner", name: "obName" }[name];
  if (focus) setTimeout(function () { $(focus).focus(); }, 0);
}
// The balance as typed: a length as in "Lägg till paus", with a sign in front and up to three digits of hours.
function readBalance(s) {
  var m = /^([+-]?)(?:(\d{1,3}):(\d{1,2})|(\d{1,3}))$/.exec(s.trim());
  if (!m) return null;
  var mins = m[4] !== undefined ? +m[4] : +m[2] * 60 + +m[3];
  return m[1] === "-" ? -mins : mins;
}
// The balance profile's colour for where a balance stands: the neon in plus, the base at 0 or below.
function obColour(v) { var p = profPair(balanceProfile()); return v > 0 ? p.over : p.base; }
function startOnboarding() {
  onboarding = true;
  entries = []; balance = 0; used = 0; usedLog = []; pay = 0; shown.balance = 0; shown.used = 0; shown.pay = 0;
  running = null; onScreen = balanceProfile().id; syncSim(); settleScale(0, false);
  $("obBal").value = ""; $("obBalRead").textContent = ""; $("obOwner").value = ""; $("obName").value = ""; ownerName = "";
  $("obBal").style.color = $("obOwner").style.color = $("obName").style.color = obColour(0);
  $("recover").hidden = true; $("copyLabel").hidden = true; recoverKind = null;
  $("obMotion").hidden = !still(); $("obMotion").classList.remove("clicked");
  $("onboard").hidden = false; $("menu").classList.add("onboarding", "ob-solid");
  setMenu(true); $("menuBody").inert = true;
  drawEntries(false); recolour(); obStep("choice");
}
// The balance: a sign, then minutes alone or hours and minutes, up to three digits of hours, the minutes at most 59.
keepOnly($("obBal"), /[0-9:+\-]/, /^[+-]?(\d{0,3}|\d{0,3}:([0-5]\d?)?)$/);
$("obBal").addEventListener("input", function () {
  var v = readBalance(this.value), s = this.value.trim();
  var sign = s.charAt(0) === "-" ? -1 : 1;
  this.style.color = $("obOwner").style.color = $("obName").style.color = obColour(v !== null ? v : sign < 0 ? -1 : /[1-9]/.test(s) ? 1 : 0);
  $("obBalRead").textContent = v === null ? "" : (v < 0 ? "−" : v > 0 ? "+" : "") + lengthText(v);
});
// The dashboard takes a balance on Enter, counting to it as it does at a stop.
function obSetBalance(v) {
  if (v === balance) return;
  balance = v; syncSim(); settleScale(Math.abs(v), true); tweenTo({ balance: v, used: used, pay: pay });
}
$("obFresh").addEventListener("click", function () { obStep("balance"); });
$("obBal").addEventListener("keydown", function (e) {
  if (e.key === "Enter") { e.preventDefault(); var v = readBalance(this.value); if (v !== null) { obSetBalance(v); obStep("owner"); } }
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); obSetBalance(0); obStep("choice"); }
});
takesOnly($("obOwner"), PERSON);
$("obOwner").addEventListener("keydown", function (e) {
  if (e.key === "Enter") { e.preventDefault(); if (this.value.trim()) { ownerName = this.value.trim(); obStep("name"); } }
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); obStep("balance"); }
});
$("obName").addEventListener("keydown", function (e) {
  if (e.key === "Enter") { e.preventDefault(); if (this.value.trim()) finishOnboarding(this.value.trim()); }
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); obStep("owner"); }
});
// The ending: the text fades, the panel shrinks into the menu button, the light sweeps across the button block, and
// then, after --ob-letter-delay, the letter fades in, the last thing; nothing can be pressed until it has.
function finishOnboarding(name) {
  balanceProfile().name = name; obStep(null); app.classList.add("locked");
  var css = getComputedStyle(app), secs = function (n) { return still() ? 0 : parseFloat(css.getPropertyValue(n)) * 1000 || 0; };
  var fade = secs("--speed-ui"), shrink = secs("--speed-menu"), delay = secs("--ob-letter-delay"), arrive = secs("--ob-letter-fade");
  var frostIn = secs("--ob-frost-in");
  // The text fades; the solid panel turns to frost; then the panel shrinks into the menu button.
  setTimeout(function () {
    $("menu").classList.add("ob-frosting"); $("menu").classList.remove("ob-solid");
    setTimeout(function () { $("menu").classList.remove("ob-frosting"); closing(); }, frostIn);
  }, fade);
  function closing() {
    onboarding = false; setMenu(false);
    setTimeout(function () {
      $("menu").classList.remove("onboarding"); $("onboard").hidden = true;
      // The light sweeps across the block, and the letter fades in --ob-letter-delay after the light is gone, timed
      // from the sweep's start so a negative delay starts it while the light is still leaving. The screen unlocks once
      // both are done.
      setTimeout(function () {
        var sweepDone = false, letterDone = false, unlock = function () { if (sweepDone && letterDone) app.classList.remove("locked"); };
        sweep(secs("--ob-sweep"), function () { sweepDone = true; unlock(); });
        var gone = still() ? 0 : secs("--ob-sweep") + secs("--ob-sweep-fade");
        setTimeout(function () {
          $("profileDot").classList.add("arriving"); $("profileDot").classList.remove("waiting"); drawControls();
          setTimeout(function () { $("profileDot").classList.remove("arriving"); letterDone = true; unlock(); }, arrive);
        }, Math.max(0, gone + delay));
      }, secs("--ob-sweep-delay"));
    }, shrink);
  }
}
// The pointer light crosses the button block once, left to right, at its middle, fading in at the start and out at the
// end: the same light, moved by the app instead of the pointer, small at the edges (--ob-sweep-ends), growing toward
// the block's middle (--ob-sweep-grow) and shrinking again past it, arcing down from above the block's middle to below
// it (--ob-sweep-rise, --ob-sweep-drop). Used once, at the onboarding's end.
function sweep(duration, done) {
  if (still()) { done(); return; }
  var c = document.querySelector(".controls"), b = document.querySelector(".block").getBoundingClientRect();
  var css = getComputedStyle(app), reach = parseFloat(css.getPropertyValue("--glow-r")) || 70;
  var grow = parseFloat(css.getPropertyValue("--ob-sweep-grow")) || 1, ends = parseFloat(css.getPropertyValue("--ob-sweep-ends")) || 1;
  var rise = parseFloat(css.getPropertyValue("--ob-sweep-rise")) || 0, drop = parseFloat(css.getPropertyValue("--ob-sweep-drop")) || 0;
  var from = b.left - reach * ends, to = b.right + reach * ends, middle = b.top + b.height / 2, t0 = performance.now();
  var top = middle - rise, bottom = middle + drop;
  c.style.setProperty("--my", top + "px"); c.style.setProperty("--mx", from + "px"); c.classList.add("lit");
  (function step(now) {
    var k = duration ? Math.min(1, (now - t0) / duration) : 1, e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    c.style.setProperty("--mx", from + (to - from) * e + "px");
    c.style.setProperty("--my", top + (bottom - top) * (1 - Math.pow(1 - e, 2)) + "px");
    c.style.setProperty("--glow-r", reach * (ends + (grow - ends) * Math.sin(Math.PI * e)) + "px");
    if (k < 1) { requestAnimationFrame(step); return; }
    // The end: the light shrinks to nothing where it stands, over --ob-sweep-fade, so no fade lagging behind can flash.
    // Only once it is gone does it lose its strength and take its usual size back.
    var out = (parseFloat(css.getPropertyValue("--ob-sweep-fade")) || 0) * 1000, t1 = performance.now(), last = reach * ends;
    (function shrink(now) {
      var q = out ? Math.min(1, (now - t1) / out) : 1;
      c.style.setProperty("--glow-r", last * (1 - q) + "px");
      if (q < 1) { requestAnimationFrame(shrink); return; }
      // Gone: what comes next can start now, while the light loses its strength and takes its size back unseen.
      done();
      c.classList.remove("lit");
      setTimeout(function () { c.style.removeProperty("--glow-r"); }, 2 * (parseFloat(css.getPropertyValue("--speed-ui")) || 0.2) * 1000);
    })(t1);
  })(t0);
}
$("simOnboard").addEventListener("click", startOnboarding);

// ---- A record that cannot be read: the locked panel offers the newest copy, which the dashboard shows ----
var DAYS_LONG = ["söndag", "måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag"];
var MONTHS = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
var recoverKind = null;
// kind: "copy" (the file is broken and yesterday's copy is offered), "bare" (broken, no copy yet), "newer" (too new).
function startRecovery(kind) {
  recoverKind = kind; onboarding = true;
  if (kind === "bare" || kind === "newer") {
    entries = []; balance = 0; used = 0; usedLog = []; pay = 0; shown.balance = 0; shown.used = 0; shown.pay = 0;
    running = null; syncSim(); settleScale(0, false); drawEntries(false);
  }
  var copyDay = new Date(Date.now() - 24 * 3600 * 1000);
  var words = {
    // The dashboard sits right of the panel, or above it in a narrow window
    copy: ["Programmet kunde ej startas.", "Din data är korrupt. Dashboarden " + (app.classList.contains("narrow") ? "ovanför" : "till höger") + " visar senaste bra kopian, från " + DAYS_LONG[copyDay.getDay()] + " " + copyDay.getDate() + " " + MONTHS[copyDay.getMonth()] + ".", "Använd kopian", "Inget ändras förrän du väljer."],
    bare: ["Programmet kunde ej startas.", "Din data är korrupt, och appen hann aldrig spara någon kopia, men det hände tidigt: ladda bara om filen du importerade, eller starta om och fyll i för hand om något försvann.", "Starta nytt", "Den skadade filen ersätts när du är klar."],
    newer: NEWER_FILE,
    update: UPDATE.offer
  }[kind];
  $("rcTitle").textContent = words[0]; $("rcLine").textContent = words[1]; $("rcMainLabel").textContent = words[2]; $("rcNote").textContent = words[3];
  $("rcImport").hidden = kind === "newer" || kind === "update"; $("rcLater").hidden = kind !== "update"; $("rcMain").hidden = false;
  $("recover").hidden = false; $("recover").classList.remove("fading"); $("onboard").hidden = true;
  $("menu").classList.add("onboarding", "ob-solid"); setMenu(true); $("menuBody").inert = true; recolour();
  var label = $("copyLabel");
  label.hidden = kind !== "copy"; $("rcNote").hidden = !words[3];
  if (kind === "copy") {
    label.textContent = "Kopia · " + DAY[copyDay.getDay()] + " " + copyDay.getDate() + " " + MONTHS[copyDay.getMonth()].slice(0, 3);
    label.classList.remove("pulse"); void label.offsetWidth; label.classList.add("pulse");
  }
  setTimeout(function () { $("rcMain").focus(); }, 0);
}
// The copy taken, or the onboarding started instead of it. For a newer record the button opens the releases page and
// closes the app, so the installer can replace it; the prototype can only open the page.
$("rcMain").addEventListener("click", function () {
  if (recoverKind === "newer" || recoverKind === "update") { installUpdate(); return; }
  if (recoverKind === "failed") { closePanel(); return; }
  if (recoverKind === "bare") { $("recover").hidden = true; $("onboard").hidden = false; $("obBal").value = ""; $("obOwner").value = ""; $("obName").value = ""; ownerName = ""; $("obBalRead").textContent = ""; obStep("balance"); return; }
  // "Använd kopian": a repair, not a welcome. The panel closes as the menu closes, and the screen is ready at once,
  // the profile's letter back on its button
  var css = getComputedStyle(app), secs = function (n) { return still() ? 0 : parseFloat(css.getPropertyValue(n)) * 1000 || 0; };
  onboarding = false; setMenu(false); $("copyLabel").hidden = true;
  $("profileDot").classList.remove("waiting"); drawControls();
  setTimeout(function () { $("menu").classList.remove("onboarding", "ob-solid"); $("recover").hidden = true; recoverKind = null; }, secs("--speed-menu"));
});
$("simBroken").addEventListener("click", function () { startRecovery("copy"); });
$("simBrokenBare").addEventListener("click", function () { startRecovery("bare"); });
$("simNewer").addEventListener("click", function () { startRecovery("newer"); });
$("simUpdate").addEventListener("click", function () { startRecovery("update"); });
// The panel closes as the menu closes, and the screen is ready at once: "Senare", "Stäng" after a failed update,
// and a finished install, which in the app is the new version starting.
function closePanel() {
  var css = getComputedStyle(app), secs = function (n) { return still() ? 0 : parseFloat(css.getPropertyValue(n)) * 1000 || 0; };
  onboarding = false; setMenu(false); $("profileDot").classList.remove("waiting"); drawControls();
  setTimeout(function () { $("menu").classList.remove("onboarding", "ob-solid"); $("recover").hidden = true; recoverKind = null; }, secs("--speed-menu"));
}
$("rcLater").addEventListener("click", closePanel);
function updateWords(w) {
  $("rcTitle").textContent = w[0]; $("rcLine").textContent = w[1]; $("rcMainLabel").textContent = w[2];
  $("rcMain").hidden = !w[2]; $("rcLater").hidden = true; $("rcNote").textContent = w[3]; $("rcNote").hidden = !w[3];
}
// "Installera": the download, then on Linux the system's password box and on Windows the installer's own window,
// which the prototype cannot show; then the restart, or a failure said in place.
function installUpdate() {
  var newer = recoverKind === "newer";
  recoverKind = "installing"; updateWords(UPDATE.fetching);
  setTimeout(function () {
    if ($("simUpdateEnd").value === "works") { updateWords(UPDATE.restarting); setTimeout(closePanel, 900); return; }
    recoverKind = newer ? "newer" : "failed"; updateWords(newer ? UPDATE.failedNewer : UPDATE.failed); $("rcMain").focus();
  }, UPDATE.secs * 1000);
}

function setMenu(open) {
  if (!open && typeof closePicker === "function") closePicker(false);
  if (openEdit) openEdit.abort();   // an open value or "Ny profil" field never outlives the menu
  if (open) { selectTab("profiler"); renderMenu(); }
  if ($("menu").classList.contains("open") !== open && !still()) $("menu").classList.add("moving");
  $("menu").classList.toggle("open", open); $("menuBody").inert = !open;
  document.querySelector(".controls").classList.toggle("menu-open", open);
  $("menuBtn").setAttribute("aria-expanded", String(open)); $("menuBtn").setAttribute("aria-label", open ? "Stäng menyn" : "Öppna menyn");
}
["transitionend", "transitioncancel"].forEach(function (type) {
  $("menu").addEventListener(type, function (e) { if (e.target === $("menu") && e.propertyName === "clip-path") $("menu").classList.remove("moving"); });
});
$("menuBtn").addEventListener("click", function () { setMenu(!$("menu").classList.contains("open")); });

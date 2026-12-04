// The menu: closing it, names, tabs, the calendars, locked values, the colour picker, the flex days and Rapport.
"use strict";

// A click anywhere outside the open menu closes it, as Esc does; "Visa alla" and its popup keep it open, so closing
// the popup comes back to the menu.
document.addEventListener("pointerdown", function (e) {
  if (e.target === $("moreBtn") || $("allPop").contains(e.target) || $("edPop").contains(e.target)) return;
  if ($("report").contains(e.target)) return;   // the print dialog, in the app
  if ($("menu").classList.contains("open") && !onboarding && !$("menu").contains(e.target)) setMenu(false);
});
// Esc closes an open "Ändra" or the "Visa alla" popup first, wherever the focus is, and only the next Esc the menu.
document.addEventListener("keydown", function (e) {
  if (e.key !== "Escape" || onboarding) return;
  if (!$("report").hidden) { closeReport(); return; }
  if (!$("impScrim").hidden) { closeImport(); return; }
  if (openEdit) { e.preventDefault(); openEdit.escape(); return; }
  if (!$("edPop").hidden) { closeEdit(); markPicked(null); return; }
  if (!$("allPop").hidden) { $("allPop").hidden = true; return; }
  setMenu(false); $("scrim").hidden = true; $("allPop").hidden = true;
});
// "Ny profil" turns into the name field in its own place, as "Ändra" does; Enter makes the profile and unfolds its
// row, and Esc or a click outside turns the field back into the button.
var newEdit = { wrap: $("newLine"), abort: closeNew, escape: function () { closeNew(); $("addProfile").focus(); } };
function openNew() {
  if (openEdit && openEdit !== newEdit) openEdit.abort();
  openEdit = newEdit;
  $("addProfile").hidden = true; $("newName").hidden = false; $("newKeys").hidden = false;
  $("newName").value = ""; $("newWarn").hidden = true; $("newName").focus();
}
function closeNew() {
  $("newName").hidden = true; $("newKeys").hidden = true; $("newWarn").hidden = true; $("addProfile").hidden = false;
  if (openEdit === newEdit) openEdit = null;
}
$("addProfile").addEventListener("click", openNew);
$("newName").addEventListener("input", function () { $("newWarn").hidden = true; capFirst(this); });
// A profile's name starts with a capital, made so as it is typed, the caret left where it was.
function capFirst(inp) {
  var v = inp.value, i = v.search(/\S/);
  if (i < 0 || v.charAt(i) === v.charAt(i).toUpperCase()) return;
  var a = inp.selectionStart, b = inp.selectionEnd;
  inp.value = v.slice(0, i) + v.charAt(i).toUpperCase() + v.slice(i + 1); inp.setSelectionRange(a, b);
}
// Why a name cannot be used, or null: names are compared without case or the spaces around them.
function nameTaken(n, self) {
  var k = n.trim().toLowerCase();
  var q = profiles.filter(function (x) { return x !== self && x.name.trim().toLowerCase() === k; })[0];
  return !q ? null : q.archived ? "Namnet finns bland arkiverade" : "Namnet finns redan";
}
// Whether a profile has any hours: entries, the ceiling's hours or a running entry. One with none can be deleted.
function hasHours(q) {
  return entries.some(function (e) { return e.profile === q.id; }) || usedLog.some(function (x) { return x.p === q.id && x.mins > 0; }) || !!(running && running.profile === q.id);
}
var archOpen = false;
$("archHead").addEventListener("click", function () {
  archOpen = !archOpen; $("archBox").classList.toggle("open", archOpen);
  this.setAttribute("aria-expanded", String(archOpen)); $("archWrap").inert = !archOpen;
});
$("newName").addEventListener("keydown", function (e) {
  if (e.key !== "Enter") return;
  e.preventDefault();
  var n = this.value.trim(); if (!n) return;
  // A name belongs to one profile, active or archived: a taken one is refused, the field kept open with a note.
  var no = nameTaken(n, null);
  if (no) { $("newWarn").textContent = no; $("newWarn").hidden = false; return; }
  var q = { id: "p" + profiles.length + Date.now(), name: n, rate: 0, pay: { kind: "rate", hist: [] }, archived: false };
  setHue(q, nextProfileHue(profiles.map(function (x) { return x.id; })));
  profiles.push(q); closeNew(); openRow = q.id; renderProfiles(); drawControls();
});

// ---- Menu: tabs, counting values locked behind "Ändra", profile rows that open in place ----
function selectTab(name) {
  closeDateCal(false);
  if (name !== "arbetstid" && calUnlocked) { calUnlocked = false; renderCal(); }
  document.querySelectorAll(".tab").forEach(function (b) { b.setAttribute("aria-selected", String(b.dataset.tab === name)); });
  document.querySelectorAll(".tabpanel").forEach(function (pnl) {
    var on = pnl.dataset.panel === name;
    if (on && pnl.hidden) { pnl.hidden = false; pnl.style.animation = "none"; void pnl.offsetWidth; pnl.style.animation = ""; }
    else if (!on) pnl.hidden = true;
  });
}
document.querySelectorAll(".tab").forEach(function (b) { b.addEventListener("click", function () { selectTab(b.dataset.tab); }); });

var MONTHS = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
function isoDay(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function fmtDay(s) { var x = s.split("-"); return (+x[2]) + " " + MONTHS[+x[1] - 1] + " " + x[0]; }
function readHours(s) { s = s.trim(); var m = /^(\d{1,2}):(\d{2})$/.exec(s); if (m) return +m[1] * 60 + +m[2]; if (/^\d{1,2}$/.test(s)) return +s * 60; return null; }
function now(h) { return h[h.length - 1].v; }
profiles.forEach(function (q) {
  q.pay = q.salary ? { kind: "salary", hist: [{ from: "2026-01-01", v: q.salary }] } : { kind: "rate", hist: q.rate ? [{ from: "2026-01-01", v: q.rate }] : [] };
  q.archived = false;
});
pay = shown.pay = payNow();
function activeProfiles() { return profiles.filter(function (q) { return !q.archived; }); }
setHue(balanceProfile(), NEON.start);
profiles.forEach(function (q) { if (!q.colour) setHue(q, nextProfileHue(profiles.filter(function (x) { return x !== q && x.colour; }).map(function (x) { return x.id; }))); });

// ---- What floats in the menu, and the calendar the flex days and the date button share ----
// Places what floats under the button that opened it, or over it without the room, inside the menu on every side.
function placeInMenu(el, anchor) {
  var m = $("menu").getBoundingClientRect(), a = anchor.getBoundingClientRect(), w = el.offsetWidth, ht = el.offsetHeight;
  var left = Math.min(Math.max(8, a.left - m.left), m.width - w - 8);
  var topPos = a.bottom - m.top + 6; if (topPos + ht > m.height - 8) topPos = Math.max(8, a.top - m.top - ht - 6);
  el.style.left = left + "px"; el.style.top = topPos + "px";
}
var MONTH_FULL = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
var LOCK_SHUT = '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>';
var LOCK_OPEN = '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.75-1.4"/>';
var CAL_ICON = '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>';
function lineIcon(paths) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>'; }
function dayDate(key) { var x = key.split("-"); return new Date(+x[0], +x[1] - 1, +x[2]); }
function monthStart(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
// The month nav: ‹ the month ›. Away from its home, the month it opens on, the name wakes up: a click goes back there.
// o: month and home (each a month's 1st), go(month, arrow), which shows a month and puts the focus on that arrow (0 or
// 1), only with days to unlock, lock: { open, toggle }, and, only where the months end, first and last: the arrow past
// either is greyed.
function monthNav(o) {
  var y = o.month.getFullYear(), m = o.month.getMonth(), text = MONTH_FULL[m] + " " + y, name;
  var head = document.createElement("div"); head.className = "cal-head";
  function nav(txt, step) {
    var b = document.createElement("button"); b.type = "button"; b.className = "cal-nav"; b.textContent = txt;
    b.disabled = step < 0 ? !!o.first && o.month <= o.first : !!o.last && o.month >= o.last;
    b.addEventListener("click", function () { o.go(new Date(y, m + step, 1), step < 0 ? 0 : 1); });
    return b;
  }
  var title = document.createElement("span"); title.className = "cal-title";
  if (+o.month === +o.home) name = document.createTextNode(text);
  else {
    name = document.createElement("button"); name.type = "button"; name.className = "cal-home"; name.textContent = text;
    name.addEventListener("click", function () { o.go(o.home, 0); });
  }
  title.append(name);
  if (o.lock) {
    var lock = document.createElement("button"); lock.type = "button"; lock.className = "cal-lock" + (o.lock.open ? " open" : "");
    lock.innerHTML = lineIcon(o.lock.open ? LOCK_OPEN : LOCK_SHUT);
    lock.addEventListener("click", o.lock.toggle);
    title.append(lock);
  }
  head.append(nav("‹", -1), title, nav("›", 1));
  return head;
}
// Every calendar's rule: a day gone by is behind the padlock, and a day before the record's first day is locked,
// padlock or not, since nothing counts there: its hours are inside the opening balance.
function pastLocked(key, unlocked) { return key < settings.split[0].from || (key < isoDay(new Date()) && !unlocked); }
// A month's days, the weeks from Monday. It only draws the days and passes on clicks: whose calendar it is decides
// the rest. o: month, locked(key, date), look(key), a day's extra class or "", and press(key).
function dayGrid(o) {
  var y = o.month.getFullYear(), m = o.month.getMonth(), today = isoDay(new Date());
  var grid = document.createElement("div"); grid.className = "cal-grid";
  ["mån", "tis", "ons", "tor", "fre", "lör", "sön"].forEach(function (w) { var s = document.createElement("span"); s.className = "cal-wd"; s.textContent = w; grid.appendChild(s); });
  var lead = (o.month.getDay() + 6) % 7, count = new Date(y, m + 1, 0).getDate();
  for (var i = 0; i < lead; i++) grid.appendChild(document.createElement("span"));
  for (var d = 1; d <= count; d++) (function (date) {
    var key = isoDay(date), look = o.look(key);
    var b = document.createElement("button"); b.type = "button"; b.className = "cal-day"; b.textContent = date.getDate(); b.dataset.key = key;
    b.disabled = o.locked(key, date);
    if (key === today) b.classList.add("today");
    if (look) b.classList.add(look);
    b.addEventListener("click", function () { o.press(key); });
    grid.appendChild(b);
  })(new Date(y, m, d));
  return grid;
}

// The date button: the date a value counts from, with a calendar icon. It opens the calendar floating under it, on
// the date's month; a second press closes it. A click on a day makes it the date and the calendar stays open; Enter
// does the same, closes it and goes on to "Spara". Nothing is saved until then. Esc or a click outside closes only
// what is on top: the calendar first, the date as it is. Days gone by are behind the padlock, shut again each time it
// opens. onChange: another date was picked; goOn: puts the focus on "Spara".
var dateCal = null;   // { el, date, month, home, unlocked }
function dateButton(onChange, goOn) {
  var b = document.createElement("button"); b.type = "button"; b.className = "small lv-date";
  b.innerHTML = "<span></span>" + lineIcon(CAL_ICON);
  var me = { el: b, value: "", onChange: onChange, goOn: goOn, set: function (key) { me.value = key; b.firstChild.textContent = fmtDay(key); } };
  b.addEventListener("click", function () { if (!closeDateCal(true)) openDateCal(me); });
  return me;
}
function inDateCal(target) { return !!dateCal && dateCal.el.contains(target); }
function openDateCal(date) {
  var el = dateCal && dateCal.el, home = monthStart(dayDate(date.value));
  if (!el) {
    el = document.createElement("div"); el.className = "datecal"; $("menu").appendChild(el);
    el.addEventListener("keydown", dateCalKeys);
  }
  dateCal = { el: el, date: date, month: home, home: home, unlocked: false };
  el.hidden = false; date.el.classList.add("open");
  drawDateCal(); placeInMenu(el, date.el);
  // A date gone by is behind the padlock again, so the focus goes to the padlock.
  if (!focusDateDay(date.value)) el.querySelector(".cal-lock").focus();
}
// Closes the calendar, the date left as it is; says whether it was open, so Esc closes only the calendar first.
function closeDateCal(refocus) {
  if (!dateCal || dateCal.el.hidden) return false;
  dateCal.el.hidden = true; dateCal.date.el.classList.remove("open");
  if (refocus) dateCal.date.el.focus();
  return true;
}
function dateLocked(key) { return pastLocked(key, dateCal.unlocked); }
function drawDateCal() {
  var el = dateCal.el; clear(el);
  el.append(monthNav({
    month: dateCal.month, home: dateCal.home,
    go: function (month, arrow) { dateCal.month = month; drawDateCal(); el.querySelectorAll(".cal-nav")[arrow].focus(); },
    lock: { open: dateCal.unlocked, toggle: function () { dateCal.unlocked = !dateCal.unlocked; drawDateCal(); el.querySelector(".cal-lock").focus(); } }
  }), dayGrid({
    month: dateCal.month, locked: dateLocked,
    look: function (key) { return key === dateCal.date.value ? "picked" : ""; },
    press: function (key) { pickDate(key); drawDateCal(); focusDateDay(key); }
  }));
}
function pickDate(key) { dateCal.date.set(key); dateCal.date.onChange(); }
function focusDateDay(key) {
  var b = dateCal.el.querySelector('[data-key="' + key + '"]');
  if (!b || b.disabled) return false;
  b.focus(); return true;
}
// The arrow keys move between the days, into the months either side too, never onto a locked day; Enter picks
// the one they are on.
function dateCalKeys(e) {
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeDateCal(true); return; }
  if (e.key === "Enter" && e.target.dataset.key) { e.preventDefault(); pickDate(e.target.dataset.key); closeDateCal(false); dateCal.date.goOn(); return; }
  var step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
  if (!step || !e.target.dataset.key) return;
  e.preventDefault();
  var to = dayDate(e.target.dataset.key); to.setDate(to.getDate() + step);
  if (dateLocked(isoDay(to))) return;
  if (+monthStart(to) !== +dateCal.month) { dateCal.month = monthStart(to); drawDateCal(); }
  focusDateDay(isoDay(to));
}
// A click outside the calendar closes it. On a button or the slider of its own value the click also does its work
// (its date button closes the calendar itself); anywhere else it does nothing more, so the whole click is stopped,
// from its press to its end, and "Spara" takes the focus. Scrolling the menu closes the calendar too.
var stopClick = false;
document.addEventListener("pointerdown", function (e) {
  stopClick = false;
  if (!dateCal || dateCal.el.hidden || inDateCal(e.target) || dateCal.date.el.contains(e.target)) return;
  closeDateCal(false);
  if (openEdit && openEdit.wrap.contains(e.target) && e.target.closest("button, input")) return;
  stopClick = true; e.preventDefault(); e.stopPropagation();
  dateCal.date.goOn();
}, true);
// A click made by a key has no detail, and is never the end of a stopped one.
["mousedown", "mouseup", "click"].forEach(function (type) {
  document.addEventListener(type, function (e) {
    if (stopClick && e.detail) { e.preventDefault(); e.stopPropagation(); }
  }, true);
});
$("menuBody").addEventListener("scroll", function () { closeDateCal(false); }, true);

// A locked counting value: text with "Ändra"; "Ändra" opens the editor; Enter confirms and asks "Gäller från"
// with the date as a button, then "Spara" and "Avbryt"; Esc aborts at any step, an open calendar first. "Tidigare värden (n)" lists the earlier values.
// Only one value is open for editing at a time: "Ändra" on another aborts the open one.
var openEdit = null;
// A click outside the open value aborts it, as Esc does.
document.addEventListener("pointerdown", function (e) { if (openEdit && !openEdit.wrap.contains(e.target) && !inDateCal(e.target)) openEdit.abort(); });
function lockedValue(o) {
  // The value's text stays in place the whole time; "Ändra" sits under it and turns into the field in its own place,
  // and for a counting value then into its date button, "Spara" and "Avbryt". The text changes only once the value is saved.
  // A slider has no "Ändra": it can always be moved, and its first move brings the date with "Spara" and "Avbryt".
  var wrap = document.createElement("div"); wrap.className = "lv";
  var row = document.createElement("div"); row.className = "lv-row";
  var lab = document.createElement("span"); lab.className = "lv-label"; lab.textContent = o.label;
  var val = document.createElement("span"); val.className = "lv-val";
  row.append(lab, val); wrap.appendChild(row);
  var slider = null, input = null, date = null, stage = "locked", pending = null;
  if (o.slider) {
    var box = document.createElement("div"); box.className = "split";
    slider = document.createElement("input"); slider.type = "range"; slider.min = 0; slider.max = o.slider.max(); slider.step = o.slider.step || 1;
    slider.setAttribute("aria-label", o.label);
    box.appendChild(slider); wrap.appendChild(box);
    // A slider has no field: its numbers above follow it while it moves. Its date and buttons show only while it is
    // away from the saved value: moved back there, they fold shut, as if nothing was moved.
    slider.addEventListener("input", function () {
      closeDateCal(false); paint(+slider.value);
      if (+slider.value === now(o.hist())) { if (stage !== "locked") show(); return; }
      if (stage !== "locked") return;
      if (openEdit && openEdit !== me) openEdit.abort();
      openEdit = me; askDate(+slider.value);
    });
  }
  var act = document.createElement("div"); act.className = "lv-act";
  var btn = document.createElement("button"); btn.type = "button"; btn.className = "small lv-change"; btn.textContent = "Ändra";
  var pend = document.createElement("span"); pend.className = "lv-pend"; pend.hidden = true;
  var keys = document.createElement("span"); keys.className = "keys"; keys.hidden = true;
  var save = document.createElement("button"); save.type = "button"; save.className = "small"; save.textContent = "Spara";
  var cancel = document.createElement("button"); cancel.type = "button"; cancel.className = "small"; cancel.textContent = "Avbryt";
  var pair = document.createElement("span"); pair.className = "lv-pair"; pair.hidden = true; pair.append(save, cancel);
  save.addEventListener("click", function () { commit(); });
  cancel.addEventListener("click", function () { abort(); });
  act.append(btn, pend, pair, keys);
  // A slider's date and buttons fold open under it on its first move, and fold shut again, as a profile row does.
  var grow = null;
  if (slider) {
    grow = document.createElement("div"); grow.className = "lv-grow"; grow.inert = true;
    var gclip = document.createElement("div"); gclip.className = "lv-grow-clip";
    gclip.appendChild(act); grow.appendChild(gclip); wrap.appendChild(grow);
  } else wrap.appendChild(act);
  var histBtn = document.createElement("button"); histBtn.type = "button"; histBtn.className = "lv-hist-btn";
  var hist = document.createElement("ul"); hist.className = "lv-hist"; hist.hidden = true;
  wrap.append(histBtn, hist);
  histBtn.addEventListener("click", function () { hist.hidden = !hist.hidden; });
  // The value's text, with its quieter note after it where it has one (Heltid's weekday).
  function paint(v) {
    clear(val);
    if (v === undefined) { val.textContent = "Inget satt"; return; }
    val.appendChild(document.createTextNode(o.show(v)));
    if (o.note) { var n = document.createElement("span"); n.className = "lv-note"; n.textContent = o.note(v); val.appendChild(n); }
  }
  function show() {
    if (date) closeDateCal(false);
    var h = o.hist(); paint(h.length ? now(h) : undefined);
    keys.hidden = true; keys.classList.remove("warn");
    if (input) { input.remove(); input = null; }
    // A slider keeps its date and buttons while they fold shut, so nothing vanishes before the space closes.
    if (slider) { btn.hidden = true; wrap.classList.remove("asking"); grow.inert = true; }
    else { pend.hidden = true; btn.hidden = false; pair.hidden = true; if (date) { date.el.remove(); date = null; } }
    if (slider) { slider.max = o.slider.max(); slider.value = h.length ? now(h) : 0; }
    var older = h.slice(0, -1).reverse();
    histBtn.textContent = "Tidigare värden (" + older.length + ")"; histBtn.hidden = !older.length;
    clear(hist);
    older.forEach(function (e, k) {
      var until = h[h.length - 1 - k].from, li = document.createElement("li");
      li.textContent = o.show(e.v) + ", från " + fmtDay(e.from) + " till " + fmtDay(isoDay(new Date(new Date(until).getTime() - 864e5)));
      hist.appendChild(li);
    });
    stage = "locked"; if (openEdit === me) openEdit = null;
  }
  function abort() { show(); (slider || btn).focus(); }
  var me = { abort: function () { show(); }, escape: function () { if (!closeDateCal(true)) abort(); }, wrap: wrap };
  // The field becomes the date button in the same place, "Spara" and "Avbryt" after it; what is waiting to be saved
  // reads before it. "Spara" takes the focus, so a second Enter saves from the date it opened on.
  function askDate(v) {
    pending = v; stage = "date";
    if (input) { input.remove(); input = null; }
    if (!date) {
      // Another date may fit where this one did not, so picking one clears the warning.
      date = dateButton(function () { keys.classList.remove("warn"); keys.hidden = true; }, function () { save.focus(); });
      act.insertBefore(date.el, pair);
    }
    // Full time and the split usually change at a month's start: their date opens on the 1st of next month.
    var t = new Date(); date.set(isoDay(o.fromMonth ? new Date(t.getFullYear(), t.getMonth() + 1, 1) : t)); btn.hidden = true;
    keys.classList.remove("warn"); keys.hidden = true; pair.hidden = false;
    // The slider stays in hand: its numbers above show what waits, and the buttons save or drop it.
    if (slider) { pend.textContent = "från"; pend.hidden = false; wrap.classList.add("asking"); grow.inert = false; return; }
    pend.textContent = o.show(v) + " från"; pend.hidden = false; save.focus();
  }
  function commit() {
    if (!date || !date.value) return;
    if (slider) pending = +slider.value;
    // A value that would not fit beside another setting on some day from its date is refused, the date left open.
    var no = o.refuseFrom && o.refuseFrom(pending, date.value);
    if (no) { keys.textContent = no; keys.classList.add("warn"); keys.hidden = false; return; }
    var h = o.hist(), from = date.value;
    for (var k = h.length - 1; k >= 0; k--) if (h[k].from === from) h.splice(k, 1);
    h.push({ from: from, v: pending }); h.sort(function (a, b) { return a.from < b.from ? -1 : 1; });
    show(); if (o.onCommit) o.onCommit(); (slider || btn).focus();
  }
  btn.addEventListener("click", function () {
    if (openEdit && openEdit !== me) openEdit.abort();
    openEdit = me;
    stage = "edit"; btn.hidden = true; keys.textContent = (o.undated ? "Enter sparar" : "Enter fortsätter") + " · Esc avbryter"; keys.hidden = false;
    input = document.createElement("input"); input.type = "text"; input.value = o.hist().length ? o.toText(now(o.hist())) : "";
    input.setAttribute("aria-label", o.label); act.insertBefore(input, keys); input.focus(); input.select();
    if (o.fits) takesOnly(input, o.fits);
    input.addEventListener("input", function () { if (o.cap) capFirst(input); if (keys.classList.contains("warn")) { keys.classList.remove("warn"); keys.textContent = (o.undated ? "Enter sparar" : "Enter fortsätter") + " · Esc avbryter"; } });
  });
  wrap.addEventListener("keydown", function (e) {
    if (stage === "locked") return;
    if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); me.escape(); }
    else if (e.key === "Enter") {
      // At the date, Enter presses the button it is on; on the slider it saves.
      if (stage === "date" && e.target.closest("button")) return;
      e.preventDefault();
      if (stage === "edit") {
        var v = slider ? +slider.value : o.parse(input.value);
        if (v === null || v === undefined || (typeof v === "number" && isNaN(v))) return;
        // A value the setting refuses keeps the field open, its warning in place of the keys, until fixed or Esc.
        var no = o.refuse && o.refuse(v);
        if (no) { keys.textContent = no; keys.classList.add("warn"); return; }
        if (o.undated) { o.save(v); show(); if (o.onCommit) o.onCommit(); btn.focus(); }
        else askDate(v);
      }
      else if (stage === "date") commit();
    }
  });
  show(); wrap.refresh = function () { if (stage === "locked") show(); }; return wrap;
}

// ---- The app's own colour picker: a hue strip of base colours, and the pair's codes; always inside the menu ----
function hsvToRgb(h, s, v) {
  var f = function (n) { var k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return [f(5), f(3), f(1)];
}
function rgbToHsv(r, g, b) {
  var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, max ? d / max : 0, max];
}
var pick = null;   // { el, anchor, h, onChange, owner }
// Each place on the strip (0-360) with its base and neon, worked out once, so a drag only looks them up.
var STRIP = null;
function stripTable() {
  if (STRIP) return STRIP;
  STRIP = [];
  for (var at = 0; at <= 360; at++) { var h = stripHue(at % 360); STRIP.push({ base: baseColour(h), neon: neonColour(h) }); }
  return STRIP;
}
function stripAt(h) { return stripTable()[Math.round(Math.min(360, Math.max(0, h)))]; }
function buildPicker() {
  var el = document.createElement("div"); el.className = "cpick"; el.hidden = true; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Välj färg");
  el.innerHTML = '<input class="hue" type="range" min="0" max="360" step="1" aria-label="Kulör">' +
    '<div class="cp-pair">' +
    '<div class="cp-row"><span class="cp-now cp-base"></span><input class="cp-hex cp-base-hex" type="text" readonly aria-label="Grundfärgens kod" spellcheck="false"></div>' +
    '<div class="cp-row"><span class="cp-now cp-neon"></span><input class="cp-hex cp-neon-hex" type="text" readonly aria-label="Neonfärgens kod" spellcheck="false"></div>' +
    '</div>';
  $("menu").appendChild(el);
  var hue = el.querySelector(".hue"), t = stripTable(), stops = [];
  for (var at = 0; at <= 360; at += 10) stops.push(t[at].base + " " + (at / 3.6).toFixed(2) + "%");
  hue.style.setProperty("--cp-strip", "linear-gradient(to right, " + stops.join(", ") + ")");
  // Dragging moves only the circle, filled with the neon of where it sits; the rows and the app follow on release.
  hue.addEventListener("input", function () { pick.h = +hue.value; drawThumb(); });
  hue.addEventListener("change", function () { drawRows(); apply(); });
  // The codes are only read: a click selects one, ready to copy.
  el.querySelectorAll(".cp-hex").forEach(function (f) { f.addEventListener("focus", function () { f.select(); }); });
  el.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); closePicker(true); } });
  return el;
}
function drawThumb() { pick.el.querySelector(".hue").style.setProperty("--cp-neon", stripAt(pick.h).neon); }
function drawRows() {
  var c = stripAt(pick.h), el = pick.el;
  el.querySelector(".cp-base").style.background = c.base; el.querySelector(".cp-base-hex").value = c.base;
  el.querySelector(".cp-neon").style.background = c.neon; el.querySelector(".cp-neon-hex").value = c.neon;
}
function drawPicker() { pick.el.querySelector(".hue").value = Math.round(pick.h); drawThumb(); drawRows(); }
// Each release keeps the colour; Esc, a click outside or scrolling the menu only closes the picker.
function apply() { pick.onChange(stripAt(pick.h).base, pick.h); }
// strip: where the hue strip starts, for a colour that remembers it; otherwise read from the colour.
// owner: the profile whose colour is picked; it gets the wheel while the picker is open.
function openPicker(anchor, hex, onChange, strip, owner) {
  var el = (pick && pick.el) || buildPicker();
  var c = hexToRgb(hex), h = strip === undefined ? rgbToHsv(c[0], c[1], c[2])[0] : strip;
  pick = { el: el, anchor: anchor, h: h, onChange: onChange, owner: owner };
  el.hidden = false;
  placeInMenu(el, anchor);
  drawPicker(); recolour(); el.querySelector(".hue").focus();
}
function closePicker(refocus) {
  if (!pick || pick.el.hidden) return;
  pick.el.hidden = true; recolour(); if (refocus) pick.anchor.focus();
}
// A click outside the picker (and outside its swatch) closes it.
document.addEventListener("pointerdown", function (e) {
  if (pick && !pick.el.hidden && !pick.el.contains(e.target) && e.target !== pick.anchor) closePicker(false);
}, true);
$("menuBody").addEventListener("scroll", function () { closePicker(false); }, true);   // a tab's content scrolling
// A profile's colour field: the pair it wears, the base and the neon as two small swatches that are always true
// whatever the balance, and "Ändra" beside them, kept compact, which opens the picker; a second press closes it.
function colourField(q, onChange) {
  var wrap = document.createElement("div"); wrap.className = "lv";
  var row = document.createElement("div"); row.className = "lv-row";
  var lab = document.createElement("span"); lab.className = "lv-label"; lab.textContent = "Färg";
  var val = document.createElement("span"); val.className = "lv-val swatch-pair";
  var base = document.createElement("span"), neon = document.createElement("span"); val.append(base, neon);
  var btn = document.createElement("button"); btn.type = "button"; btn.className = "small lv-change"; btn.textContent = "Ändra";
  row.append(lab, val, btn); wrap.appendChild(row);
  function sync() { base.style.background = q.colour; neon.style.background = profColour(q.id); }
  btn.addEventListener("click", function () {
    if (pick && !pick.el.hidden && pick.anchor === btn) { closePicker(true); return; }
    openPicker(btn, q.colour, function (hex, h) { onChange(hex, h); sync(); }, q.strip, q.id);
  });
  sync();
  return wrap;
}

var openRow = null;
function renderProfiles() {
  var ul, archived = profiles.filter(function (q) { return q.archived; });
  clear($("plist")); clear($("alist"));
  $("archBox").hidden = !archived.length; $("archCount").textContent = "(" + archived.length + ")";
  if (!archived.length) { archOpen = false; $("archBox").classList.remove("open"); $("archWrap").inert = true; }
  profiles.forEach(function (q) {
    ul = q.archived ? $("alist") : $("plist");
    var li = document.createElement("li"); li.className = "prow" + (openRow === q.id ? " open" : "") + (q.archived ? " archived" : "");
    var head = document.createElement("button"); head.type = "button"; head.className = "prow-head"; head.setAttribute("aria-expanded", String(openRow === q.id));
    var d = document.createElement("span"); d.className = "mini-dot"; d.textContent = q.name.charAt(0).toUpperCase(); d.style.color = stateColours(q.id).letter; d.style.borderColor = stateColours(q.id).ring;
    var nm = document.createElement("span"); nm.textContent = q.name;
    head.append(d, nm);
    var chev = document.createElement("span"); chev.className = "chev"; chev.textContent = "›"; head.appendChild(chev);
    // Opening a row folds any other open row; both move with an animation, nothing is rebuilt.
    head.addEventListener("click", function () {
      var opening = openRow !== q.id;
      document.querySelectorAll(".prow.open").forEach(function (r) {
        r.classList.remove("open"); r.querySelector(".prow-head").setAttribute("aria-expanded", "false"); r.querySelector(".prow-wrap").inert = true;
      });
      if (opening && openEdit) openEdit.abort();
      openRow = opening ? q.id : null;
      if (opening) { li.classList.add("open"); head.setAttribute("aria-expanded", "true"); wrap.inert = false; }
    });
    li.appendChild(head);
    var wrap = document.createElement("div"); wrap.className = "prow-wrap"; wrap.inert = openRow !== q.id;
    {
      var body = document.createElement("div"); body.className = "prow-body";
      // The name: behind "Ändra" like every field; no "Gäller från", since no count depends on it.
      var f1 = lockedValue({
        label: "Namn", undated: true, cap: true, hist: function () { return [{ v: q.name }]; },
        show: function (v) { return v; }, toText: function (v) { return v; },
        parse: function (s) { return s.trim() ? s.trim() : null; },
        refuse: function (v) { return nameTaken(v, q); },
        save: function (v) { q.name = v; },
        onCommit: function () { nm.textContent = q.name; d.textContent = q.name.charAt(0).toUpperCase(); drawControls(); }
      });
      var payCtl = lockedValue({
        label: q.pay.kind === "salary" ? "Månadslön" : "Timpris", fromMonth: true, fits: AMOUNT,
        hist: function () { return q.pay.hist; },
        show: function (v) { return v.toLocaleString("sv-SE") + (q.pay.kind === "salary" ? " € / månad" : " € / h"); },
        toText: function (v) { return String(v); },
        parse: function (s) { var n = Number(s.replace(",", ".").replace(/\s/g, "")); return s.trim() && n >= 0 ? n : null; },
        // The estimate under the wheel follows a new salary or rate once its date has come.
        onCommit: function () { syncSim(); tweenTo({ balance: balance, used: used, pay: pay }); }
      });
      var fc = colourField(q, function (hex, h) { q.colour = hex; q.strip = h; q.hue = stripHue(h); syncOver(); recolour(); });
      function syncOver() { var c = stateColours(q.id); d.style.color = c.letter; d.style.borderColor = c.ring; }
      body.append(fc, f1, payCtl);   // the colour first, compact on one line
      if (!q.balance) {
        var f3 = document.createElement("div"); f3.className = "field";
        var arch = document.createElement("button"); arch.type = "button"; arch.className = "small";
        // An archived profile comes back at once. An active one with hours is archived, and one with none is
        // deleted for good: each asks once, as an entry's "Ta bort" does. The word follows the profile as it is now.
        var gone = !q.archived && !hasHours(q), asked = false;
        if (q.archived) arch.textContent = "Återställ";
        else { arch.innerHTML = (gone ? "Ta bort" : "Arkivera") + '<span class="q">?</span>'; if (gone) arch.classList.add("remove"); }
        arch.addEventListener("focusout", function () { asked = false; arch.classList.remove("ask"); stopFirst.hidden = true; });
        // A profile that runs is neither archived nor deleted: the click is refused with a note, until it is stopped.
        var stopFirst = document.createElement("span"); stopFirst.className = "arch-warn"; stopFirst.textContent = "Stoppa jobbet först"; stopFirst.hidden = true;
        arch.addEventListener("click", function () {
          if (!q.archived && running && running.profile === q.id) { stopFirst.hidden = false; return; }
          if (!q.archived && !asked) { asked = true; arch.classList.add("ask"); return; }
          if (gone) profiles.splice(profiles.indexOf(q), 1); else q.archived = !q.archived;
          if ((gone || q.archived) && onScreen === q.id) onScreen = activeProfiles()[0].id;
          openRow = null; renderProfiles(); recolour();
        });
        var sp = document.createElement("span"); f3.append(sp, arch); body.appendChild(f3);
        var f4 = document.createElement("div"); f4.className = "arch-warn-row"; f4.append(document.createElement("span"), stopFirst); body.appendChild(f4);
      }
      var clip = document.createElement("div"); clip.className = "prow-clip";
      clip.appendChild(body); wrap.appendChild(clip); li.appendChild(wrap);
    }
    ul.appendChild(li);
  });
}
// A setting's history with one value put in from a date, replacing any value from that same date.
function withEntry(h, from, v) {
  var c = h.filter(function (e) { return e.from !== from; }); c.push({ from: from, v: v });
  return c.sort(function (a, b) { return a.from < b.from ? -1 : 1; });
}
function inForce(h, day) { var v; h.forEach(function (e) { if (e.from <= day) v = e.v; }); return v; }
// The first day from `from` on which janitor's hours would be more than full time: checked on `from` and on every
// later day either setting changes, since between those days nothing moves. Null when every day fits.
function misfit(full, split, from) {
  var days = [from].concat(full.map(function (e) { return e.from; }), split.map(function (e) { return e.from; }))
    .filter(function (d) { return d >= from; }).sort();
  for (var k = 0; k < days.length; k++) {
    var f = inForce(full, days[k]), sp = inForce(split, days[k]);
    if (f !== undefined && sp !== undefined && sp > f) return { day: days[k], full: f, split: sp };
  }
  return null;
}
function renderSettings() {
  var wt = $("workTime"); clear(wt); var splitCtl;
  wt.appendChild(lockedValue({
    // Entered as a week, in quarter hours, and shown with the weekday it gives beside it.
    label: "Heltid", fromMonth: true, hist: function () { return settings.fullTime; },
    show: function (v) { return lengthText(v) + " / vecka"; }, note: function (v) { return lengthText(v / WEEKDAYS) + " / dag"; },
    toText: lengthField, parse: readHours,
    refuse: function (v) { return v % WEEK_STEP ? "Ange veckan i steg om " + WEEK_STEP + " minuter" : null; },
    // Never smaller than janitor's hours on any day from its date: saving one value never changes another.
    refuseFrom: function (v, from) {
      var m = misfit(withEntry(settings.fullTime, from, v), settings.split, from);
      return m && "Vaktmästare har " + lengthText(m.split) + (m.day > from ? " från " + fmtDay(m.day) : "") + ". Minska fördelningen först.";
    },
    // A new full time only refreshes the split beside it; nothing is rebuilt, so no other edit or focus is lost.
    onCommit: function () { if (splitCtl) splitCtl.refresh(); drawFigures(); }
  }));
  wt.appendChild(splitCtl = lockedValue({
    label: "Fördelning", fromMonth: true, hist: function () { return settings.split; }, onCommit: function () { drawFigures(); },
    // Never more than full time on any day from its date, an earlier full time included.
    refuseFrom: function (v, from) {
      var m = misfit(settings.fullTime, withEntry(settings.split, from, v), from);
      return m && "Heltid är bara " + lengthText(m.full) + " från " + fmtDay(m.day) + ".";
    },
    show: function (v) { return lengthText(v) + " | " + lengthText(now(settings.fullTime) - v); },
    slider: {
      step: WEEK_STEP,   // the week, a quarter hour per step
      max: function () { return now(settings.fullTime); }
    }
  }));
}
// ---- The flex-day calendar in Tid: one click per day ----
// A click on a weekday, today or ahead, marks it, taking the janitor's expected hours off the balance at once, and a
// click on a marked one unmarks it, giving them back; weekends and, until the padlock is opened, days gone by are
// greyed out and cannot be clicked, a past flex day keeping its base colour.
// The padlock beside the month name unlocks the days gone by, to mark a day off that was forgotten; it locks again on
// leaving the Tid tab or closing the menu.
var flexDays = {}, calMonth = null, calUnlocked = false;
// Days already marked: two a few weeks ahead, and one about four months ahead, all on weekdays.
[[18, 2], [120, 1]].forEach(function (at) {
  var d = new Date(); d.setDate(d.getDate() + at[0]); var n = 0;
  while (n < at[1]) { if (d.getDay() !== 0 && d.getDay() !== 6) { flexDays[isoDay(d)] = true; n++; } d.setDate(d.getDate() + 1); }
});
function renderCal(focusKey) {
  var box = $("flexCal"), today = isoDay(new Date()), home = monthStart(new Date()); clear(box);
  if (!calMonth) calMonth = home;
  var worked = {};
  entries.forEach(function (e) { if (prof(e.profile).balance) worked[isoDay(e.start)] = true; });
  if (running && prof(running.profile).balance) worked[isoDay(running.start)] = true;
  var grid = dayGrid({
    month: calMonth,
    // Beside the rule every calendar has: a weekend owes no hours, so it is never a flex day, and a day janitor work
    // started on is charged its hours already, so both are locked, padlock or not.
    locked: function (key, date) { return date.getDay() === 0 || date.getDay() === 6 || !!worked[key] || pastLocked(key, calUnlocked); },
    look: function (key) { return flexDays[key] ? "marked" : ""; },
    press: function (key) {
      var cost = now(settings.split) / WEEKDAYS;
      if (flexDays[key]) { delete flexDays[key]; balance += cost; } else { flexDays[key] = true; balance -= cost; }
      renderCal(key);
      syncSim(); settleScale(Math.abs(balance), true); tweenTo({ balance: balance, used: used, pay: pay }); restate();
    }
  });
  box.append(monthNav({
    month: calMonth, home: home,
    go: function (month, arrow) { calMonth = month; renderCal(); box.querySelectorAll(".cal-nav")[arrow].focus(); },
    lock: { open: calUnlocked, toggle: function () { calUnlocked = !calUnlocked; renderCal(); box.querySelector(".cal-lock").focus(); } }
  }), grid);
  // Every marked day from today on, a line per month; each number jumps the calendar to its month.
  var ahead = $("flexAhead"), groups = {}, lastYear = new Date().getFullYear(); clear(ahead);
  Object.keys(flexDays).filter(function (k) { return k >= today; }).sort().forEach(function (k) {
    var ym = k.slice(0, 7); (groups[ym] = groups[ym] || []).push(k);
  });
  Object.keys(groups).sort().forEach(function (ym) {
    var gy = +ym.slice(0, 4), gm = +ym.slice(5, 7) - 1;
    if (gy !== lastYear) { var yr = document.createElement("div"); yr.className = "cal-year"; yr.textContent = gy; ahead.appendChild(yr); lastYear = gy; }
    var g = document.createElement("div"); g.className = "cal-month";
    var name = document.createElement("span"); name.textContent = MONTHS[gm];
    var nums = document.createElement("span"); nums.className = "cal-nums"; g.append(name, nums);
    groups[ym].forEach(function (k) {
      var a = document.createElement("button"); a.type = "button"; a.className = "cal-link"; a.textContent = +k.slice(8);
      a.addEventListener("click", function () { calMonth = new Date(gy, gm, 1); renderCal(k); });
      nums.appendChild(a);
    });
    ahead.appendChild(g);
  });
  if (focusKey) { var again = grid.querySelector('[data-key="' + focusKey + '"]'); if (again) again.focus(); }
}
// Profiler's global settings, above the profiles, on one row: "Efter skatt", then "Skatt och avgifter" as a tag that
// opens a field in its own border, as the edit's "paus" tag does: Enter keeps it, Esc or a click outside drops it.
function renderPayGlobal() {
  var box = $("payGlobal"); clear(box);
  var row = document.createElement("div"); row.className = "pg-row";
  var cbl = document.createElement("label"); cbl.className = "pg-check";
  var cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = !payTax.before;
  cb.addEventListener("change", function () { payTax.before = !cb.checked; drawFigures(); });
  cbl.append(cb, document.createTextNode("Efter skatt"));
  var lab = document.createElement("span"); lab.className = "pg-label"; lab.textContent = "Skatt och avgifter";
  var slot = document.createElement("span");
  row.append(cbl, lab, slot); box.appendChild(row);
  var me = { wrap: row, abort: showTag, escape: function () { showTag(); slot.firstChild.focus(); } };
  function pctText(v) { return String(v).replace(".", ","); }
  function showTag() {
    clear(slot);
    var tag = document.createElement("button"); tag.type = "button"; tag.className = "pg-tag"; tag.textContent = pctText(payTax.pct) + " %";
    tag.addEventListener("click", openField); slot.appendChild(tag);
    if (openEdit === me) openEdit = null;
  }
  function openField() {
    if (openEdit && openEdit !== me) openEdit.abort();
    var w = slot.firstChild ? slot.firstChild.getBoundingClientRect().width : 0;   // the field keeps the tag's width
    openEdit = me; clear(slot);
    var inp = document.createElement("input"); inp.type = "text"; inp.className = "pg-in"; if (w) inp.style.width = w + "px"; inp.value = pctText(payTax.pct); inp.placeholder = "0";
    takesOnly(inp, AMOUNT);
    inp.addEventListener("input", function () { inp.classList.remove("warn"); });
    inp.addEventListener("keydown", function (e) {
      if (e.key !== "Enter") return;
      e.preventDefault();
      var t = inp.value.replace(",", ".").replace("%", "").trim(), n = Number(t);
      if (!t || isNaN(n) || n < 0 || n >= 100) { inp.classList.add("warn"); return; }   // refused: red, still open
      payTax.pct = n; showTag(); drawFigures(); slot.firstChild.focus();
    });
    slot.appendChild(inp); inp.focus(); inp.select();
  }
  showTag();
}
// ---- Rapport ("The report is made in the Rapport tab") ----
// The month, from the record's first to this one, opening on the last whole month, or on this one when the record
// began in it. The month is one report's choice: nothing keeps it past the menu closing.
var repMonth = null;
function renderRepMonth(arrow) {
  var last = monthStart(new Date()), first = monthStart(dayDate(settings.split[0].from));
  var before = new Date(last.getFullYear(), last.getMonth() - 1, 1), home = before < first ? last : before;
  if (!repMonth) repMonth = home;
  var box = $("repMonth"); clear(box);
  box.append(monthNav({
    month: repMonth, home: home, first: first, last: last,
    go: function (month, at) { repMonth = month; renderRepMonth(at); }
  }));
  if (arrow === undefined) return;
  // At either end the arrow just pressed is greyed, so the focus goes to the other one.
  var arrows = box.querySelectorAll(".cal-nav"), to = arrows[arrow].disabled ? arrows[1 - arrow] : arrows[arrow];
  to.focus();
}
function renderReport() {
  repMonth = null; renderRepMonth();
  // The owner's name, as a profile's: no date and no history, but no other name to clash with.
  clear($("repName")); $("repName").appendChild(lockedValue({
    label: "Namn", undated: true, cap: true, fits: PERSON, hist: function () { return ownerName ? [{ v: ownerName }] : []; },
    show: function (v) { return v; }, toText: function (v) { return v; },
    parse: function (s) { return s.trim() ? s.trim() : null; },
    save: function (v) { ownerName = v; }
  }));
}

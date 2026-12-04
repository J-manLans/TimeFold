// The report: its colours, sample month, overview and full lists.
"use strict";

// ---- The report ("A report covers one month") ----
// On paper a colour keeps its hue and is darkened only until it stands out from white by `contrast` (WCAG), so one
// rule fits every profile's colours; one that already does is left alone. The wheel always wears the first of the
// other profiles, archived or not, so the same month looks the same each time it is made. In black and white its two
// colours can be equally dark, so white lines mark both ends of the hours over.
var REPORT = {
  contrast: 4.5,          // the least a colour stands out from white: what small text needs, since the bar's labels wear it
  grey: "#8b949f",        // the empty wheel's, with no other profile to take its colours from
  edge: 2.5,              // the white lines at the ends of the hours over, in the wheel's own units (200 across)
  label: 13,              // the bar's "+10h", in its own units (400 across)
  spare: 2,               // mm left free at the foot of a full list's page, so a print never spills onto another
  small: 5                // a day that moved the balance by less than this many minutes goes into "Små avvikelser"
};
function onPaper(hex) {
  var c = labToLch(rgbToOklab(hexToRgb(hex)));
  while (1.05 / (luminance(hex) + 0.05) < REPORT.contrast && c[0] > 0.1) { c[0] -= 0.01; hex = rgbToHex(lchToRgb(c)); }
  return hex;
}
function paperPair(base, over) {
  base = onPaper(base);
  return { base: base, over: onPaper(over), dim: derive(base, [1, 1, 1]).dim };
}
// Sketch only: a month's days and hours, made up by kind; every sum on the page is counted from them.
var LONG = "Stannade kvar och monterade barngrind hos Bantis, och hjälpte sedan till att flytta bänkarna i gymnastiksalen inför vårfesten";
var NOTES = {
  none: { own: {}, work: {} },
  few: {
    own: { 2: ["ändrad: Glömde stämpla ut"], 5: ["ändrad: Glömd paus"], 8: ["Stannade kvar och monterade barngrind hos Bantis"], 14: ["tillagd: Glömd post", "Väntade på hantverkaren"] },
    work: { 2: ["ändrad: Fel profil"], 5: ["tillagd: Glömd post"], 9: ["Mötet drog ut på tiden"] }
  }
};
function notesOf(account, i) {
  if ($("rpNotes").value === "many") return [["ändrad: " + LONG, LONG], [LONG], ["tillagd: Glömd post", "ändrad: Delad av Utveckling", LONG]][i % 3];
  return NOTES[$("rpNotes").value][account][i] || [];
}
// "Rättad" is worn by what was changed or written by hand, never by what only carries a reason.
function corrected(notes) { return notes.some(function (n) { return /^(ändrad|tillagd): /.test(n); }); }
// Sketch only: a profile's hours shared out over some days, which come to exactly its total.
function shareOut(total, dates) {
  var base = Math.floor(total / dates.length), left = total;
  return dates.map(function (d, i) {
    var mins = i === dates.length - 1 ? left : base + Math.round([0, 1, -1, 0.5, -0.5][i % 5] * base / 4);
    left -= mins; return { d: d, mins: mins };
  });
}
function reportMonth(kind, month) {
  var y = month.getFullYear(), m = month.getMonth(), today = new Date(), running = +month === +monthStart(today);
  var last = running ? today.getDate() : new Date(y, m + 1, 0).getDate(), expected = Math.round(now(settings.split) / WEEKDAYS);
  var PLAIN = [2, 47, -3, 0, 4, -35, 1, 90, -4, 12, "flex", 3, -18, 65, 2, 0, 22, -2, 130, 4, 31, -8, 3], days = [], k = 0;
  for (var d = 1; d <= last; d++) {
    var off = new Date(y, m, d).getDay() % 6 === 0, change;
    if (kind === "full") change = off ? 45 + d : (d % 2 ? 10 + d : -5 - d);
    else if (off) continue;
    else change = PLAIN[k++ % PLAIN.length];
    if (kind === "minus" && change !== "flex") change = -change;
    if (change === "flex") days.push({ d: d, flex: true, change: -expected, worked: 0 });
    else days.push({ d: d, change: change, worked: change + (off ? 0 : expected), notes: notesOf("own", kind === "full" ? d : k) });
  }
  var ceiling = ceilingOf(y, m, settings), used = kind === "none" ? 0 : kind === "over" ? ceiling + 210 : Math.round(ceiling * 0.86 * last / new Date(y, m + 1, 0).getDate());
  var change = days.reduce(function (sum, x) { return sum + x.change; }, 0), first = Math.round(used * 0.42);
  var work = used ? [{ name: "Organisationsutveckling", mins: first }, { name: "Dev", mins: used - first }] : [], workDays = {}, nth = 0;
  var dates = [];
  for (var w = 1; w <= last; w++) if (new Date(y, m, w).getDay() % 6 !== 0) dates.push(w);
  if (!dates.length) dates.push(1);
  work.forEach(function (x, i) {
    var some = dates.filter(function (_, j) { return i ? j % 2 === 0 : j % 3 === 0; });
    shareOut(x.mins, some).forEach(function (part) {
      (workDays[part.d] = workDays[part.d] || []).push({ name: x.name, mins: part.mins });
    });
  });
  Object.keys(workDays).forEach(function (d) { workDays[d].forEach(function (x) { x.notes = notesOf("work", ++nth); }); });
  return {
    days: days, change: change, before: kind === "zero" ? -change : kind === "minus" ? -90 : 240,
    worked: days.reduce(function (sum, x) { return sum + x.worked; }, 0), ceiling: ceiling, used: used,
    work: work,
    workDays: workDays,
    through: running ? last : 0
  };
}
function drawReport() {
  var month = repMonth, r = reportMonth($("rpKind").value, month), name = MONTH_FULL[month.getMonth()], after = r.before + r.change;
  var pages = $("rpPages"); clear(pages);
  function add(to, tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; to.appendChild(e); return e; }
  function row(to, label, value, cls) { var e = add(to, "div", "rp-row" + (cls ? " " + cls : "")); add(e, "span", "rp-name", label); add(e, "span", "", value); return e; }
  // A page: the month, the owner's name and the two columns, the same on every page; the full lists' say what they
  // are after the month
  function addPage(sub) {
    var page = add(pages, "div", "rp-page"), top = add(page, "div", "rp-top");
    var title = add(top, "h1", "", name.charAt(0).toUpperCase() + name.slice(1) + " " + month.getFullYear());
    if (r.through) add(title, "span", "rp-kind", "till och med " + r.through + " " + name);
    if (sub) add(title, "span", "rp-sub", sub);
    if (ownerName) add(top, "span", "", ownerName);
    var cols = add(page, "div", "rp-cols");
    return { el: page, cols: [add(cols, "section", "rp-col"), add(cols, "section", "rp-col")] };
  }
  function heading(col, text, kind) { add(add(col, "h2", "", text), "span", "rp-kind", kind); }
  var first = addPage(), left = first.cols[0], right = first.cols[1];

  // The balance profile: its bar and balance, its figures, and the days that moved the balance, which end in its change
  var bal = balanceProfile(), bc = paperPair(bal.colour, neonColour(bal.hue));
  heading(left, bal.name, "Månadslön");
  var fig = add(left, "div", "rp-figure"), num = add(fig, "div", "rp-num", hm(after));
  num.style.color = after === 0 ? "var(--rp-ink)" : after > 0 ? bc.over : bc.base;
  var bar = el("svg", { viewBox: "0 0 400 56", "class": "rp-flex" }); fig.appendChild(bar);
  var S = STEPS.filter(function (x) { return Math.abs(after) <= 0.9 * x; })[0] || STEPS[STEPS.length - 1];
  paintBar(bar, { v: after, S: S, end: S, c: bc, text: REPORT.label });
  bar.querySelectorAll(".zero").forEach(function (z) { z.style.animation = "none"; });
  row(left, "Arbetad tid", hmPlain(r.worked));
  row(left, "Ingående flexsaldo", hm(r.before));
  row(left, "Förändring i " + name, hm(r.change));
  row(left, "Utgående flexsaldo", hm(after));
  add(left, "h3", "", "Dagar som ändrade flexsaldot");
  var small = 0;
  r.days.forEach(function (x) {
    if (!x.flex && Math.abs(x.change) < REPORT.small) { small += x.change; return; }
    var line = add(left, "div", "rp-row rp-day");
    add(line, "span", "rp-date", x.d + " " + MONTHS[month.getMonth()]);
    if (x.flex) add(line, "span", "", "Flexledig");
    if (!x.flex && corrected(x.notes)) add(line, "span", "rp-tag", "rättad");
    add(line, "span", "", hm(x.change));
  });
  if (small) row(left, "Små avvikelser under månaden", hm(small));
  row(left, "Förändring i " + name, hm(r.change), "rp-total");

  // The other profiles: the wheel, its figures in as many rows, and each profile's hours, which end in the wheel's
  heading(right, "Särskilda uppdrag", "Timlön");
  var lead = profiles.filter(function (q) { return !q.balance; })[0], over = r.used > r.ceiling;
  var wc = lead ? paperPair(lead.colour, neonColour(lead.hue)) : paperPair(REPORT.grey, REPORT.grey);
  var ring = el("svg", { viewBox: "10 10 180 180", "class": "rp-wheel" }); add(right, "div", "rp-figure").appendChild(ring);
  paintWheel(ring, {
    used: r.used, ceiling: r.ceiling, c: wc, fadedBase: wc.base, fadedOver: wc.over, back: 0, of: false, edge: REPORT.edge,
    runs: [{ from: 0, to: Math.min(r.used, 2 * r.ceiling), lit: true }], number: over ? wc.over : wc.base
  });
  // Sketch only: +7:30 from the months before, when the count starts before this month
  var end = isoDay(new Date(month.getFullYear(), month.getMonth() + 1, 0)), since = "";
  settings.fullTime.concat(settings.split).forEach(function (e) { if (e.from <= end && e.from > since) since = e.from; });
  var start = monthStart(dayDate(since)), diff = r.used - r.ceiling;
  row(right, "Arbetad tid", hmPlain(r.used));
  // Over or under in words, with no sign to read; exactly on the line is under, by 0:00. The start always has its
  // year, since the total runs on over the new year until full time or the split changes.
  var total = diff + (start < month ? 450 : 0);
  row(right, "Tidsram", hmPlain(r.ceiling));
  row(right, (diff > 0 ? "Över" : "Under") + " tidsramen i " + name, hmPlain(Math.abs(diff)));
  row(right, "Totalt " + (total > 0 ? "över" : "under") + " sedan 1 " + MONTH_FULL[start.getMonth()] + " " + start.getFullYear(), hmPlain(Math.abs(total)));
  add(right, "h3", "", "Arbetad tid per uppdrag");
  r.work.forEach(function (x) {
    row(right, x.name, hmPlain(x.mins));
  });
  row(right, "Totalt", hmPlain(r.used), "rp-total");

  // ---- The full lists ("The report's full lists keep each account apart") ----
  // Both start on the page after the overview, in its columns, and each goes on down its own column of the next pages,
  // its headings again at the top. A day is never split from what is under it.
  var lists = [];
  function block(day) { var b = document.createElement("div"); b.className = "rp-block"; if (day) b.dataset.day = day; return b; }
  function values(line, texts) { texts.forEach(function (t, i) { add(line, "span", "rp-value" + (i ? "" : " rp-first"), t); }); }
  function notes(to, x, cls) {
    if (!x.notes.length) return;
    var all = add(to, "div", "rp-notes" + cls);
    x.notes.forEach(function (n) { add(all, "div", "rp-note", n); });
  }
  function dateText(d) { return d + " " + MONTHS[month.getMonth()]; }
  function flow(at, start, days, totals) {
    // The last day and the totals move as one, so totals never stand alone on a page
    var end = document.createElement("div");
    end.append.apply(end, days.slice(-1).concat(totals));
    var n = 0, col = open(), fresh = true;
    days.slice(0, -1).concat(end).forEach(function (b) {
      col.appendChild(b);
      if (!fresh && b.getBoundingClientRect().bottom > foot(lists[n])) { n++; col = open(); col.appendChild(b); }
      fresh = false;
    });
    function open() { if (!lists[n]) lists[n] = addPage("Detaljerad sammanställning"); start(lists[n].cols[at]); return lists[n].cols[at]; }
  }
  function foot(page) {
    var box = page.el.getBoundingClientRect();
    return box.bottom - parseFloat(getComputedStyle(page.el).paddingBottom) - REPORT.spare * box.width / 210;
  }
  function heads(col, texts) { var h = add(col, "div", "rp-row rp-full rp-heads"); add(h, "span", "", "Datum"); values(h, texts); }

  var own = r.days.map(function (x) {
    var b = block(x.d), line = add(b, "div", "rp-row rp-full");
    add(line, "span", "rp-date", dateText(x.d));
    if (x.flex) add(line, "span", "", "Flexledig");
    else if (corrected(x.notes)) add(line, "span", "rp-tag", "rättad");
    values(line, [x.flex ? "–" : hmPlain(x.worked), hm(x.change)]);
    if (!x.flex) notes(b, x, "");
    b.classList.toggle("rp-noted", !!b.querySelector(".rp-notes"));
    return b;
  });
  var ownTotal = block(), sum = add(ownTotal, "div", "rp-row rp-full rp-total");
  add(sum, "span", "", "Totalt"); values(sum, [hmPlain(r.worked), hm(r.change)]);
  flow(0, function (col) { heading(col, bal.name, "Månadslön"); heads(col, ["Arbetad tid", "Förändring"]); }, own, ownTotal);

  var other = Object.keys(r.workDays).map(Number).sort(function (a, b) { return a - b; }).map(function (d) {
    var b = block(d);
    add(add(b, "div", "rp-row"), "span", "rp-date", dateText(d));
    r.workDays[d].forEach(function (x) {
      var line = add(b, "div", "rp-row rp-full rp-work");
      add(line, "span", "rp-name", x.name);
      if (corrected(x.notes)) add(line, "span", "rp-tag", "rättad");
      values(line, [hmPlain(x.mins)]);
      notes(b, x, " rp-of-work");
    });
    b.classList.toggle("rp-noted", !!b.querySelector(".rp-notes"));
    return b;
  });
  var otherTotal = block();
  r.work.forEach(function (x, i) { row(otherTotal, x.name, hmPlain(x.mins), i ? "" : "rp-sum"); });
  row(otherTotal, "Totalt", hmPlain(r.used), "rp-total");
  flow(1, function (col) { heading(col, "Särskilda uppdrag", "Timlön"); heads(col, ["Arbetad tid"]); }, other, otherTotal);
}
function closeReport() { $("report").hidden = true; $("repMake").focus(); }
// In the app the print dialog opens at once; the sketch shows the page first, and "Print" opens the dialog.
$("repMake").addEventListener("click", function () { $("report").hidden = false; drawReport(); $("report").scrollTop = 0; $("rpClose").focus(); });   // shown first: the lists' pages are filled by measuring
$("rpKind").addEventListener("change", drawReport);
$("rpNotes").addEventListener("change", drawReport);
$("rpGrey").addEventListener("change", function () { $("report").classList.toggle("grey", this.checked); });
$("rpPrint").addEventListener("click", function () { window.print(); });
$("rpClose").addEventListener("click", closeReport);

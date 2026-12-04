// Handover, the update, refusals, the prune line, and opening "Visa alla" and the edit.
"use strict";

// ---- Handover ("Handover between machines") ----
// "Exportera" opens the system's save dialog, opening in Downloads (skipped in the sketch). A file saved and a
// cancelled dialog show nothing; a save that failed (the toolbar's "Export fails") says so in the import's popup.
$("exportBtn").addEventListener("click", function () {
  if ($("simExport").checked) openRefused("Exportera", "Filen kunde inte sparas.", this);
});
// "Importera", once the system's open dialog has picked a file (the toolbar's "Import file" stands in), asks before
// replacing. Three folded lists, each shown only with rows in it: what the file adds, ticked; what only this machine
// has, unticked and the warning; last, the clashes, two versions of one thing, the file's picked. A row of a profile
// that is coming in needs that profile: ticking the row ticks it, unticking the profile unticks its rows.
// Sketch only: the weekend worked at home, imported at work on Monday 7 December; the comparison itself is the app's.
// A file of a newer version, at start-up or at import: its title, its line, the button and the note under it
var NEWER_FILE = ["Din fil kommer från en nyare version.", "Den här versionen av TimeFold kan inte öppna den. Installera den senaste versionen.", "Installera", "Appen startar om när den nya versionen är installerad."];
// The update, on the same locked panel: the newest release found at start, then its steps, the words changing in
// place with no fades. Sketch only: the version found, and the one installed, as the Om tab shows it.
var UPDATE_VERSION = "0.6.0";
var INSTALLED_VERSION = $("omVersion").textContent.replace("TimeFold ", "");
var UPDATE = {
  offer: ["Ny version", "TimeFold " + UPDATE_VERSION + " finns.", "Installera", "Du har " + INSTALLED_VERSION + "."],
  fetching: ["Ny version", "Hämtar…", "", ""],
  restarting: ["Ny version", "Startar om…", "", ""],
  failed: ["Uppdateringen kunde inte installeras.", "Den här versionen fortsätter som förut.", "Stäng", ""],
  // a newer record has no version to go on with, so a failed install offers the install again
  failedNewer: ["Uppdateringen kunde inte installeras.", "Kontrollera att datorn är ansluten till internet.", "Försök igen", ""],
  // Sketch only: how long the download and install take before the outcome
  secs: 1.6
};
function impFiles() {
  var file = [
    { id: "f1", text: "lör 5 dec · Utveckling 10:00–12:00" },
    { id: "f2", text: "Ny profil: Mjukvara" },
    { id: "f3", text: "sön 6 dec · Mjukvara 13:00–17:00", needs: "f2" } ];
  return {
    calm: { made: "Filen skapades: sön 6 dec, 17:10", file: file, clash: [], here: [] },
    warn: { made: "Filen skapades: sön 6 dec, 17:10", file: file,
      clash: [ { id: "c1", text: "tor 3 dec · Vaktmästare 07:30–15:00", theirs: "paus 30 min", mine: "ingen paus" },
        { id: "c2", text: "Ditt namn", theirs: "Förnamn Efternamn", mine: "F. Efternamn" } ],
      here: [ { id: "h1", text: "fre 4 dec · Vaktmästare 10:00–12:00" }, { id: "h2", text: "fre 4 dec · Vaktmästare 12:30–15:00" } ] },
    bad: { refused: "Filen är ingen TimeFold-fil, så inget importerades." },
    newer: { newer: true }
  };
}
var impRows = {}, impWraps = [];   // id → { row, box }; the lists
function impList(kind, title, rows) {
  var wrap = document.createElement("div"); wrap.className = "imp-list " + kind;
  var head = document.createElement("button"); head.type = "button"; head.className = "imp-head"; head.setAttribute("aria-expanded", "false");
  var words = document.createElement("span"), chev = document.createElement("span"); chev.className = "chev"; chev.textContent = "›";
  head.append(words, chev);
  var fold = document.createElement("div"); fold.className = "prow-wrap"; fold.inert = true;
  var clip = document.createElement("div"); clip.className = "prow-clip";
  var ul = document.createElement("ul"); ul.className = "imp-rows";
  function box(type, name, on) { var i = document.createElement("input"); i.type = type; if (name) i.name = name; i.checked = on; return i; }
  function option(input, text) { var l = document.createElement("label"); l.className = "pg-check"; var t = document.createElement("span"); t.textContent = text; l.append(input, t); return l; }
  rows.forEach(function (r) {
    var li = document.createElement("li");
    if (kind.indexOf("clash") === 0) {
      var theirs = box("radio", r.id, true), mine = box("radio", r.id, false);
      var what = document.createElement("span"); what.textContent = r.text;
      var picks = document.createElement("span"); picks.className = "imp-picks";
      picks.append(option(theirs, r.theirs + " · filens"), option(mine, r.mine + " · här"));
      li.className = "imp-clash"; li.append(what, picks);
      impRows[r.id] = { row: r, box: theirs };
    } else {
      var cb = box("checkbox", null, kind === "file");
      li.appendChild(option(cb, r.text));
      impRows[r.id] = { row: r, box: cb };
      cb.addEventListener("change", function () { impTick(r.id, cb.checked); });
    }
    ul.appendChild(li);
  });
  clip.appendChild(ul); fold.appendChild(clip); wrap.append(head, fold);
  head.addEventListener("click", function () {
    var open = wrap.classList.toggle("open"); fold.inert = !open; head.setAttribute("aria-expanded", String(open));
  });
  words.textContent = title(rows.length);
  return wrap;
}
function impTick(id, on) {
  var r = impRows[id].row;
  if (on && r.needs) impRows[r.needs].box.checked = true;
  if (!on) Object.keys(impRows).forEach(function (k) { if (impRows[k].row.needs === id) impRows[k].box.checked = false; });
}
// What could not be done, with "Stäng" alone; the focus goes back to the button that asked. Used by both buttons.
var impFrom = null;
function openRefused(head, line, from) {
  impFrom = from; clear($("impLists")); $("impHead").textContent = head;
  $("impLine").textContent = line; $("impLine").className = "late-line imp-refused";
  $("impMade").hidden = $("impNote").hidden = $("impYes").hidden = true;
  $("impNo").querySelector(".label").textContent = "Stäng";
  $("impScrim").hidden = false; $("impNo").focus();
}
function openImport() {
  var f = impFiles()[$("simImport").value], box = $("impLists"); clear(box); impRows = {}; impWraps = [];
  if (f.refused) { openRefused("Importera", f.refused, $("importBtn")); return; }
  impFrom = $("importBtn"); $("impHead").textContent = "Importera";
  $("impNote").hidden = !f.newer; $("impYes").dataset.newer = f.newer ? "1" : "";
  if (f.newer) {
    // The same words and button as at start-up ("The record is one JSON file"), with "Avbryt" beside it, since the
    // record on this machine still works.
    $("impLine").textContent = NEWER_FILE[0]; $("impLine").className = "late-line";
    $("impMade").hidden = false; $("impMade").textContent = NEWER_FILE[1]; $("impNote").textContent = NEWER_FILE[3];
    $("impYes").hidden = false; $("impYes").querySelector(".label").textContent = NEWER_FILE[2];
    $("impNo").querySelector(".label").textContent = "Avbryt";
  } else {
    $("impLine").textContent = "Importen ersätter den här datorns data med filens, med de val du gör nedan.";
    $("impLine").className = "late-line"; $("impMade").hidden = false; $("impMade").textContent = f.made;
    $("impYes").hidden = false; $("impYes").querySelector(".label").textContent = "Ersätt";
    $("impNo").querySelector(".label").textContent = "Avbryt";
    function n(k) { return k === 1 ? "1 ändring" : k + " ändringar"; }
    if (f.file.length) impWraps.push(impList("file", function (k) { return "Filen har " + n(k) + " som saknas här"; }, f.file));
    if (f.here.length) impWraps.push(impList("here warn", function (k) { return "Den här datorn har " + n(k) + " som saknas i filen"; }, f.here));
    if (f.clash.length) impWraps.push(impList("clash warn", function (k) { return k === 1 ? "1 krock" : k + " krockar"; }, f.clash));
    impWraps.forEach(function (w) { box.appendChild(w); });
  }
  $("impScrim").hidden = false; $("impYes").focus();
}
function closeImport() { $("impScrim").hidden = true; impFrom.focus(); }
$("importBtn").addEventListener("click", openImport);
$("impNo").addEventListener("click", closeImport);
$("impYes").addEventListener("click", function () {
  // A file of a newer version: the popup hands over to the update's steps on the panel, where a failure says so and
  // closes, since the record here still works.
  if (this.dataset.newer) { closeImport(); startRecovery("update"); installUpdate(); return; }
  closeImport(); toast("Ersatt, efter en kopia (skiss)");
});
// With "Rensa äldre än tre år automatiskt" on, the prune happens at the day's first start and the line never shows;
// off, the line offers it ("Old history is pruned past three years").
$("autoPrune").addEventListener("change", function () { $("prune").hidden = this.checked; });
// "Rensa" asks once, as "Ta bort" does: "Rensa?" in a red border, back to "Rensa" when the focus or a click goes
// elsewhere
function disarmPrune() { $("pruneYes").classList.remove("ask"); }
$("pruneYes").addEventListener("click", function () {
  if (!this.classList.contains("ask")) { this.classList.add("ask"); return; }
  disarmPrune(); toast("Rensar efter en kopia (skiss)"); $("prune").hidden = true;
});
$("pruneYes").addEventListener("focusout", disarmPrune);
document.addEventListener("pointerdown", function (ev) { if (!$("pruneYes").contains(ev.target)) disarmPrune(); });
$("pruneNo").addEventListener("click", function () { $("prune").hidden = true; });
$("moreBtn").addEventListener("click", function () { openEntry(null); });
// Opens the entries popup; with an entry, that row is marked and the entry opens on its line above the list.
// Opens "Alla poster" with no entry; with one, the edit popup, on top of the list when a row of the list was clicked.
function openEntry(e) {
  if (!e) { $("allPop").hidden = false; markPicked(null); return; }
  var fromList = !$("allPop").hidden;
  markPicked(fromList ? e : null);
  startEdit(e, fromList);
}
function markPicked(e) {
  Array.prototype.forEach.call($("allList").children, function (li) {
    var on = !!e && li._entry === e; li.classList.toggle("picked", on);
    if (on) li.scrollIntoView({ block: "nearest" });
  });
}

// Report puller walkthrough. A pretend portal, a pretend cursor and a grid that fills in.
// Nothing is fetched or downloaded. With reduced motion the result is shown at once.
(function () {
  var LOCS = ["North", "South", "East", "West", "Central", "Downtown"];
  var REPS = ["Sales summary", "Payments", "Adjustments", "Hours worked", "New customers", "Open balances"];
  var SHORT = ["Sales", "Paid", "Adjust", "Hours", "New", "Open"];
  // Made-up row counts for each report at each location
  var ROWS = [
    [31, 212, 18, 164, 27, 44], [30, 148, 11, 120, 19, 37], [31, 187, 15, 141, 22, 41],
    [30, 160, 9, 133, 17, 29], [31, 240, 21, 188, 34, 52], [30, 131, 8, 109, 14, 26]
  ];
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var portal = document.getElementById("portal");
  var matrix = document.getElementById("matrix");
  var tabs = document.getElementById("tabs");
  var cursor = document.getElementById("cursor");
  var state = document.getElementById("state");
  var log = document.getElementById("log");
  var runBtn = document.getElementById("run");
  var fLoc = document.getElementById("f-loc"), fRep = document.getElementById("f-rep"), fExp = document.getElementById("f-exp");
  var doneN = document.getElementById("done-n"), clicks = document.getElementById("clicks");
  var cells = [], tabRows = [], totals, done, running = false, runId = 0;

  function build() {
    var html = "<span></span>";
    SHORT.forEach(function (s) { html += '<span class="col">' + s + "</span>"; });
    LOCS.forEach(function (l) {
      html += "<span>" + l + "</span>";
      for (var j = 0; j < REPS.length; j++) html += '<span class="cell"></span>';
    });
    matrix.innerHTML = html;
    cells = matrix.querySelectorAll(".cell");
    tabs.innerHTML = REPS.map(function (r) { return "<li><span>" + r + "</span><span>waiting</span></li>"; }).join("");
    tabRows = tabs.querySelectorAll("li");
  }

  function clear() {
    totals = REPS.map(function () { return { rows: 0, locs: 0 }; });
    done = 0;
    for (var i = 0; i < cells.length; i++) cells[i].className = "cell";
    for (var j = 0; j < tabRows.length; j++) { tabRows[j].className = ""; tabRows[j].lastChild.textContent = "waiting"; }
    doneN.textContent = "0"; clicks.textContent = "0";
  }

  function mark(l, r) {
    var cell = cells[l * REPS.length + r];
    cell.className = "cell on";
    totals[r].rows += ROWS[l][r]; totals[r].locs++;
    done++;
    tabRows[r].lastChild.textContent = totals[r].rows.toLocaleString("en-US") + " rows, " + totals[r].locs + " of 6 locations";
    if (totals[r].locs === LOCS.length) tabRows[r].className = "full";
    doneN.textContent = done;
    clicks.textContent = done * 5; // pick location, pick report, set dates, export, save
  }

  function sleep(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }
  function moveTo(el) {
    var a = el.getBoundingClientRect(), b = portal.getBoundingClientRect();
    cursor.style.transform = "translate(" + (a.left - b.left + a.width * 0.6) + "px," + (a.top - b.top + a.height * 0.55) + "px)";
  }
  function hit(el, ms) {
    el.classList.add("hit");
    return sleep(ms).then(function () { el.classList.remove("hit"); });
  }

  function finish() {
    running = false;
    state.className = "script-state done"; state.textContent = "Done";
    log.textContent = "Saved one spreadsheet with 6 tabs. You clicked once.";
    cursor.classList.remove("show");
    runBtn.disabled = false; runBtn.textContent = "Run it again";
  }

  async function run() {
    if (running) return;
    running = true;
    var id = ++runId;
    clear();
    runBtn.disabled = true; runBtn.textContent = "Running";
    state.className = "script-state run"; state.textContent = "Script running";

    if (calm) {
      for (var a = 0; a < LOCS.length; a++) for (var b = 0; b < REPS.length; b++) mark(a, b);
      fLoc.textContent = LOCS[5]; fRep.textContent = REPS[5];
      finish();
      return;
    }

    cursor.classList.add("show");
    cursor.classList.remove("fast");
    var n = 0;
    for (var l = 0; l < LOCS.length; l++) {
      for (var r = 0; r < REPS.length; r++) {
        if (id !== runId) return;
        var slow = n < 3; // the first three are shown step by step, then it speeds up
        var cell = cells[l * REPS.length + r];
        cell.className = "cell now";
        if (slow) {
          if (r === 0) { moveTo(fLoc); await sleep(420); fLoc.textContent = LOCS[l]; await hit(fLoc, 200); }
          moveTo(fRep); await sleep(420); fRep.textContent = REPS[r]; await hit(fRep, 200);
          moveTo(fExp); await sleep(420); await hit(fExp, 180);
        } else {
          if (n === 3) { cursor.classList.add("fast"); moveTo(fExp); }
          fLoc.textContent = LOCS[l]; fRep.textContent = REPS[r];
          fExp.classList.add("hit");
          await sleep(110);
          fExp.classList.remove("hit");
          await sleep(60);
        }
        mark(l, r);
        log.textContent = LOCS[l] + ", " + REPS[r] + ": " + ROWS[l][r] + " rows added";
        n++;
      }
    }
    await sleep(300);
    finish();
  }

  build();
  clear();
  runBtn.addEventListener("click", run);
})();

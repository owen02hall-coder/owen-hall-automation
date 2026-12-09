// Payroll roll-up. Six made-up timesheets feed one summary. Editing a punch updates the summary at once.
(function () {
  var DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  var OFF = ["", ""];
  function week(a, b, c, d, e, f, g) { return [a || OFF, b || OFF, c || OFF, d || OFF, e || OFF, f || OFF, g || OFF]; }
  var NINE = ["07:30", "17:00"], EIGHT = ["08:00", "16:00"];
  var START = [
    { name: "Ava R.", role: "Front desk", sched: 40, days: week(EIGHT, EIGHT, EIGHT, EIGHT, EIGHT) },
    { name: "Ben T.", role: "Assistant", sched: 40, days: week(NINE, NINE, NINE, NINE, ["07:30", "15:30"]) },
    { name: "Cara L.", role: "Part time", sched: 24, days: week(["09:00", "17:00"], null, ["09:00", "17:00"], null, ["09:00", "17:00"], ["09:00", "14:00"]) },
    { name: "Dan M.", role: "Assistant", sched: 40, days: week(EIGHT, EIGHT, ["08:00", ""], EIGHT, EIGHT) },
    { name: "Eli S.", role: "Manager", sched: 40, days: week(["08:00", "16:15"], ["08:00", "16:15"], ["08:00", "16:15"], ["08:00", "16:15"], ["08:00", "16:15"]) },
    { name: "Fay K.", role: "Part time", sched: 20, days: week(null, EIGHT, null, EIGHT, null, ["08:00", "12:00"]) }
  ];
  var OT_AFTER = 40, OVER_BY = 2;
  var people, sel = 3; // open on the sheet with the missing punch

  var body = document.getElementById("sum-body"), foot = document.getElementById("sum-foot");
  var sumLine = document.getElementById("sum-line"), tabs = document.getElementById("tabs");
  var days = document.getElementById("days"), sheetLine = document.getElementById("sheet-line");

  function mins(t) { var p = t.split(":"); return p.length === 2 ? +p[0] * 60 + +p[1] : NaN; }
  function dayHours(d) {
    if (!d[0] && !d[1]) return 0;
    if (!d[0] || !d[1]) return null; // one punch without the other
    var m = mins(d[1]) - mins(d[0]);
    return m > 0 ? m / 60 : null;
  }
  function tally(p) {
    var total = 0, missing = 0;
    p.days.forEach(function (d) { var h = dayHours(d); if (h === null) missing++; else total += h; });
    var ot = Math.max(0, total - OT_AFTER);
    var flags = [];
    if (missing) flags.push(["Missing punch" + (missing > 1 ? " x" + missing : ""), "warn"]);
    if (ot > 0) flags.push(["Overtime", "warn"]);
    // Past 40 scheduled hours the extra time already shows as overtime, so it is not flagged twice
    if (total - p.sched > OVER_BY && !(ot > 0 && p.sched >= OT_AFTER)) flags.push(["Over schedule by " + fmt(total - p.sched) + " h", "note"]);
    return { total: total, reg: total - ot, ot: ot, flags: flags };
  }
  function fmt(h) { var t = h.toFixed(2); return t.charAt(t.length - 1) === "0" ? t.slice(0, -1) : t; }
  function pills(flags) {
    if (!flags.length) return '<span class="pill">OK</span>';
    return flags.map(function (f) { return '<span class="pill ' + f[1] + '">' + f[0] + "</span>"; }).join("");
  }

  function renderSummary(flashIndex) {
    var T = { sched: 0, reg: 0, ot: 0, total: 0 }, need = 0, html = "";
    people.forEach(function (p, i) {
      var t = tally(p);
      T.sched += p.sched; T.reg += t.reg; T.ot += t.ot; T.total += t.total;
      if (t.flags.length) need++;
      html += '<tr data-i="' + i + '"' + (i === sel ? ' class="sel"' : "") + ">" +
        '<td><button type="button" class="who" aria-label="Open the timesheet for ' + p.name + '">' + p.name + "<small>" + p.role + "</small></button></td>" +
        '<td class="num opt">' + fmt(p.sched) + '</td><td class="num opt">' + fmt(t.reg) + "</td>" +
        '<td class="num' + (t.ot ? " ot" : "") + '">' + fmt(t.ot) + '</td><td class="num">' + fmt(t.total) + "</td>" +
        "<td>" + pills(t.flags) + "</td></tr>";
    });
    body.innerHTML = html;
    foot.innerHTML = '<tr><td>All six</td><td class="num opt">' + fmt(T.sched) + '</td><td class="num opt">' + fmt(T.reg) +
      '</td><td class="num">' + fmt(T.ot) + '</td><td class="num">' + fmt(T.total) + "</td><td></td></tr>";
    sumLine.textContent = need ? need + " of 6 timesheets need a look before payroll runs." : "All 6 timesheets are clean. Ready for payroll.";
    if (typeof flashIndex === "number") {
      var row = body.children[flashIndex];
      if (row) for (var c = 0; c < row.children.length; c++) row.children[c].classList.add("flash");
    }
  }

  function renderTabs() {
    tabs.innerHTML = people.map(function (p, i) {
      return '<button type="button" data-i="' + i + '" aria-pressed="' + (i === sel) + '">' + p.name + "</button>";
    }).join("");
  }

  function renderSheetLine() {
    var p = people[sel], t = tally(p);
    sheetLine.innerHTML = "<b>" + p.name + "</b> <span>" + fmt(t.total) + " h this week, scheduled " + fmt(p.sched) + "</span> " + pills(t.flags);
  }

  function dayCell(row, d) {
    var h = dayHours(d), out = row.querySelector(".h");
    row.classList.toggle("miss", h === null);
    out.textContent = h === null ? "Missing" : h ? fmt(h) + " h" : "Off";
    row.querySelectorAll("input").forEach(function (inp) { inp.classList.toggle("empty", !inp.value); });
  }

  function renderSheet() {
    var p = people[sel];
    days.innerHTML = "";
    p.days.forEach(function (d, i) {
      var row = document.createElement("div");
      row.className = "day";
      row.innerHTML = "<span>" + DAYS[i] + "</span>" +
        '<input type="time" value="' + d[0] + '" aria-label="' + p.name + " " + DAYS[i] + ' clock in">' +
        '<input type="time" value="' + d[1] + '" aria-label="' + p.name + " " + DAYS[i] + ' clock out">' +
        '<span class="h"></span>';
      var ins = row.querySelectorAll("input");
      [0, 1].forEach(function (k) {
        ins[k].addEventListener("input", function () {
          d[k] = ins[k].value;
          dayCell(row, d);
          renderSummary(sel);
          renderSheetLine();
        });
      });
      days.appendChild(row);
      dayCell(row, d);
    });
    renderSheetLine();
  }

  function pick(i) { sel = i; renderTabs(); renderSheet(); renderSummary(); }
  function reset() {
    people = START.map(function (p) {
      return { name: p.name, role: p.role, sched: p.sched, days: p.days.map(function (d) { return [d[0], d[1]]; }) };
    });
    pick(3);
  }

  body.addEventListener("click", function (e) {
    var tr = e.target.closest("tr");
    if (!tr) return;
    pick(+tr.getAttribute("data-i"));
    var box = days.getBoundingClientRect();
    if (box.top > window.innerHeight - 80) tabs.scrollIntoView({ block: "start" });
  });
  tabs.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (b) pick(+b.getAttribute("data-i"));
  });
  document.getElementById("reset").addEventListener("click", reset);
  reset();
})();

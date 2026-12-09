// Expense upload tool. Reads a card export (CSV) in the page, sorts each line into a category
// and flags odd lines. The file is never uploaded: there is no network call in this script.
(function () {
  var SAMPLE = [
    "Date,Description,Amount,Location",
    "11/02,OFFICE SUPPLY CO 0412,84.17,North",
    "11/03,CITY WATER UTILITY,142.60,North",
    "11/03,LUNCH CAFE 118,23.40,South",
    "11/04,CLOUD SOFTWARE SUBSCR,49.00,Central",
    "11/04,CLOUD SOFTWARE SUBSCR,49.00,Central",
    "11/05,FUEL STOP 221,61.25,East",
    "11/06,PRINTER TONER DIRECT,67.90,West",
    "11/06,ELECTRIC COMPANY AUTOPAY,318.44,Central",
    "11/07,PARKING GARAGE 14,18.00,Downtown",
    "11/08,POS PURCHASE 7731,212.00,South",
    "11/09,COFFEE CART,14.75,North",
    "11/10,HVAC REPAIR SERVICE,420.00,East",
    "11/11,OFFICE SUPPLY CO 0412,612.40,Downtown",
    "11/12,INTERNET SERVICE MONTHLY,89.99,South",
    "11/12,PIZZA RESTAURANT 22,58.10,West",
    "11/13,AIRLINE TICKET 0098812,384.20,Central",
    "11/14,HOTEL 2 NIGHTS,296.00,Central",
    "11/15,SHIPPING AND POSTAGE,27.35,North",
    "11/16,JANITOR CLEANING MONTHLY,260.00,West",
    "11/17,ONLINE ORDER 20931,76.48,East",
    "11/18,LOCAL MAILER ADS,340.00,Downtown",
    "11/19,OFFICE PAPER CASE,52.30,South",
    "11/20,CATERING ORDER TEAM LUNCH,486.00,Central",
    "11/21,FUEL STOP 221,57.80,East",
    "11/22,PHONE SERVICE MONTHLY,131.12,North",
    "11/23,APP SUBSCR ANNUAL,119.00,West",
    "11/24,OFFICE SUPPLY CO REFUND,-24.99,North",
    "11/25,SIGN SHOP BANNER,185.00,Downtown",
    "11/26,PLUMBER REPAIR CALL,175.00,South",
    "11/27,LUNCH CAFE 118,31.65,South"
  ].join("\n");

  // First match wins, so the more specific words come first
  var RULES = [
    ["Advertising", [" ADS", "MAILER", "SIGN SHOP", "PRINT SHOP", "ADVERTIS", "MARKETING"]],
    ["Meals", ["CAFE", "LUNCH", "RESTAURANT", "COFFEE", "PIZZA", "CATERING", "DINER", "BAKERY"]],
    ["Software", ["SOFTWARE", "SUBSCR", "CLOUD", "APP "]],
    ["Utilities", ["UTILITY", "ELECTRIC", "WATER", "INTERNET", "PHONE", "GAS COMPANY"]],
    ["Travel", ["AIRLINE", "HOTEL", "PARKING", " RIDE ", "RENTAL CAR", "TOLL"]],
    ["Fuel", ["FUEL", "GAS STATION"]],
    ["Repairs and upkeep", ["REPAIR", "PLUMB", "HVAC", "CLEANING", "JANITOR", "LANDSCAP"]],
    ["Shipping", ["SHIPPING", "POSTAGE", "COURIER", "FREIGHT"]],
    ["Office supplies", ["OFFICE", "PAPER", "PRINTER", "TONER"]]
  ];
  var UNC = "Uncategorized";
  var CATS = RULES.map(function (r) { return r[0]; }).sort().concat([UNC]);

  var drop = document.getElementById("drop"), err = document.getElementById("err");
  var results = document.getElementById("results"), linesEl = document.getElementById("lines");
  var catsEl = document.getElementById("cats"), totalsEl = document.getElementById("totals");
  var fAll = document.getElementById("f-all"), fFlag = document.getElementById("f-flag");
  var rows = [], onlyFlagged = false, sourceName = "";

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function money(n) { return (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  // A small CSV reader that understands quoted fields and commas inside quotes
  function parseCSV(text) {
    var out = [], row = [], cell = "", q = false;
    text = text.replace(/^﻿/, "");
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') q = false;
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); cell = "";
        if (row.some(function (x) { return x.trim() !== ""; })) out.push(row);
        row = [];
      } else cell += c;
    }
    row.push(cell);
    if (row.some(function (x) { return x.trim() !== ""; })) out.push(row);
    return out;
  }

  function findCol(head, words) {
    for (var w = 0; w < words.length; w++)
      for (var i = 0; i < head.length; i++)
        if (head[i].toLowerCase().indexOf(words[w]) !== -1) return i;
    return -1;
  }
  function toAmount(s) {
    s = String(s || "").trim();
    var neg = /^\(.*\)$/.test(s) || /^-/.test(s) || /-$/.test(s);
    var n = parseFloat(s.replace(/[^0-9.]/g, ""));
    return isFinite(n) ? (neg ? -n : n) : NaN;
  }
  function categorize(desc) {
    var d = " " + desc.toUpperCase() + " ";
    for (var i = 0; i < RULES.length; i++)
      for (var k = 0; k < RULES[i][1].length; k++)
        if (d.indexOf(RULES[i][1][k]) !== -1) return RULES[i][0];
    return UNC;
  }

  function load(text, name) {
    var table = parseCSV(text);
    if (table.length < 2) return fail("That file has no rows to sort. It needs a header row and at least one charge.");
    var head = table[0];
    var cDesc = findCol(head, ["description", "merchant", "payee", "memo", "name", "detail"]);
    var cAmt = findCol(head, ["amount", "debit", "charge", "total"]);
    var cDate = findCol(head, ["date", "posted"]);
    var cExtra = findCol(head, ["location", "card", "member", "employee"]);
    if (cDesc === -1 || cAmt === -1) return fail("Could not find the columns. The file needs a header row with a description column and an amount column.");
    rows = [];
    for (var i = 1; i < table.length; i++) {
      var r = table[i], amt = toAmount(r[cAmt]), desc = (r[cDesc] || "").trim();
      if (!desc || !isFinite(amt)) continue;
      rows.push({ date: cDate === -1 ? "" : (r[cDate] || "").trim(), desc: desc, amt: amt, extra: cExtra === -1 || cExtra === cDesc ? "" : (r[cExtra] || "").trim(), cat: categorize(desc) });
    }
    if (!rows.length) return fail("No charges found. Each row needs a description and a number in the amount column.");
    err.hidden = true;
    sourceName = name;
    document.getElementById("file-name").textContent = name;
    results.hidden = false;
    onlyFlagged = false;
    fAll.setAttribute("aria-pressed", "true"); fFlag.setAttribute("aria-pressed", "false");
    render();
    return true;
  }
  function fail(msg) { err.textContent = msg; err.hidden = false; return false; }

  function median(a) { a = a.slice().sort(function (x, y) { return x - y; }); var m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }

  function flagAll() {
    var seen = {}, byCat = {};
    rows.forEach(function (r) {
      r.flags = [];
      var key = r.date + "|" + r.desc.toUpperCase() + "|" + r.amt.toFixed(2);
      if (seen[key]) r.flags.push("Duplicate");
      seen[key] = true;
      if (r.amt > 0 && r.cat !== UNC) (byCat[r.cat] = byCat[r.cat] || []).push(r.amt);
    });
    rows.forEach(function (r) {
      if (r.cat === UNC) r.flags.push("No category");
      var list = byCat[r.cat];
      if (list && list.length >= 3 && r.amt > 3 * median(list)) r.flags.push("Unusually large");
    });
  }

  function render() {
    flagAll();
    var total = 0, flagged = 0, sums = {};
    rows.forEach(function (r) { total += r.amt; if (r.flags.length) flagged++; sums[r.cat] = (sums[r.cat] || 0) + r.amt; });
    totalsEl.innerHTML = "<span><b>" + rows.length + "</b>lines</span><span><b>" + money(total) + "</b>total</span><span><b>" + flagged + "</b>flagged</span>";
    var names = Object.keys(sums).sort(function (a, b) { return sums[b] - sums[a]; });
    var top = Math.max.apply(null, names.map(function (n) { return Math.abs(sums[n]); })) || 1;
    catsEl.innerHTML = names.map(function (n) {
      return '<li' + (n === UNC ? ' class="unc"' : "") + "><span>" + esc(n) + '</span><span class="num">' + money(sums[n]) +
        '</span><i><b style="width:' + Math.max(2, (Math.abs(sums[n]) / top) * 100) + '%"></b></i></li>';
    }).join("");

    var html = "";
    rows.forEach(function (r, i) {
      if (onlyFlagged && !r.flags.length) return;
      var opts = CATS.map(function (c) { return "<option" + (c === r.cat ? " selected" : "") + ">" + c + "</option>"; }).join("");
      html += '<div class="line' + (r.cat === UNC ? " unc" : "") + '">' +
        '<div class="desc">' + esc(r.desc) + "<small>" + esc([r.date, r.extra].filter(Boolean).join(", ")) + "</small></div>" +
        '<div class="amt' + (r.amt < 0 ? " credit" : "") + '">' + money(r.amt) + "</div>" +
        '<div class="meta"><select data-i="' + i + '" aria-label="Category for ' + esc(r.desc) + '">' + opts + "</select>" +
        r.flags.map(function (f) { return '<span class="pill warn">' + f + "</span>"; }).join("") + "</div></div>";
    });
    linesEl.innerHTML = html || '<p class="hint" style="padding:14px 0">No flagged lines. Everything has a category and nothing looks odd.</p>';
    fFlag.textContent = "Flagged only (" + flagged + ")";
  }

  linesEl.addEventListener("change", function (e) {
    if (e.target.tagName !== "SELECT") return;
    rows[+e.target.getAttribute("data-i")].cat = e.target.value;
    render();
  });
  function setFilter(flag) {
    onlyFlagged = flag;
    fAll.setAttribute("aria-pressed", String(!flag)); fFlag.setAttribute("aria-pressed", String(flag));
    render();
  }
  fAll.addEventListener("click", function () { setFilter(false); });
  fFlag.addEventListener("click", function () { setFilter(true); });

  function download(name, text) {
    var url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    var a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
  }
  function q(s) { s = String(s); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  document.getElementById("save").addEventListener("click", function () {
    var out = ["Date,Description,Amount,Category,Flags"].concat(rows.map(function (r) {
      return [q(r.date), q(r.desc), r.amt.toFixed(2), q(r.cat), q(r.flags.join("; "))].join(",");
    }));
    download("sorted-expenses.csv", out.join("\n"));
  });
  document.getElementById("get-sample").addEventListener("click", function (e) {
    e.preventDefault();
    download("sample-card-export.csv", SAMPLE);
  });

  function readFile(file) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return fail("That file is over 5 MB. Try one month at a time.");
    var reader = new FileReader();
    reader.onload = function () { if (load(String(reader.result), file.name)) results.scrollIntoView({ block: "start" }); };
    reader.onerror = function () { fail("Could not read that file. Save it as a CSV and try again."); };
    reader.readAsText(file);
  }
  document.getElementById("file").addEventListener("change", function (e) { readFile(e.target.files[0]); e.target.value = ""; });
  document.getElementById("use-sample").addEventListener("click", function () {
    load(SAMPLE, "Sample card export");
    results.scrollIntoView({ block: "start" });
  });
  ["dragenter", "dragover"].forEach(function (n) {
    drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.add("over"); });
  });
  ["dragleave", "drop"].forEach(function (n) {
    drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.remove("over"); });
  });
  drop.addEventListener("drop", function (e) { readFile(e.dataTransfer.files[0]); });

  // Show the sample right away so the page is never empty
  load(SAMPLE, "Sample card export");
})();

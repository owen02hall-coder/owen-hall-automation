// Staffing check. Payroll as a share of collections for six made-up locations,
// compared with a benchmark band the visitor can move. Everything runs in the page.
(function () {
  var START = [
    { name: "North", coll: 182000, pay: 46400 },
    { name: "South", coll: 96000, pay: 33100 },
    { name: "East", coll: 140000, pay: 37000 },
    { name: "West", coll: 121000, pay: 24800 },
    { name: "Central", coll: 210000, pay: 62500 },
    { name: "Downtown", coll: 88000, pay: 23300 }
  ];
  var SCALE = 50; // the track runs from 0% to 50%
  var WEEKS = 4.33;
  var data;

  var list = document.getElementById("locs");
  var target = document.getElementById("target");
  var width = document.getElementById("width");
  var rate = document.getElementById("rate");
  var verdict = document.getElementById("verdict");

  function num(el, fallback) {
    var v = parseFloat(el.value);
    return isFinite(v) && v >= 0 ? v : fallback;
  }
  function money(n) { return "$" + Math.round(n).toLocaleString("en-US"); }
  function hoursText(h) {
    var r = h >= 20 ? Math.round(h / 5) * 5 : Math.round(h);
    return r < 1 ? "an hour or less" : "about " + r + " hours";
  }

  function build() {
    list.innerHTML = "";
    data.forEach(function (d, i) {
      var row = document.createElement("div");
      row.className = "loc";
      row.innerHTML =
        "<h3>" + d.name + "</h3>" +
        '<span class="pill"></span>' +
        '<div class="track-wrap"><div class="track"><span class="band"></span><span class="dot"></span></div>' +
        '<div class="scale" aria-hidden="true"><span>0%</span><span>10%</span><span>20%</span><span>30%</span><span>40%</span><span>50%</span></div></div>' +
        '<p class="advice"></p>' +
        '<div class="ins">' +
        '<label class="field">Collections<input type="number" inputmode="numeric" min="0" step="1000" data-k="coll" value="' + d.coll + '" aria-label="' + d.name + ' monthly collections in dollars"></label>' +
        '<label class="field">Payroll<input type="number" inputmode="numeric" min="0" step="500" data-k="pay" value="' + d.pay + '" aria-label="' + d.name + ' monthly payroll in dollars"></label>' +
        "</div>";
      row.querySelectorAll("input").forEach(function (inp) {
        inp.addEventListener("input", function () {
          d[inp.getAttribute("data-k")] = num(inp, 0);
          update();
        });
      });
      list.appendChild(row);
      d.row = row;
    });
  }

  function update() {
    var t = num(target, 26), w = num(width, 2), r = Math.max(1, num(rate, 24));
    var lo = t - w, hi = t + w;
    document.getElementById("target-out").textContent = t;
    document.getElementById("width-out").textContent = w;
    var over = 0, under = 0, ok = 0, cut = 0, add = 0;

    data.forEach(function (d) {
      var row = d.row;
      var pct = d.coll > 0 ? (d.pay / d.coll) * 100 : 0;
      var flag = "ok", label = "About right", cls = "pill", advice;
      if (d.coll <= 0) {
        flag = "none"; label = "No collections"; cls = "pill note";
        advice = "Enter collections to check this location.";
      } else if (pct > hi) {
        var hCut = (d.pay - (hi / 100) * d.coll) / r / WEEKS;
        flag = "over"; label = "Overstaffed"; cls = "pill warn"; over++; cut += hCut;
        advice = "Payroll is <b>" + pct.toFixed(1) + "%</b> of collections, " + money(d.pay - (hi / 100) * d.coll) + " a month above the band. <b>Cut " + hoursText(hCut) + " a week</b> to get back inside it.";
      } else if (pct < lo) {
        var hAdd = ((lo / 100) * d.coll - d.pay) / r / WEEKS;
        flag = "under"; label = "Understaffed"; cls = "pill note"; under++; add += hAdd;
        advice = "Payroll is <b>" + pct.toFixed(1) + "%</b> of collections, below the band. There is room to <b>add " + hoursText(hAdd) + " a week</b>.";
      } else {
        ok++;
        advice = "Payroll is <b>" + pct.toFixed(1) + "%</b> of collections, inside the band. No change suggested.";
      }
      row.setAttribute("data-flag", flag);
      var pill = row.querySelector(".pill");
      pill.className = cls; pill.textContent = label;
      row.querySelector(".advice").innerHTML = advice;
      var band = row.querySelector(".band");
      band.style.left = Math.max(0, (lo / SCALE) * 100) + "%";
      band.style.width = Math.min(100, ((hi - Math.max(0, lo)) / SCALE) * 100) + "%";
      row.querySelector(".dot").style.left = Math.max(0, Math.min(100, (pct / SCALE) * 100)) + "%";
    });

    var parts = [over + " overstaffed", ok + " about right", under + " understaffed"];
    var tail = "";
    if (over) tail += " Across the overstaffed locations that is " + hoursText(cut) + " a week to cut.";
    if (under) tail += " The understaffed ones have room for " + hoursText(add) + " a week.";
    verdict.innerHTML = "<b>" + parts.join(", ") + ".</b>" + tail;
  }

  function reset() {
    data = START.map(function (d) { return { name: d.name, coll: d.coll, pay: d.pay }; });
    target.value = 26; width.value = 2; rate.value = 24;
    build(); update();
  }

  [target, width, rate].forEach(function (el) { el.addEventListener("input", update); });
  document.getElementById("reset").addEventListener("click", reset);
  reset();
})();

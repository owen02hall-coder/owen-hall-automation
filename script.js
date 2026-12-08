// Copy the email address, switch between light and dark, and run the example in the opening.
(function () {
  var copy = document.getElementById("copy");
  var out = document.getElementById("copied");
  if (copy) {
    copy.addEventListener("click", function () {
      var address = document.getElementById("addr").textContent.trim();
      var fail = function () { out.textContent = "Could not copy. Select the address above instead."; };
      try {
        navigator.clipboard.writeText(address).then(function () { out.textContent = "Copied " + address; }, fail);
      } catch (e) { fail(); }
    });
  }

  var toggle = document.getElementById("theme");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var root = document.documentElement;
      var current = root.getAttribute("data-theme") ||
        (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      var next = current === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("oh-theme", next); } catch (e) {}
    });
  }
})();

// The running example in the opening. The HTML already holds the finished frame,
// so with no script or with reduced motion the visitor sees a complete report.
(function () {
  var box = document.getElementById("auto");
  if (!box || !window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var runs = [
    { title: "Weekly sales report",
      ins: ["Sales spreadsheet", "17 emails", "Voice note", "Receipt photos"],
      rows: [["Jobs finished", 42, 84], ["Quotes sent", 17, 46], ["New customers", 9, 30], ["Unpaid invoices", 4, 16]],
      toast: ["Report in your inbox", "Monday 7:00 AM, before you got in"] },
    { title: "Invoice follow-ups",
      ins: ["Unpaid list", "Old email threads", "Payment notes", "Customer contacts"],
      rows: [["Invoice 1042, 14 days late", "Reminder drafted"], ["Invoice 1038, 9 days late", "Reminder drafted"], ["Invoice 1031", "Paid, closed"], ["Invoice 1027, 30 days late", "Call suggested", "flag"]],
      toast: ["2 reminders ready to send", "Nothing goes out until you press Approve"] },
    { title: "Payroll summary",
      ins: ["Timesheets", "Time off texts", "Schedule photo", "Shift swaps"],
      rows: [["Front desk hours", 78, 44], ["Field crew hours", 164, 92], ["Overtime hours", 6, 8], ["Missing punches", "2 flagged", "flag"]],
      toast: ["Payroll summary ready", "2 missing punches flagged for you"] },
    { title: "Inventory check",
      ins: ["Stock count sheet", "Supplier emails", "Last 30 days sales", "Shelf photos"],
      rows: [["Items counted", 312, 96], ["Running low", 7, 22], ["Out of stock", 2, 8], ["Reorder list", "Drafted"]],
      toast: ["Reorder list drafted", "7 items low, ready for your OK"] }
  ];

  var title = document.getElementById("auto-title");
  var state = document.getElementById("auto-state");
  var chips = box.querySelectorAll(".auto-in li");
  var rows = box.querySelectorAll(".auto-rows li");
  var toast = box.querySelector(".auto-toast");
  var at = 0;

  function countUp(el, to) {
    var start = null;
    function step(now) {
      if (start === null) start = now;
      var k = Math.min(1, (now - start) / 600);
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function later(fn, ms) {
    setTimeout(function wait() {
      if (document.hidden) { setTimeout(wait, 400); return; }
      fn();
    }, ms);
  }

  function play() {
    var run = runs[at];
    var i;
    title.textContent = run.title;
    state.textContent = "Running";
    box.classList.add("run", "busy");
    toast.classList.remove("on");
    toast.querySelector("b").textContent = run.toast[0];
    toast.querySelector("small").textContent = run.toast[1];
    for (i = 0; i < chips.length; i++) { chips[i].classList.remove("on"); chips[i].textContent = run.ins[i]; }
    for (i = 0; i < rows.length; i++) {
      var r = run.rows[i], v = rows[i].querySelector(".v"), bar = rows[i].querySelector("i");
      var isNum = typeof r[1] === "number";
      rows[i].classList.remove("on");
      rows[i].querySelector(".l").textContent = r[0];
      v.className = "v" + (isNum ? "" : " pill" + (r[2] === "flag" ? " flag" : ""));
      v.textContent = isNum ? "0" : r[1];
      bar.hidden = !isNum;
      bar.firstChild.style.width = isNum ? r[2] + "%" : "0";
    }
    box.classList.remove("swap");

    chips.forEach(function (chip, n) {
      later(function () { chip.classList.add("on"); }, 250 + n * 330);
    });
    rows.forEach(function (row, n) {
      later(function () {
        row.classList.add("on");
        if (typeof run.rows[n][1] === "number") countUp(row.querySelector(".v"), run.rows[n][1]);
      }, 1500 + n * 380);
    });
    later(function () {
      toast.classList.add("on");
      box.classList.remove("busy");
      state.textContent = "Done";
    }, 3400);
    later(function () { box.classList.add("swap"); }, 6600);
    later(function () { at = (at + 1) % runs.length; play(); }, 6950);
  }

  play();
})();

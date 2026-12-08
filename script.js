// Copy the email address, and switch between light and dark.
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

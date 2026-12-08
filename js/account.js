(function () {
  "use strict";
  var KEY = "cc-account", st = {};
  try { st = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { st = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  var inEl = document.getElementById("signed-in"), outEl = document.getElementById("signed-out");
  function show() { inEl.hidden = !!st.out; outEl.hidden = !st.out; }
  document.getElementById("sign-out").addEventListener("click", function () { st.out = true; save(); show(); outEl.querySelector("h1").focus && outEl.querySelector("#sign-in").focus(); });
  document.getElementById("sign-in").addEventListener("click", function () { st.out = false; save(); show(); });
  document.querySelectorAll(".setting").forEach(function (b) {
    var k = b.getAttribute("data-key");
    if (st[k] !== undefined) b.setAttribute("aria-checked", st[k] ? "true" : "false");
    b.addEventListener("click", function () { var on = b.getAttribute("aria-checked") !== "true"; b.setAttribute("aria-checked", on ? "true" : "false"); st[k] = on; save(); });
  });
  if (/[?&]state=empty/.test(location.search)) {
    document.querySelector("#upcoming .next-up").hidden = true;
    document.getElementById("no-upcoming").hidden = false;
    document.getElementById("past").hidden = true;
  }
  show();
})();

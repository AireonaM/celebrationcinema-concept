/* Celebration Cinema advance ticket buying. Plain JavaScript, no build step. */
(function () {
  "use strict";

  var FILMS = {
    doomsday: { title: "Avengers: Doomsday", sub: "Opens Fri, Dec 18", line: "The next chapter of a franchise you already follow, in a format worth planning ahead for.", length: "Runtime to be announced" },
    dune: { title: "Dune: Part Three", sub: "Opens Fri, Dec 18", line: "The final chapter of the desert saga, on the biggest screen we have.", length: "Runtime to be announced" }
  };
  var DAYS = [
    { dow: "Fri", date: "Dec 18" }, { dow: "Sat", date: "Dec 19" }, { dow: "Sun", date: "Dec 20" },
    { dow: "Mon", date: "Dec 21" }, { dow: "Tue", date: "Dec 22", discount: true }
  ];
  var FORMATS = ["Standard", "70mm IMAX"];
  var TIMES = ["4:00 PM", "7:30 PM", "10:15 PM"];
  var THEATERS = [
    { id: "GR North", name: "Celebration Cinema GR North", area: "Grand Rapids, Michigan", note: "Standard screens" },
    { id: "Woodland Mall", name: "Celebration Cinema Woodland Mall", area: "Grand Rapids, Michigan", note: "Standard screens" },
    { id: "Crossroads IMAX", name: "Celebration Cinema Crossroads", area: "Portage, Michigan", note: "70mm IMAX and standard screens" },
    { id: "Lansing", name: "Celebration Cinema Lansing", area: "Lansing, Michigan", note: "Standard screens" }
  ];
  var ROWS = ["A", "B", "C", "D", "E", "F", "G"];
  var COLS = 10, AISLE_AFTER = 5, FEE = 1.5, MAX_TICKETS = 8;

  /* ---------- storage (works from a double-clicked file) ---------- */
  var mem = null;
  function read() {
    try { return JSON.parse(localStorage.getItem("cc-alpha") || "{}"); } catch (e) {}
    try { if (mem === null) mem = JSON.parse(window.name || "{}"); } catch (e2) { mem = {}; }
    return mem || {};
  }
  function write(o) {
    try { localStorage.setItem("cc-alpha", JSON.stringify(o)); return; } catch (e) {}
    mem = o;
    try { window.name = JSON.stringify(o); } catch (e2) {}
  }
  var db = read();
  db.draft = db.draft || {};
  db.orders = db.orders || [];
  var d = db.draft;
  function save() { write(db); }

  var q = new URLSearchParams(location.search);
  if (q.get("film") && FILMS[q.get("film")]) { d.film = q.get("film"); d.seats = []; }
  if (q.get("day") !== null && DAYS[+q.get("day")]) { d.day = +q.get("day"); d.seats = []; }
  if (q.get("fmt") && FORMATS.indexOf(q.get("fmt")) > -1) { d.fmt = q.get("fmt"); d.seats = []; }
  if (q.get("time") && TIMES.indexOf(q.get("time")) > -1) { d.time = q.get("time"); d.seats = []; }
  if (!d.film) d.film = "doomsday";
  if (d.day === undefined) d.day = 0;
  if (!d.fmt) d.fmt = "Standard";
  if (!d.tickets) d.tickets = 3;
  if (!d.theater) d.theater = "GR North";
  if (!d.seats) d.seats = [];
  if (!d.time || isSold(d.film, d.day, d.fmt, d.time)) d.time = firstOpenTime(d.film, d.day, d.fmt);
  save();

  /* ---------- helpers ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function money(n) { return "$" + n.toFixed(2); }
  function isSold(film, day, fmt, time) {
    var ti = TIMES.indexOf(time);
    return (day * 2 + ti + (fmt === "70mm IMAX" ? 1 : 0) + (film === "dune" ? 2 : 0)) % 7 === 5;
  }
  function firstOpenTime(film, day, fmt) {
    for (var i = 0; i < TIMES.length; i++) if (!isSold(film, day, fmt, TIMES[i])) return TIMES[i];
    return TIMES[0];
  }
  function price(day, fmt) {
    var imax = fmt === "70mm IMAX";
    if (DAYS[day].discount) return imax ? 12 : 9;
    return imax ? 16.5 : 12.5;
  }
  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003; return h; }
  function taken(r, c) {
    var key = [d.film, d.day, d.fmt, d.time, r, c].join("|");
    return hash(key) % 100 < 26;
  }
  function seatId(r, c) { return r + c; }
  function theaterName() {
    for (var i = 0; i < THEATERS.length; i++) if (THEATERS[i].id === d.theater) return THEATERS[i].name;
    return THEATERS[0].name;
  }
  function showtimeText() {
    return DAYS[d.day].dow + ", " + DAYS[d.day].date + " at " + d.time + ", " + d.fmt;
  }
  function chipGroup(host, items, isPressed, isDisabled, onPick, noteFn) {
    host.textContent = "";
    items.forEach(function (it, i) {
      var b = el("button", { type: "button", "class": "chip", "aria-pressed": String(isPressed(i)) });
      b.appendChild(document.createTextNode(it.label));
      if (noteFn && noteFn(i)) b.appendChild(el("span", { "class": "chip-note" }, noteFn(i)));
      if (isDisabled(i)) { b.disabled = true; b.appendChild(el("span", { "class": "chip-note" }, "Sold out")); }
      b.addEventListener("click", function () { onPick(i); });
      host.appendChild(b);
    });
  }
  function setLink(a, enabled) {
    a.setAttribute("aria-disabled", enabled ? "false" : "true");
    if (!enabled) a.setAttribute("tabindex", "-1"); else a.removeAttribute("tabindex");
  }
  function guardLinks() {
    document.querySelectorAll('a[aria-disabled="true"]').forEach(function (a) {
      a.addEventListener("click", function (e) { if (a.getAttribute("aria-disabled") === "true") e.preventDefault(); });
    });
  }
  function fillFilm() {
    document.querySelectorAll("[data-film-title]").forEach(function (n) { n.textContent = FILMS[d.film].title; });
    document.querySelectorAll("[data-theater]").forEach(function (n) { n.textContent = theaterName(); });
  }

  /* ---------- shared pickers ---------- */
  var moveNote = "";
  function moveIfSold() {
    var was = d.time; moveNote = "";
    if (isSold(d.film, d.day, d.fmt, d.time)) {
      d.time = firstOpenTime(d.film, d.day, d.fmt);
      moveNote = was + " is sold out for " + DAYS[d.day].dow + " " + DAYS[d.day].date + " in " + d.fmt + ", so we moved you to " + d.time + ". Pick another time if you prefer.";
    }
  }
  function paintMoveNote() {
    var n = $("#time-note"); if (!n) return;
    n.hidden = !moveNote; if (moveNote) n.querySelector("span").textContent = moveNote;
  }
  function renderPickers(onChange) {
    var days = $("#day-chips");
    if (days) chipGroup(days, DAYS.map(function (x) { return { label: x.dow + " " + x.date }; }),
      function (i) { return d.day === i; }, function () { return false; },
      function (i) { d.day = i; d.seats = []; moveIfSold(); save(); redraw(); },
      function (i) { return DAYS[i].discount ? "Discount Day" : ""; });
    var fm = $("#format-chips");
    if (fm) chipGroup(fm, FORMATS.map(function (x) { return { label: x }; }),
      function (i) { return d.fmt === FORMATS[i]; }, function () { return false; },
      function (i) { d.fmt = FORMATS[i]; d.seats = []; moveIfSold(); save(); redraw(); },
      function (i) { return money(price(d.day, FORMATS[i])) + " each"; });
    var tm = $("#time-chips");
    if (tm) chipGroup(tm, TIMES.map(function (x) { return { label: x }; }),
      function (i) { return d.time === TIMES[i]; }, function (i) { return isSold(d.film, d.day, d.fmt, TIMES[i]); },
      function (i) { d.time = TIMES[i]; d.seats = []; moveNote = ""; save(); redraw(); });
    function redraw() { renderPickers(onChange); if (onChange) onChange(); paintMoveNote(); }
  }
  function renderStepper(onChange) {
    var out = $("#ticket-count"), minus = $("#tickets-minus"), plus = $("#tickets-plus");
    if (!out) return;
    function paint() {
      out.textContent = d.tickets;
      minus.disabled = d.tickets <= 1; plus.disabled = d.tickets >= MAX_TICKETS;
    }
    minus.addEventListener("click", function () { d.tickets--; d.seats = []; save(); paint(); if (onChange) onChange(); });
    plus.addEventListener("click", function () { d.tickets++; d.seats = []; save(); paint(); if (onChange) onChange(); });
    paint();
  }

  /* ---------- pages ---------- */
  var page = document.body.getAttribute("data-page");
  fillFilm();

  if (page === "movie") {
    $("#film-line").textContent = FILMS[d.film].line;
    $("#film-sub").textContent = FILMS[d.film].sub;
    var poster = $("#poster");
    if (d.film === "dune") { poster.classList.add("alt"); poster.classList.remove("art-doomsday"); poster.classList.add("art-dune"); }
    $("#poster-title").textContent = FILMS[d.film].title;
    $("#poster-sub").textContent = FILMS[d.film].sub;
    var priceNote = function () {
      var base = price(d.day, d.fmt);
      $("#price-note").textContent = money(base) + " per ticket + " + money(FEE) + " booking fee per ticket. Total shown before you pay.";
      $("#day-note").hidden = !DAYS[d.day].discount;
    };
    renderPickers(priceNote); renderStepper(); priceNote();
  }

  if (page === "showtimes") {
    var host = $("#showtime-list");
    function groupNote() { var g = $("#group-note"); if (g) g.textContent = "We will look for " + d.tickets + (d.tickets === 1 ? " seat" : " seats") + " side by side. You can change this later."; }
    renderStepper(groupNote); groupNote();
    var draw = function () {
      renderPickers(draw);
      host.textContent = "";
      Object.keys(FILMS).forEach(function (fid) {
        var card = el("section", { "class": "col-6 card stack-md" });
        var head = el("div", { "class": "film-head" });
        head.appendChild(el("div", { "class": "thumb " + (fid === "dune" ? "art-dune" : "art-doomsday"), role: "img", "aria-label": FILMS[fid].title + " artwork" }));
        head.appendChild(el("h2", { "class": "t-subheading" }, FILMS[fid].title));
        card.appendChild(head);
        FORMATS.forEach(function (f) {
          var line = el("div", { "class": "row" });
          var label = el("div", { "class": "t-label", style: "width:200px" }, f + " · " + money(price(d.day, f)));
          line.appendChild(label);
          TIMES.forEach(function (t) {
            var sold = isSold(fid, d.day, f, t);
            var a = el(sold ? "span" : "a", { "class": "chip", href: "seats.html?film=" + fid + "&day=" + d.day + "&fmt=" + encodeURIComponent(f) + "&time=" + encodeURIComponent(t) }, t);
            if (sold) { a.setAttribute("aria-disabled", "true"); a.appendChild(el("span", { "class": "chip-note" }, "Sold out")); a.removeAttribute("href"); }
            else if (DAYS[d.day].discount) a.appendChild(el("span", { "class": "chip-note" }, "Discount Day"));
            line.appendChild(a);
          });
          card.appendChild(line);
        });
        host.appendChild(card);
      });
      $("#day-note").hidden = !DAYS[d.day].discount;
    };
    draw();
  }

  if (page === "seats") {
    var mapHost = $("#seat-rows"), warn = $("#seat-warning"), msg = $("#seat-message");
    var reviewLink = $("#review-link");
    function autoPick() {
      var n = d.tickets, best = null, order = ["C", "D", "B", "E", "A", "F", "G"];
      for (var oi = 0; oi < order.length && !best; oi++) {
        var r = order[oi];
        var starts = [];
        for (var s0 = 1; s0 + n - 1 <= COLS; s0++) starts.push(s0);
        starts.sort(function (a, b) { return Math.abs(a + (n - 1) / 2 - 6) - Math.abs(b + (n - 1) / 2 - 6) || a - b; });
        for (var si = 0; si < starts.length; si++) {
          var start = starts[si], end = start + n - 1, ok = true;
          if (start <= AISLE_AFTER && end > AISLE_AFTER) ok = false;
          for (var c = start; ok && c <= end; c++) if (taken(r, c)) ok = false;
          if (ok && !leavesGap(r, start, end)) { best = { r: r, start: start, end: end }; break; }
        }
      }
      d.seats = [];
      if (best) for (var k = best.start; k <= best.end; k++) d.seats.push(seatId(best.r, k));
      save();
      return !!best;
    }
    function leavesGap(r, start, end) {
      var sel = {}; for (var c = start; c <= end; c++) sel[c] = true;
      return gapsFor(r, sel).length > 0;
    }
    function gapsFor(r, sel) {
      var out = [];
      for (var c = 1; c <= COLS; c++) {
        if (taken(r, c) || sel[c]) continue;
        var lo = c <= AISLE_AFTER ? 1 : AISLE_AFTER + 1, hi = c <= AISLE_AFTER ? AISLE_AFTER : COLS;
        var left = c - 1 < lo || taken(r, c - 1) || sel[c - 1];
        var right = c + 1 > hi || taken(r, c + 1) || sel[c + 1];
        var nearSel = sel[c - 1] || sel[c + 1];
        if (left && right && nearSel) out.push(c);
      }
      return out;
    }
    function groupState() {
      var rows = {}, n = d.seats.length;
      d.seats.forEach(function (x) { var r = x.charAt(0); (rows[r] = rows[r] || []).push(+x.slice(1)); });
      var rl = Object.keys(rows).sort();
      var together = n > 0 && rl.length === 1;
      if (together && n > 1) {
        var cols = rows[rl[0]].slice().sort(function (a, b) { return a - b; });
        for (var i = 1; i < cols.length; i++) if (cols[i] !== cols[i - 1] + 1) together = false;
        if (cols[0] <= AISLE_AFTER && cols[cols.length - 1] > AISLE_AFTER) together = false;
      }
      return { rows: rl, together: together };
    }
    function selectedMap() {
      var m = {};
      d.seats.forEach(function (s) { var r = s.charAt(0); (m[r] = m[r] || {})[+s.slice(1)] = true; });
      return m;
    }
    function drawSeats() {
      var m = selectedMap(), gaps = [];
      mapHost.textContent = "";
      ROWS.forEach(function (r) {
        var rowGaps = gapsFor(r, m[r] || {});
        rowGaps.forEach(function (c) { gaps.push(seatId(r, c)); });
        var line = el("div", { "class": "seat-row" });
        line.appendChild(el("span", { "class": "row-letter" }, r));
        for (var c = 1; c <= COLS; c++) {
          (function (c) {
            var id = seatId(r, c);
            var b = el("button", { type: "button", "class": "seat", "aria-pressed": String(!!(m[r] && m[r][c])), "aria-label": "Row " + r + ", seat " + c + (taken(r, c) ? ", taken" : "") }, id);
            if (taken(r, c)) b.disabled = true;
            if (rowGaps.indexOf(c) > -1) { b.classList.add("left-open"); b.setAttribute("aria-label", b.getAttribute("aria-label") + ", would be left empty on its own"); }
            b.addEventListener("click", function () {
              var i = d.seats.indexOf(id);
              if (i > -1) d.seats.splice(i, 1);
              else if (d.seats.length < d.tickets) d.seats.push(id);
              else { d.seats.shift(); d.seats.push(id); }
              d.seats.sort();
              var gs2 = groupState();
              $("#found").textContent = d.seats.length === d.tickets
                ? (gs2.together || d.tickets === 1 ? "You chose your own seats. They sit side by side." : "You chose your own seats. They are not side by side.")
                : "You are choosing your own seats. Pick " + (d.tickets - d.seats.length) + " more.";
              save(); drawSeats(); drawOrder();
            });
            line.appendChild(b);
            if (c === AISLE_AFTER) line.appendChild(el("span", { "class": "aisle" }));
          })(c);
        }
        mapHost.appendChild(line);
      });
      if (gaps.length) {
        warn.hidden = false;
        warn.querySelector("span").textContent = "Seat " + gaps.join(", ") + " would be left empty on its own (dashed outline). You can still continue, or move a seat to avoid it.";
      } else warn.hidden = true;
      var split = $("#seat-split"), gs = groupState();
      if (split) {
        var show = d.seats.length === d.tickets && d.tickets > 1 && !gs.together;
        split.hidden = !show;
        if (show) split.querySelector("span").textContent = gs.rows.length > 1
          ? "Your seats are in rows " + gs.rows.join(" and ") + ", so your group will not sit side by side. Move them into one row to stay together."
          : "Your seats are not next to each other (there is a gap or the aisle between them). Move them side by side to stay together.";
      }
    }
    function drawOrder() {
      var unit = price(d.day, d.fmt), fee = FEE * d.tickets, sub = unit * d.tickets;
      $("#o-showtime").textContent = DAYS[d.day].dow + " " + DAYS[d.day].date + " · " + d.time + ", " + d.fmt;
      $("#o-tickets-label").textContent = d.tickets + (d.tickets === 1 ? " ticket" : " tickets") + " × " + money(unit);
      $("#o-tickets").textContent = money(sub);
      $("#o-seats").textContent = d.seats.length ? d.seats.join(", ") : "Not chosen yet";
      $("#o-fee-label").textContent = "Booking fee (" + money(FEE) + " each)";
      $("#o-fee").textContent = money(fee);
      $("#o-total").textContent = money(sub + fee);
      var ready = d.seats.length === d.tickets;
      setLink(reviewLink, ready);
      msg.textContent = ready
        ? (groupState().together || d.tickets === 1 ? d.tickets + " seats together on one page. Review your total when you are ready." : d.tickets + " seats chosen, not side by side. You can still review your total.")
        : "Choose " + (d.tickets - d.seats.length) + " more " + (d.tickets - d.seats.length === 1 ? "seat" : "seats") + " to continue.";
      if (ready && d.tickets === 1) msg.textContent = "1 seat chosen. Review your total when you are ready.";
      $("#day-note").hidden = !DAYS[d.day].discount;
    }
    function fresh() {
      var found = autoPick();
      $("#found").textContent = found
        ? "We found " + d.tickets + (d.tickets === 1 ? " seat" : " seats") + " together. Change group size or pick your own."
        : "We could not find " + d.tickets + " seats together for this showtime. Try another showtime, or pick your own seats.";
      drawSeats(); drawOrder();
    }
    renderPickers(fresh);
    renderStepper(fresh);
    if (d.seats.length !== d.tickets) fresh(); else { $("#found").textContent = groupState().together || d.tickets === 1 ? "Your seats are saved. Change group size or pick your own." : "Your saved seats are not side by side. Change group size or pick your own."; drawSeats(); drawOrder(); }
    guardLinks();
  }

  if (page === "checkout") {
    var empty = $("#empty-cart"), body = $("#checkout-body");
    if (d.seats.length !== d.tickets || !d.seats.length) { empty.hidden = false; body.hidden = true; }
    else {
      var unit = price(d.day, d.fmt), fee = FEE * d.tickets, sub = unit * d.tickets;
      var list = $("#ticket-lines");
      d.seats.forEach(function (s, i) {
        var li = el("li");
        li.appendChild(el("span", {}, "Ticket " + (i + 1) + " · Row " + s.charAt(0) + ", seat " + s.slice(1)));
        li.appendChild(el("span", {}, money(unit)));
        list.appendChild(li);
      });
      $("#o-showtime").textContent = DAYS[d.day].dow + " " + DAYS[d.day].date + " · " + d.time + ", " + d.fmt;
      $("#o-tickets-label").textContent = d.tickets + (d.tickets === 1 ? " ticket" : " tickets");
      $("#o-tickets").textContent = money(sub);
      $("#o-seats").textContent = d.seats.join(", ");
      $("#o-fee-label").textContent = "Booking fee (" + money(FEE) + " each)";
      $("#o-fee").textContent = money(fee);
      $("#o-total").textContent = money(sub + fee);
      $("#pay-amount").textContent = money(sub + fee);
      $("#pay-intro").textContent = d.tickets + (d.tickets === 1 ? " ticket" : " tickets") + ", one payment.";

      var form = $("#pay-form"), payBtn = $("#pay-btn");
      var checks = {
        name: function (v) { return v.trim().split(/\s+/).length >= 2 && v.trim().length >= 4 ? "" : "Enter the name as it appears on the card, first and last."; },
        number: function (v) { var s = v.replace(/\s|-/g, ""); return /^\d{16}$/.test(s) ? "" : "Enter the 16 digits on the front of the card."; },
        expiry: function (v) {
          var m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(v.trim());
          if (!m) return "Use month and year, like 08/28.";
          var mo = +m[1], yr = 2000 + +m[2];
          if (mo < 1 || mo > 12) return "Month must be between 01 and 12.";
          var now = new Date();
          if (yr < now.getFullYear() || (yr === now.getFullYear() && mo < now.getMonth() + 1)) return "This card has expired. Use a card that has not expired.";
          return "";
        },
        cvv: function (v) { return /^\d{3,4}$/.test(v.trim()) ? "" : "Enter the 3 or 4 digit code on the card."; }
      };
      function check(name) {
        var input = form.elements[name], wrap = input.closest(".field"), err = checks[name](input.value);
        wrap.classList.toggle("is-error", !!err);
        wrap.querySelector(".helper span").textContent = err;
        input.setAttribute("aria-invalid", err ? "true" : "false");
        return !err;
      }
      function digits(v, max) { return v.replace(/\D/g, "").slice(0, max); }
      form.elements.number.addEventListener("input", function (e) { var v = digits(e.target.value, 16); e.target.value = v.replace(/(\d{4})(?=\d)/g, "$1 "); });
      form.elements.expiry.addEventListener("input", function (e) { var v = digits(e.target.value, 4); e.target.value = v.length > 2 ? v.slice(0, 2) + "/" + v.slice(2) : v; });
      form.elements.cvv.addEventListener("input", function (e) { e.target.value = digits(e.target.value, 4); });
      Object.keys(checks).forEach(function (n) {
        form.elements[n].addEventListener("blur", function () { if (form.elements[n].value) check(n); });
        form.elements[n].addEventListener("input", function () { if (form.elements[n].closest(".field").classList.contains("is-error")) check(n); });
      });
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (payBtn.classList.contains("is-loading")) return;
        var good = true, first = null;
        Object.keys(checks).forEach(function (n) { if (!check(n)) { good = false; if (!first) first = form.elements[n]; } });
        $("#form-error").hidden = good;
        if (!good) { first.focus(); return; }
        payBtn.classList.add("is-loading"); payBtn.setAttribute("aria-disabled", "true");
        $("#pay-label").textContent = "Processing";
        setTimeout(function () {
          var alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", code = "";
          for (var i = 0; i < 8; i++) code += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
          var order = { code: code, film: d.film, day: d.day, fmt: d.fmt, time: d.time, tickets: d.tickets, seats: d.seats.slice(), total: sub + fee, theater: theaterName() };
          db.orders.unshift(order); db.last = order; d.seats = []; save();
          location.href = "confirmation.html";
        }, 1200);
      });
    }
  }

  if (page === "confirmation") {
    var o = db.last;
    if (!o) { $("#no-order").hidden = false; $("#order-view").hidden = true; }
    else {
      $("#c-film").textContent = FILMS[o.film].title;
      $("#c-show").textContent = DAYS[o.day].dow + ", " + DAYS[o.day].date + " · " + o.time + " · " + o.fmt;
      $("#c-seats").textContent = "Seats " + o.seats.join(", ") + " · " + o.tickets + (o.tickets === 1 ? " ticket" : " tickets");
      $("#c-theater").textContent = o.theater;
      $("#c-code").textContent = "Confirmation # " + o.code;
      $("#c-total").textContent = "Paid " + money(o.total);
    }
  }

  if (page === "tickets") {
    var list2 = $("#order-list");
    if (!db.orders.length) $("#no-tickets").hidden = false;
    db.orders.forEach(function (o) {
      var t = el("article", { "class": "ticket" });
      var left = el("div", { "class": "stack-md" });
      left.appendChild(el("div", { "class": "thumb thumb-lg " + (o.film === "dune" ? "art-dune" : "art-doomsday"), role: "img", "aria-label": FILMS[o.film].title + " artwork" }));
      left.appendChild(el("p", { "class": "t-overline" }, o.theater));
      left.appendChild(el("h2", { "class": "t-subheading" }, FILMS[o.film].title));
      left.appendChild(el("p", {}, DAYS[o.day].dow + ", " + DAYS[o.day].date + " · " + o.time + " · " + o.fmt));
      left.appendChild(el("p", { "class": "muted" }, "Seats " + o.seats.join(", ") + " · " + o.tickets + (o.tickets === 1 ? " ticket" : " tickets") + " · Paid " + money(o.total)));
      var right = el("div", {});
      right.appendChild(el("p", { "class": "t-overline" }, "Confirmation"));
      right.appendChild(el("p", { "class": "code" }, o.code));
      t.appendChild(left); t.appendChild(right);
      list2.appendChild(t);
    });
  }

  if (page === "theaters") {
    var th = $("#theater-list"), note = $("#theater-note");
    function drawTheaters() {
      th.textContent = "";
      THEATERS.forEach(function (t) {
        var card = el("section", { "class": "col-6 card stack-md" });
        card.appendChild(el("h2", { "class": "t-subheading" }, t.name));
        card.appendChild(el("p", { "class": "muted" }, t.area + " · " + t.note));
        var b = el("button", { type: "button", "class": "chip", "aria-pressed": String(d.theater === t.id) }, d.theater === t.id ? "Your theater" : "Choose this theater");
        b.addEventListener("click", function () { d.theater = t.id; save(); drawTheaters(); });
        card.appendChild(b);
        th.appendChild(card);
      });
      note.textContent = "Showing times for " + theaterName() + ".";
    }
    drawTheaters();
  }

  guardLinks();
})();

(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.add("js");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- header ---------- */
  var header = document.querySelector(".site-header");
  function onScroll() { if (header) header.classList.toggle("is-scrolled", window.scrollY > 8); }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- mobile menu ---------- */
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("site-nav");
  function setMenu(open) {
    document.body.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.querySelector(".menu-toggle__text").textContent = open ? "Close" : "Menu";
    if (open) { var first = nav.querySelector("a"); if (first) first.focus(); }
  }
  if (toggle && nav) {
    toggle.addEventListener("click", function () { setMenu(toggle.getAttribute("aria-expanded") !== "true"); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("menu-open")) { setMenu(false); toggle.focus(); }
      if (document.body.classList.contains("menu-open")) trapFocus(document.querySelector(".site-header"), e);
    });
    window.matchMedia("(min-width: 901px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });
  }

  /* ---------- reveal on scroll ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- helpers ---------- */
  var lastFocus = null;
  function trapFocus(container, e) {
    if (e.key !== "Tab") return;
    var f = container.querySelectorAll("button, [href], video[controls], [tabindex]:not([tabindex='-1'])");
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------- shutter intro cleanup ---------- */
  var shutter = document.querySelector(".shutter");
  if (shutter) {
    if (doc.classList.contains("shutter-on")) {
      setTimeout(function () { doc.classList.remove("shutter-on"); shutter.remove(); }, 1400);
    } else { shutter.remove(); }
  }

  /* ---------- hero slideshow ---------- */
  // slides marked data-wide-only put faces behind the headline on tall phone screens, so phones skip them
  var slides = Array.prototype.filter.call(document.querySelectorAll(".hero__slide"), function (sl) {
    return !(sl.hasAttribute("data-wide-only") && window.matchMedia("(max-width: 760px)").matches);
  });
  var totalEl = document.querySelector(".hero__total");
  if (totalEl) totalEl.textContent = ("0" + slides.length).slice(-2);
  if (slides.length > 1) {
    var cur = 0, timer = null, heroVisible = true;
    var countEl = document.querySelector(".hero__count b");
    var whereEl = document.querySelector(".hero__where");
    function loadRest() {
      slides.forEach(function (sl) {
        sl.querySelectorAll("source[data-srcset]").forEach(function (so) { so.srcset = so.dataset.srcset; so.removeAttribute("data-srcset"); });
        var im = sl.querySelector("img[data-srcset]"); if (!im) return;
        im.srcset = im.dataset.srcset; im.src = im.dataset.src;
        im.removeAttribute("data-srcset"); im.removeAttribute("data-src");
      });
    }
    function go(n) {
      var next = slides[n].querySelector("img");
      if (!next.complete || !next.naturalWidth) return; // wait until it has loaded
      slides[cur].classList.remove("is-active");
      cur = n;
      slides[cur].classList.add("is-active");
      if (countEl) countEl.textContent = ("0" + (cur + 1)).slice(-2);
      if (whereEl) whereEl.textContent = slides[cur].dataset.caption || "";
    }
    var paused = false, hovering = false;
    function start() { if (!timer && !reduceMotion) timer = setInterval(function () { if (heroVisible && !paused && !hovering && !document.hidden) go((cur + 1) % slides.length); }, 6000); }
    var heroEl = document.querySelector(".hero");
    var pauseBtn = document.querySelector(".hero__pause");
    if (pauseBtn) pauseBtn.addEventListener("click", function () {
      paused = !paused;
      pauseBtn.setAttribute("aria-pressed", String(paused));
      pauseBtn.setAttribute("aria-label", paused ? "Play slideshow" : "Pause slideshow");
    });
    heroEl.addEventListener("focusin", function () { hovering = true; });
    heroEl.addEventListener("focusout", function () { hovering = false; });
    if (document.readyState === "complete") { loadRest(); start(); }
    else window.addEventListener("load", function () { loadRest(); start(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { heroVisible = en[0].isIntersecting; }).observe(document.querySelector(".hero"));
    }
  }

  /* ---------- services: active item follows hover/focus/click on desktop ---------- */
  var svcs = document.querySelectorAll(".svc");
  if (svcs.length) {
    var setSvc = function (li) {
      svcs.forEach(function (x) {
        var on = x === li;
        x.classList.toggle("is-active", on);
        x.querySelector(".svc__btn").setAttribute("aria-expanded", String(on));
      });
    };
    var wide = window.matchMedia("(min-width: 900px)");
    svcs.forEach(function (li) {
      li.addEventListener("mouseenter", function () { if (wide.matches) setSvc(li); });
      li.querySelector(".svc__btn").addEventListener("click", function () { setSvc(li); });
      li.addEventListener("focusin", function () { if (wide.matches) setSvc(li); });
    });
  }

  /* ---------- lightbox ---------- */
  var lb = document.getElementById("lightbox");
  if (lb) {
    var lbImg = lb.querySelector("img");
    var lbCap = lb.querySelector(".lightbox__caption");
    var lbCount = lb.querySelector(".lightbox__count");
    var items = [], idx = 0;

    function visibleItems(group) {
      return Array.prototype.filter.call(document.querySelectorAll('[data-lightbox="' + group + '"]'), function (a) {
        return !a.closest("[hidden]");
      });
    }
    function show(i) {
      idx = (i + items.length) % items.length;
      var a = items[idx];
      lbImg.src = a.getAttribute("href");
      lbImg.alt = a.querySelector("img") ? a.querySelector("img").alt : "";
      lbCap.textContent = a.dataset.caption || "";
      lbCount.textContent = (idx + 1) + " / " + items.length;
      // preload neighbour
      var n = items[(idx + 1) % items.length]; if (n) { var pre = new Image(); pre.src = n.getAttribute("href"); }
    }
    function open(a) {
      items = visibleItems(a.dataset.lightbox);
      lastFocus = a;
      lb.classList.add("is-open"); lb.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      show(items.indexOf(a));
      lb.querySelector(".lightbox__close").focus();
      try { history.pushState({ lightbox: true }, ""); } catch (err) {}
    }
    window.addEventListener("popstate", function () { if (lb.classList.contains("is-open")) close(true); });
    function close(fromHistory) {
      if (!lb.classList.contains("is-open")) return;
      if (fromHistory !== true && history.state && history.state.lightbox) { history.back(); return; }
      lb.classList.remove("is-open"); lb.setAttribute("aria-hidden", "true");
      document.body.style.overflow = ""; lbImg.removeAttribute("src");
      if (lastFocus) lastFocus.focus();
    }
    document.addEventListener("click", function (e) {
      var a = e.target.closest("[data-lightbox]");
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); open(a);
    });
    lb.querySelector(".lightbox__close").addEventListener("click", function () { close(); });
    lb.querySelector(".lightbox__prev").addEventListener("click", function () { show(idx - 1); });
    lb.querySelector(".lightbox__next").addEventListener("click", function () { show(idx + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb || e.target.classList.contains("lightbox__stage")) close(); });
    lb.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") show(idx + 1);
      else if (e.key === "ArrowLeft") show(idx - 1);
      trapFocus(lb, e);
    });
    var sx = null, sy = null;
    lb.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(idx + (dx < 0 ? 1 : -1));
      else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) close();
      sx = sy = null;
    });
  }

  /* ---------- portfolio filters ---------- */
  var filterBar = document.querySelector(".filters");
  if (filterBar) {
    var figs = document.querySelectorAll(".masonry figure");
    var status = document.getElementById("filter-status");
    function applyFilter(cat, push) {
      var count = 0;
      figs.forEach(function (f) {
        var show = cat === "all" || f.dataset.cat === cat;
        f.hidden = !show; if (show) count++;
      });
      filterBar.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.filter === cat)); });
      if (status) status.textContent = count + " photographs shown";
      if (push) history.replaceState(null, "", cat === "all" ? location.pathname : "#" + cat);
    }
    filterBar.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      applyFilter(b.dataset.filter, true);
      var grid = document.querySelector(".masonry");
      if (grid) {
        var y = grid.getBoundingClientRect().top + window.scrollY - filterBar.offsetHeight - 90;
        if (window.scrollY > y + 40) window.scrollTo({ top: y, behavior: reduceMotion ? "auto" : "smooth" });
      }
    });
    var initial = location.hash.replace("#", "");
    if (initial && filterBar.querySelector('[data-filter="' + initial + '"]')) applyFilter(initial, false);
  }

  /* ---------- enquiry form -> WhatsApp ---------- */
  var form = document.getElementById("enquiry");
  if (form) {
    var WA = "916385157602";
    var dateInput = form.querySelector("#f-date");
    if (dateInput) { var t = new Date(); dateInput.min = t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + "-" + ("0" + t.getDate()).slice(-2); }
    var pre = new URLSearchParams(location.search).get("type");
    if (pre) { var sel = form.querySelector("#f-type"); Array.prototype.forEach.call(sel.options, function (o) { if (o.value.toLowerCase().indexOf(pre.toLowerCase()) === 0) sel.value = o.value; }); }

    function setError(field, msg) {
      var el = form.querySelector("#" + field.id + "-error");
      field.setAttribute("aria-invalid", msg ? "true" : "false");
      if (el) el.textContent = msg || "";
    }
    function validate() {
      var ok = true, firstBad = null;
      var name = form.querySelector("#f-name"), phone = form.querySelector("#f-phone"), type = form.querySelector("#f-type");
      [name, phone, type].forEach(function (f) { setError(f, ""); });
      if (!name.value.trim()) { setError(name, "Please tell us your name."); ok = false; firstBad = firstBad || name; }
      var digits = phone.value.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
      if (!/^[6-9]\d{9}$/.test(digits)) { setError(phone, "Please enter a 10-digit mobile number."); ok = false; firstBad = firstBad || phone; }
      if (!type.value) { setError(type, "Please choose what you're planning."); ok = false; firstBad = firstBad || type; }
      if (firstBad) firstBad.focus();
      return ok;
    }
    var sending = false;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sending || !validate()) return;
      sending = true;
      var btn = form.querySelector("[type=submit]"); btn.disabled = true;
      setTimeout(function () { sending = false; btn.disabled = false; }, 3000);
      var v = function (id) { var el = form.querySelector(id); return el ? el.value.trim() : ""; };
      var date = v("#f-date");
      var nice = date ? new Date(date + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "Not fixed yet";
      var lines = [
        "Hello Studios by TTK, I'd like to check availability.",
        "",
        "Name: " + v("#f-name"),
        "Phone: " + v("#f-phone"),
        "Occasion: " + v("#f-type"),
        "Date: " + nice,
        "Venue / city: " + (v("#f-place") || "—"),
        "Coverage: " + (v("#f-cover") || "—")
      ];
      if (v("#f-msg")) lines.push("", v("#f-msg"));
      var url = "https://wa.me/" + WA + "?text=" + encodeURIComponent(lines.join("\n"));
      var st = document.getElementById("form-status");
      st.hidden = false;
      st.innerHTML = 'Opening WhatsApp with your details. If nothing opens, <a href="' + url + '" target="_blank" rel="noopener">tap here</a> or call <a href="tel:+916385157602">63851 57602</a>.';
      window.open(url, "_blank", "noopener");
    });
    form.querySelectorAll("input, select").forEach(function (f) {
      f.addEventListener("input", function () { if (f.getAttribute("aria-invalid") === "true") setError(f, ""); });
    });
  }

  /* ---------- mobile booking bar: show after the first screen, hide on the contact page ---------- */
  var bar = document.querySelector(".book-bar");
  if (bar) {
    if (document.getElementById("enquiry")) bar.remove();
    else {
      var onBar = function () { bar.classList.toggle("is-shown", window.scrollY > window.innerHeight * 0.6); };
      onBar(); window.addEventListener("scroll", onBar, { passive: true });
    }
  }

  /* footer year */
  var y = document.getElementById("year"); if (y) y.textContent = new Date().getFullYear();
})();

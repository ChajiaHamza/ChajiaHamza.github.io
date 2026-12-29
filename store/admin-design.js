/* ============================================================
   تكنو ستور — design tab
   The client picks a design from the gallery's own set (themes.js
   holds the 25 entries from ../designs/assets/designs.json). Picking
   one repaints the whole store at once, and the choice stays on this
   device. Everything else on the tab is an override on top of it:
   accent, corner radius, font, light or dark ground.
   ============================================================ */
(function () {
  "use strict";

  var ACCENTS = ["#C9F24D", "#3B82F6", "#22C55E", "#EF4444", "#F59E0B", "#8B5CF6", "#EC4899", "#14B8A6", "#0A0A0A", "#FFFFFF"];
  var filter = "all";
  var wired = false;

  function T() { return window.StoreTheme; }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function catName(k) {
    var c = T().CATS.filter(function (x) { return x.k === k; })[0];
    return c ? c.t : k;
  }
  function fontName(k) { return (T().FONTS[k] || T().FONTS.sans).t; }

  /* the preview is drawn with the design's own tokens */
  function shotStyle(d) {
    var x = d.t;
    var f = (T().FONTS[x.font] || T().FONTS.sans).d;
    return "--dz-bg:" + x.bg + ";--dz-surface:" + x.surface + ";--dz-text:" + x.text +
      ";--dz-muted:" + x.muted + ";--dz-accent:" + x.accent + ";--dz-accentText:" + x.accentText +
      ";--dz-line:" + x.line + ";--dz-r:" + x.radius + ";--dz-font:" + f;
  }

  function cardHtml(d, curId) {
    var on = d.id === curId;
    return '<button type="button" class="dz-card" data-dz="' + esc(d.id) + '" aria-pressed="' + (on ? "true" : "false") + '" style="' + shotStyle(d) + '">' +
      '<span class="dz-shot" aria-hidden="true">' +
        '<span class="bar"><span class="dot"></span><span class="ln"></span><span class="pill"></span></span>' +
        '<span class="hero"><span class="btn"></span></span>' +
        '<span class="row"><span class="tile"></span><span class="tile"></span></span>' +
        '<span class="foot"><span class="ln"></span><span class="ln" style="flex:.5"></span></span>' +
      '</span>' +
      '<span class="dz-meta">' +
        '<span><span class="dz-name">' + esc(d.name) + '</span><br><span class="dz-cat">' + esc(catName(d.cat)) + ' · ' + esc(fontName(d.t.font)) + '</span></span>' +
        '<span class="dz-tags">' + (d.muse ? '<span class="dz-new">جديد</span>' : '') + '<span class="dz-on"' + (on ? "" : " hidden") + '>' + ico("check") + '</span></span>' +
      '</span>' +
    '</button>';
  }

  function paintGrid() {
    var grid = document.getElementById("dzGrid");
    if (!grid) return;
    var st = T().get();
    var list = T().DESIGNS.filter(function (d) { return filter === "all" || d.cat === filter; });
    grid.innerHTML = list.map(function (d) { return cardHtml(d, st.design); }).join("");
    paintIcons(grid);
  }

  function paintNow() {
    var box = document.getElementById("dzNow");
    if (!box) return;
    var cur = T().current();
    var t = cur.tokens;
    box.innerHTML = '<span class="dz-swatches" aria-hidden="true">' +
        '<i style="background:' + t.bg + '"></i>' +
        '<i style="background:' + t.surface + '"></i>' +
        '<i style="background:' + t.accent + '"></i>' +
        '<i style="background:' + t.text + '"></i>' +
      '</span>' +
      'الديزاين الحالي: <b>' + esc(cur.name) + '</b>' +
      '<span class="dz-cat"> · ' + esc(catName(cur.cat)) + ' · ' + esc(fontName(t.font)) + ' · ' + esc(t.radius) + '</span>';
  }

  function paintFilters() {
    var box = document.getElementById("dzFilters");
    if (!box) return;
    box.innerHTML = T().CATS.map(function (c) {
      return '<button type="button" class="dz-chip' + (filter === c.k ? " is-on" : "") + '" data-dzf="' + esc(c.k) + '" aria-pressed="' + (filter === c.k ? "true" : "false") + '">' + esc(c.t) + '</button>';
    }).join("");
  }

  function paintControls() {
    var st = T().get();
    var cur = T().current();
    var grid = document.getElementById("dzAccents");
    if (grid) {
      var accent = (cur.tokens.accent || "").toLowerCase();
      grid.innerHTML = ACCENTS.map(function (c) {
        return '<button type="button" class="dz-accent" data-dza="' + c + '" aria-pressed="' + (c.toLowerCase() === accent ? "true" : "false") + '" aria-label="لون ' + c + '" style="background:' + c + '"></button>';
      }).join("");
    }
    var color = document.getElementById("dzColor");
    if (color && document.activeElement !== color) color.value = cur.tokens.accent;
    var range = document.getElementById("dzRadius");
    var rv = document.getElementById("dzRadiusV");
    var r = parseInt(cur.tokens.radius, 10) || 14;
    if (range) range.value = String(r);
    if (rv) rv.textContent = r + "px";
    document.querySelectorAll("#dzFonts [data-dzf2]").forEach(function (b) {
      b.classList.toggle("is-on", b.getAttribute("data-dzf2") === (st.font || cur.tokens.font));
      b.setAttribute("aria-pressed", b.getAttribute("data-dzf2") === (st.font || cur.tokens.font) ? "true" : "false");
    });
    document.querySelectorAll("#dzBgs [data-dzb]").forEach(function (b) {
      b.classList.toggle("is-on", b.getAttribute("data-dzb") === st.bg);
      b.setAttribute("aria-pressed", b.getAttribute("data-dzb") === st.bg ? "true" : "false");
    });
    var any = !!(st.accent || st.radius || st.font || st.bg !== "auto");
    var reset = document.getElementById("dzReset");
    if (reset) reset.disabled = !any;
  }

  function paintBrand() {
    var st = typeof readStoreSettings === "function" ? readStoreSettings() : null;
    if (!st) return;
    var name = st.name || "تكنو ستور";
    document.querySelectorAll("[data-brand-name]").forEach(function (el) { el.textContent = name; });
    var t = document.querySelector("title");
    if (t && /لوحة التحكم/.test(t.textContent)) t.textContent = "لوحة التحكم — " + name;
  }

  function paintIdentity() {
    var st = typeof readStoreSettings === "function" ? readStoreSettings() : null;
    if (!st) return;
    var n = document.getElementById("dzName"), c = document.getElementById("dzCity"), w = document.getElementById("dzWa");
    if (n && document.activeElement !== n) n.value = st.name || "";
    if (c && document.activeElement !== c) c.value = st.city || "";
    if (w && document.activeElement !== w) w.value = st.wa || "";
  }

  function renderDesign() {
    paintFilters();
    paintGrid();
    paintNow();
    paintControls();
    paintIdentity();
    paintBrand();
  }
  window.renderDesign = renderDesign;

  /* ---------------- picking ---------------- */
  function pick(id) {
    var out = T().set({ design: id });
    renderDesign();
    if (typeof toast === "function") toast("طُبِّق الديزاين: " + out.name);
    if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
  }

  function wire() {
    if (wired) return;
    wired = true;
    var view = document.getElementById("viewDesign");
    if (!view) return;

    view.addEventListener("click", function (e) {
      var card = e.target.closest("[data-dz]");
      if (card) { pick(card.getAttribute("data-dz")); return; }

      var chip = e.target.closest("[data-dzf]");
      if (chip) { filter = chip.getAttribute("data-dzf"); paintFilters(); paintGrid(); return; }

      var sw = e.target.closest("[data-dza]");
      if (sw) { T().set({ accent: sw.getAttribute("data-dza") }); renderDesign(); if (typeof toast === "function") toast("تغيّر لون المتجر."); return; }

      var fb = e.target.closest("[data-dzf2]");
      if (fb) { T().set({ font: fb.getAttribute("data-dzf2") }); renderDesign(); return; }

      var bb = e.target.closest("[data-dzb]");
      if (bb) { T().set({ bg: bb.getAttribute("data-dzb") }); renderDesign(); return; }

      if (e.target.closest("#dzReset")) {
        T().reset();
        renderDesign();
        if (typeof toast === "function") toast("رجع الديزاين كما هو في المعرض.");
        return;
      }

      if (e.target.closest("#dzSaveIdent")) {
        var name = (document.getElementById("dzName").value || "").trim();
        var city = (document.getElementById("dzCity").value || "").trim();
        var waRaw = (document.getElementById("dzWa").value || "").trim();
        var digits = waRaw.replace(/[^0-9]/g, "");
        var hint = document.getElementById("dzIdentHint");
        if (!name) { if (hint) hint.textContent = "اكتب اسم المتجر."; return; }
        if (digits.length < 9 || digits.length > 15) { if (hint) hint.textContent = "رقم واتساب غير صحيح: 9 إلى 15 رقمًا، محليًا (06…) أو دوليًا (+212…)."; return; }
        if (digits.length === 10 && digits.charAt(0) === "0") digits = "212" + digits.slice(1);
        saveStoreSettings({ name: name, city: city, wa: digits });
        paintBrand();
        paintIdentity();
        if (hint) hint.textContent = "حُفظت بيانات المتجر. تظهر في الواجهة عند فتحها أو تحديثها.";
        if (typeof toast === "function") toast("حُفظت بيانات المتجر.");
      }
    });

    var range = document.getElementById("dzRadius");
    if (range) {
      range.addEventListener("input", function () {
        var v = document.getElementById("dzRadiusV");
        if (v) v.textContent = range.value + "px";
        T().set({ radius: range.value + "px" });
        paintNow();
      });
      range.addEventListener("change", function () { paintControls(); });
    }

    var color = document.getElementById("dzColor");
    if (color) {
      color.addEventListener("input", function () {
        T().set({ accent: color.value });
        paintNow();
        var grid = document.getElementById("dzAccents");
        if (grid) grid.querySelectorAll("[data-dza]").forEach(function (b) {
          b.setAttribute("aria-pressed", b.getAttribute("data-dza").toLowerCase() === color.value.toLowerCase() ? "true" : "false");
        });
      });
    }

    /* the storefront may be open in another tab: follow the same choice */
    window.addEventListener("storage", function (e) {
      if (e.key !== T().KEY) return;
      T().apply(T().get());
      renderDesign();
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    wire();
    renderDesign();
  });
})();

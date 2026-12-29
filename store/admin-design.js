/* ============================================================
   تكنو ستور — design tab
   The client picks a design from the gallery's own set (themes.js holds
   the 25 gallery entries plus Muse's four), then adjusts it: ready-made
   palettes or the three colours one by one, an Arabic font and a Latin
   font chosen independently, corner radius and the ground.
   Everything applies at once and is kept on this device.
   ============================================================ */
(function () {
  "use strict";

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

  /* ---------------- designs ---------------- */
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
      '<span class="dz-cat"> · ' + esc(catName(cur.cat)) + ' · ' + esc(t.radius) + '</span>';
  }

  function paintFilters() {
    var box = document.getElementById("dzFilters");
    if (!box) return;
    box.innerHTML = T().CATS.map(function (c) {
      return '<button type="button" class="dz-chip' + (filter === c.k ? " is-on" : "") + '" data-dzf="' + esc(c.k) + '" aria-pressed="' + (filter === c.k ? "true" : "false") + '">' + esc(c.t) + '</button>';
    }).join("");
  }

  /* ---------------- colours ---------------- */
  function paintPalettes() {
    var box = document.getElementById("dzPals");
    if (!box) return;
    var cur = T().current();
    box.innerHTML = T().PALETTES.map(function (p) {
      var on = (cur.tokens.accent || "").toLowerCase() === p.accent.toLowerCase() &&
               (cur.tokens.bg || "").toLowerCase() === p.bg.toLowerCase();
      return '<button type="button" class="dz-pal' + (on ? " is-on" : "") + '" data-pal="' + p.id + '" aria-pressed="' + (on ? "true" : "false") + '">' +
        '<span class="dz-pal-sw" aria-hidden="true">' +
          '<i style="background:' + p.bg + '"></i>' +
          '<i style="background:' + p.surface + '"></i>' +
          '<i style="background:' + p.accent + '"></i>' +
        '</span>' +
        '<span class="dz-pal-n">' + esc(p.t) + '</span>' +
      '</button>';
    }).join("");
  }

  function hexOf(v) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(v || "").trim());
    return m ? "#" + m[1].toLowerCase() : "#000000";
  }

  function paintColors() {
    var cur = T().current();
    var t = cur.tokens;
    var a = document.getElementById("dzCAccent");
    var s = document.getElementById("dzCSurface");
    var b = document.getElementById("dzCBg");
    if (a && document.activeElement !== a) a.value = hexOf(t.accent);
    if (s && document.activeElement !== s) s.value = hexOf(t.surface);
    if (b && document.activeElement !== b) b.value = hexOf(t.bg);
    var ha = document.getElementById("dzHexAccent");
    var hs = document.getElementById("dzHexSurface");
    var hb = document.getElementById("dzHexBg");
    if (ha) ha.textContent = hexOf(t.accent);
    if (hs) hs.textContent = hexOf(t.surface);
    if (hb) hb.textContent = hexOf(t.bg);
  }

  /* ---------------- fonts ---------------- */
  function fontOptions(kind, query) {
    var map = kind === "ar" ? T().AR_FONTS : T().EN_FONTS;
    var q = (query || "").trim().toLowerCase();
    var keys = Object.keys(map).filter(function (k) {
      if (!q) return true;
      return (map[k].t + " " + map[k].f).toLowerCase().indexOf(q) >= 0;
    });
    var groups = {};
    var order = [];
    keys.forEach(function (k) {
      var g = map[k].g || "";
      if (!groups[g]) { groups[g] = []; order.push(g); }
      groups[g].push(k);
    });
    var cur = T().current();
    var active = kind === "ar" ? cur.tokens.fontAr : cur.tokens.fontEn;
    var attr = kind === "ar" ? "data-far" : "data-fen";
    return order.map(function (g) {
      var head = g ? '<p class="dz-fgroup">' + esc(g) + '</p>' : "";
      var items = groups[g].map(function (k) {
        var on = k === active;
        return '<button type="button" class="dz-fopt' + (on ? " is-on" : "") + '" ' + attr + '="' + k + '"' +
          ' aria-pressed="' + (on ? "true" : "false") + '" style="font-family:\'' + map[k].f + '\',sans-serif">' +
          '<span class="dz-fopt-n">' + esc(map[k].t) + '</span>' +
          '<span class="dz-fopt-s" dir="' + (kind === "ar" ? "rtl" : "ltr") + '">' +
            (kind === "ar" ? "أبجد هوز حطي" : "Aa Bb 123") + '</span>' +
        '</button>';
      }).join("");
      return head + '<div class="dz-frow">' + items + '</div>';
    }).join("") || '<p class="dz-fempty">لا يوجد خط بهذا الاسم.</p>';
  }

  function paintFonts() {
    var cur = T().current();
    var ar = T().AR_FONTS[cur.tokens.fontAr] || T().AR_FONTS.cairo;
    var en = T().EN_FONTS[cur.tokens.fontEn] || T().EN_FONTS.cairo;
    var arName = document.getElementById("dzPickArName");
    var arSample = document.getElementById("dzPickArSample");
    var enName = document.getElementById("dzPickEnName");
    var enSample = document.getElementById("dzPickEnSample");
    if (arName) arName.textContent = ar.t;
    if (enName) enName.textContent = en.t;
    if (arSample) arSample.style.fontFamily = "'" + ar.f + "',sans-serif";
    if (enSample) enSample.style.fontFamily = "'" + en.f + "',sans-serif";
    T().ensureFonts([ar.f, en.f]);

    var qa = (document.getElementById("dzSearchAr") || {}).value || "";
    var qe = (document.getElementById("dzSearchEn") || {}).value || "";
    var optsAr = document.getElementById("dzOptsAr");
    var optsEn = document.getElementById("dzOptsEn");
    if (optsAr) optsAr.innerHTML = fontOptions("ar", qa);
    if (optsEn) optsEn.innerHTML = fontOptions("en", qe);
  }

  function openList(kind, open) {
    var list = document.getElementById(kind === "ar" ? "dzListAr" : "dzListEn");
    var btn = document.getElementById(kind === "ar" ? "dzPickAr" : "dzPickEn");
    if (!list || !btn) return;
    list.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      /* the list shows every family in its own face, so pull them in now */
      var map = kind === "ar" ? T().AR_FONTS : T().EN_FONTS;
      T().ensureFonts(Object.keys(map).map(function (k) { return map[k].f; }));
      var search = document.getElementById(kind === "ar" ? "dzSearchAr" : "dzSearchEn");
      if (search) { search.value = ""; search.focus(); }
      paintFonts();
    }
  }

  function paintControls() {
    var st = T().get();
    var cur = T().current();
    paintPalettes();
    paintColors();
    paintFonts();
    var range = document.getElementById("dzRadius");
    var rv = document.getElementById("dzRadiusV");
    var r = parseInt(cur.tokens.radius, 10) || 14;
    if (range) range.value = String(r);
    if (rv) rv.textContent = r + "px";
    document.querySelectorAll("#dzBgs [data-dzb]").forEach(function (b) {
      b.classList.toggle("is-on", b.getAttribute("data-dzb") === st.bg);
      b.setAttribute("aria-pressed", b.getAttribute("data-dzb") === st.bg ? "true" : "false");
    });
    var any = !!(st.accent || st.surface || st.bgColor || st.radius || st.fontAr || st.fontEn || st.bg !== "auto");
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

  /* the «الخطوط» tab */
  function renderFonts() {
    paintFonts();
    paintBrand();
  }
  window.renderFonts = renderFonts;

  function buzz() { if (navigator.vibrate) { try { navigator.vibrate(10); } catch (e) {} } }

  function pick(id) {
    var out = T().set({ design: id });
    renderDesign();
    if (typeof toast === "function") toast("طُبِّق الديزاين: " + out.name);
    buzz();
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

      var pal = e.target.closest("[data-pal]");
      if (pal) {
        var p = T().PALETTES.filter(function (x) { return x.id === pal.getAttribute("data-pal"); })[0];
        if (p) {
          T().set({ accent: p.accent, surface: p.surface, bgColor: p.bg, bg: "auto" });
          renderDesign();
          if (typeof toast === "function") toast("طُبِّقت الألوان: " + p.t);
          buzz();
        }
        return;
      }

      var far = e.target.closest("[data-far]");
      if (far) { T().set({ fontAr: far.getAttribute("data-far") }); openList("ar", false); renderDesign(); buzz(); return; }

      var fen = e.target.closest("[data-fen]");
      if (fen) { T().set({ fontEn: fen.getAttribute("data-fen") }); openList("en", false); renderDesign(); buzz(); return; }

      if (e.target.closest("#dzPickAr")) { openList("ar", document.getElementById("dzListAr").hidden); return; }
      if (e.target.closest("#dzPickEn")) { openList("en", document.getElementById("dzListEn").hidden); return; }

      var bb = e.target.closest("[data-dzb]");
      if (bb) { T().set({ bg: bb.getAttribute("data-dzb"), bgColor: "" }); renderDesign(); return; }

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

    /* colour pickers: live while dragging, saved on change */
    [["dzCAccent", "accent"], ["dzCSurface", "surface"], ["dzCBg", "bgColor"]].forEach(function (pair) {
      var el = document.getElementById(pair[0]);
      if (!el) return;
      var apply = function (live) {
        var patch = {};
        patch[pair[1]] = el.value;
        if (pair[1] === "bgColor") patch.bg = "auto";
        T().set(patch);
        if (live) { paintNow(); } else { renderDesign(); }
      };
      el.addEventListener("input", function () { apply(true); });
      el.addEventListener("change", function () { apply(false); });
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

    ["ar", "en"].forEach(function (kind) {
      var search = document.getElementById(kind === "ar" ? "dzSearchAr" : "dzSearchEn");
      if (search) search.addEventListener("input", function () { paintFonts(); });
    });

    /* the fonts live in their own tab now; same actions, same storage */
    var fontsView = document.getElementById("viewFonts");
    if (fontsView) fontsView.addEventListener("click", function (e) {
      var far = e.target.closest("[data-far]");
      if (far) {
        T().set({ fontAr: far.getAttribute("data-far") });
        openList("ar", false);
        paintFonts();
        buzz();
        if (typeof toast === "function") toast("طُبِّق الخط العربي على المتجر.");
        return;
      }
      var fen = e.target.closest("[data-fen]");
      if (fen) {
        T().set({ fontEn: fen.getAttribute("data-fen") });
        openList("en", false);
        paintFonts();
        buzz();
        if (typeof toast === "function") toast("طُبِّق الخط الإنجليزي على المتجر.");
        return;
      }
      if (e.target.closest("#dzPickAr")) { openList("ar", document.getElementById("dzListAr").hidden); return; }
      if (e.target.closest("#dzPickEn")) { openList("en", document.getElementById("dzListEn").hidden); return; }
    });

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

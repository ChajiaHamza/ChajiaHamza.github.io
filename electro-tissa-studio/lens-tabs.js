/* ELECTRO TISSA — lens category tabs.
   The active category is drawn by a glass pill that springs from the old
   chip to the new one, swells under the press and magnifies the labels it
   passes over. Plain DOM + CSS, no libraries. Without JS the chips keep
   their normal pressed style, so nothing depends on this file. */
(function () {
  "use strict";

  var host = document.getElementById("catsLens");
  var row  = document.getElementById("cats");
  var lens = document.getElementById("lens");
  var mag  = document.getElementById("lensMag");
  if (!host || !row || !lens || !mag) return;

  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var reduce = !!(mq && mq.matches);

  var MAG   = 1.14;   /* how much the glass magnifies */
  var K_X   = 380;    /* travel spring: stiffness */
  var C_X   = 26;     /* travel spring: damping */
  var K_W   = 520;    /* width spring */
  var C_W   = 34;

  var S = {
    x: 0, vx: 0,      /* lens left edge (host coords) + velocity */
    w: 0, vw: 0,      /* lens width + velocity */
    y: 0, h: 34,      /* lens top, row height */
    tx: 0, tw: 0,     /* targets */
    k: 0,             /* copy-to-row alignment offset */
    chip: null,       /* the chip the lens is parked on */
    sw: 0, tsw: 0,    /* press swell, 0..1 */
    ready: false, raf: 0, last: 0
  };

  function activeChip() {
    var list = row.querySelectorAll('.cat[aria-pressed="true"]');
    return list.length ? list[0] : null;
  }

  /* the copy is a byte-for-byte clone of the row, so widths match exactly */
  function cloneRow() {
    var html = row.innerHTML;
    if (mag.getAttribute("data-src") === html) return;
    mag.setAttribute("data-src", html);
    mag.innerHTML = html;
    var btns = mag.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      btns[i].removeAttribute("data-cat");
      btns[i].setAttribute("tabindex", "-1");
    }
  }

  /* on a phone the row scrolls: when a chip is picked from the menu sheet
     its chip can sit outside the row, so bring it back into view once.
     offsetLeft is layout, so the chip's visible left edge is offsetLeft
     minus the row's scrollLeft, in either direction. */
  function ensureVisible(chip) {
    var pad = 12, vis = row.scrollLeft;
    var cx = chip.offsetLeft, cw = chip.offsetWidth, want;
    if (cx < vis + pad) want = cx - pad;
    else if (cx + cw > vis + row.clientWidth - pad) want = cx + cw - row.clientWidth + pad;
    else return false;
    row.scrollLeft = want;                 /* the browser clamps to the real range */
    return true;
  }

  function measure(animate) {
    var chip = activeChip();
    if (!chip || !row.children.length) return;
    if (S.chip && S.chip !== chip) ensureVisible(chip);
    S.chip = chip;
    cloneRow();
    var first = mag.children[0];
    if (!first) return;

    var hr = host.getBoundingClientRect();
    var ar = chip.getBoundingClientRect();
    if (!ar.width) return;                       /* row hidden: keep last state */

    S.tx = ar.left - hr.left;
    S.tw = ar.width;
    S.y  = ar.top - hr.top;
    S.h  = ar.height;
    /* where the copy's first chip must sit, in lens-local coordinates */
    S.k  = (row.children[0].getBoundingClientRect().left - hr.left) - first.offsetLeft;

    if (!S.ready || !animate || reduce) {
      S.x = S.tx; S.vx = 0;
      S.w = S.tw; S.vw = 0;
      S.sw = 0;  S.tsw = 0;
      S.ready = true;
      host.classList.add("is-live");
      apply();
      return;
    }
    host.classList.add("is-live");
    start();
  }

  function apply() {
    var w = Math.max(10, S.w + S.sw * 6);
    var h = S.h + S.sw * 3;
    var x = S.x - (w - S.w) / 2;
    var y = S.y - (h - S.h) / 2;

    lens.style.width  = w.toFixed(2) + "px";
    lens.style.height = h.toFixed(2) + "px";
    lens.style.transform = "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0)";

    var s = reduce ? 1 : MAG + S.sw * 0.02;
    var c = w / 2;
    var tx = s * (S.k - x - c) + c;
    var ty = (h / 2) * (1 - s);
    mag.style.transform = "translate3d(" + tx.toFixed(2) + "px," + ty.toFixed(2) + "px,0) scale(" + s.toFixed(4) + ")";
  }

  function settled() {
    return Math.abs(S.tx - S.x) < 0.12 && Math.abs(S.vx) < 0.6 &&
           Math.abs(S.tw - S.w) < 0.12 && Math.abs(S.vw) < 0.6 &&
           Math.abs(S.tsw - S.sw) < 0.002;
  }

  function step(dt) {
    var n = Math.max(1, Math.ceil(dt / 0.008));
    var d = dt / n;
    for (var i = 0; i < n; i++) {
      S.vx += (K_X * (S.tx - S.x) - C_X * S.vx) * d;
      S.x  += S.vx * d;
      S.vw += (K_W * (S.tw - S.w) - C_W * S.vw) * d;
      S.w  += S.vw * d;
      S.sw += (S.tsw - S.sw) * Math.min(1, d * 16);
    }
  }

  function frame(t) {
    S.raf = 0;
    var dt = Math.min(0.05, (t - S.last) / 1000 || 0.016);
    S.last = t;
    step(dt);
    if (settled()) {
      S.x = S.tx; S.vx = 0; S.w = S.tw; S.vw = 0; S.sw = S.tsw;
    }
    apply();
    if (!settled() || S.sw !== S.tsw) start();
  }

  function start() {
    if (S.raf || !S.ready) return;
    S.last = performance.now();
    S.raf = requestAnimationFrame(frame);
  }

  /* press: the glass swells a little under the finger */
  row.addEventListener("pointerdown", function (e) {
    var t = e.target;
    if (!t || !t.closest || !t.closest(".cat")) return;
    if (reduce) return;
    S.tsw = 1;
    start();
  }, { passive: true });
  function release() {
    if (!S.tsw) return;
    S.tsw = 0;
    start();
  }
  window.addEventListener("pointerup", release, { passive: true });
  window.addEventListener("pointercancel", release, { passive: true });

  /* keep the lens glued to the active chip through every change */
  if (window.MutationObserver) {
    new MutationObserver(function () { measure(true); }).observe(row, {
      childList: true, subtree: true, attributes: true, attributeFilter: ["aria-pressed", "hidden"]
    });
  }
  row.addEventListener("scroll", function () { measure(false); }, { passive: true });
  window.addEventListener("resize", function () { measure(false); });
  window.addEventListener("hashchange", function () {
    requestAnimationFrame(function () { measure(false); });
  });
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () { measure(false); });
    ro.observe(row);
  }
  if (mq && mq.addEventListener) {
    mq.addEventListener("change", function (e) { reduce = e.matches; measure(false); });
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { measure(false); });
  }
  window.addEventListener("load", function () { measure(false); });

  measure(false);
  requestAnimationFrame(function () { measure(false); });
})();

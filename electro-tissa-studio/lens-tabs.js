/* ELECTRO TISSA — the travelling lens.
   One glass pill marks the chosen item wherever a list chooses one: the
   category row, the side menu, the sort sheet and the admin tab bar. It
   springs from the old item to the new one, swells under the press and
   magnifies the labels it passes over. Plain DOM + CSS, no libraries.

   Markup contract — a positioned wrapper around the row:

     <div data-lens=".the-row"                  selector of the row
          data-lens-active='[aria-pressed="true"]'  selector of the chosen item
          data-lens-inset="0,0"                 px pulled in from the item box (x,y)
          data-lens-mag="1.14"                  magnification inside the glass
          data-lens-radius="999px">             corner radius of the glass
       <div class="the-row">…items…</div>
     </div>

   data-lens-active defaults to the usual chosen markers. The script adds
   .lens-host and .is-live to the host and builds .lens > .lens-mag >
   .lens-mag-in, a copy of the row's items, so the glass magnifies the real
   labels with their real type. Call LensTabs.scan(root) after injecting a
   new row (the sheets do); LensTabs.refresh() after a layout change.
   Without this file the items keep their own selected style, so nothing
   depends on it. */
(function () {
  "use strict";

  var DEFAULT_ACTIVE = '[aria-pressed="true"], [aria-selected="true"], [aria-current="true"], .is-on';

  /* a surface that is re-rendered whole (the price bands redraw with every
     step of the quantity) hands its glass over to the next copy through
     data-lens-key, so the pill still travels instead of appearing */
  var CACHE = {};

  var K_X = 380, C_X = 26;   /* travel spring (stiffness, damping) */
  var K_W = 520, C_W = 34;   /* size spring */

  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

  function num(v, fb) { var n = parseFloat(v); return isFinite(n) ? n : fb; }

  function attach(host) {
    if (host.__lens) return host.__lens;

    var sel = host.getAttribute("data-lens");
    var row = (sel && host.querySelector(sel)) || host.querySelector(".lens-row") || host;

    var activeSel = host.getAttribute("data-lens-active") || DEFAULT_ACTIVE;
    var inset = String(host.getAttribute("data-lens-inset") || "0,0").split(",");
    var ix = num(inset[0], 0), iy = num(inset[1], 0);
    var MAG = num(host.getAttribute("data-lens-mag"), 1.14);
    var RAD = host.getAttribute("data-lens-radius");
    var KEY = host.getAttribute("data-lens-key");

    host.classList.add("lens-host");
    row.classList.add("lens-row");

    /* the glass, its magnified copy and the sheen */
    var lens = host.querySelector(".lens");
    if (!lens) {
      lens = document.createElement("div");
      lens.className = "lens";
      host.appendChild(lens);
    }
    lens.setAttribute("aria-hidden", "true");
    if (RAD) lens.style.borderRadius = RAD;
    var mag = lens.querySelector(".lens-mag");
    if (!mag) {
      mag = document.createElement("div");
      mag.className = "lens-mag";
      mag.setAttribute("aria-hidden", "true");
      lens.appendChild(mag);
    }
    if (!lens.querySelector(".lens-sheen")) {
      var sheen = document.createElement("span");
      sheen.className = "lens-sheen";
      sheen.setAttribute("aria-hidden", "true");
      lens.appendChild(sheen);
    }

    var lastScrollX = row.scrollLeft, lastScrollY = row.scrollTop;
    var S = {
      x: 0, vx: 0, y: 0, vy: 0,     /* lens box + velocity, host coords */
      w: 0, vw: 0, h: 0, vh: 0,
      tx: 0, ty: 0, tw: 0, th: 0,   /* targets */
      sw: 0, tsw: 0,                /* press swell, 0..1 */
      ready: false, raf: 0, last: 0
    };

    function items() {
      var out = [], i, el;
      for (i = 0; i < row.children.length; i++) {
        el = row.children[i];
        if (el === lens || (el.classList && el.classList.contains("lens"))) continue;
        out.push(el);
      }
      return out;
    }

    function activeItem() {
      var list = items(), i;
      for (i = 0; i < list.length; i++) {
        if (list[i].matches && list[i].matches(activeSel)) return list[i];
      }
      return null;
    }

    /* the row scrolls on a phone: bring the chosen item back into view once
       when it changes, so the lens never travels to something off-screen */
    function ensureVisible(chip) {
      if (row.scrollWidth <= row.clientWidth + 1) return;
      var pad = 12;
      var rr = row.getBoundingClientRect(), cr = chip.getBoundingClientRect();
      /* rect maths: offsetLeft is measured from the right in RTL, rects are not */
      var past = 0;
      if (cr.left < rr.left + pad) past = cr.left - rr.left - pad;            /* off the start edge */
      else if (cr.right > rr.right - pad) past = cr.right - rr.right + pad;   /* off the end edge */
      if (!past) return;
      /* rects and scrollLeft deltas are both physical, so one rule serves
         left-to-right and right-to-left rows alike */
      row.scrollLeft += past;
    }

    function strip(g) {
      var ids = g.querySelectorAll("[id]"), i;
      for (i = 0; i < ids.length; i++) ids[i].removeAttribute("id");
      g.removeAttribute("id");
      g.setAttribute("aria-hidden", "true");
      g.setAttribute("tabindex", "-1");
      var acts = g.querySelectorAll("button, a, input, select, textarea");
      for (i = 0; i < acts.length; i++) acts[i].setAttribute("tabindex", "-1");
    }

    /* a copy of every item, laid out at the exact box it has in the row */
    function buildCopy(ox, oy, sx, sy) {
      var inner = mag.firstElementChild;
      if (!inner || !inner.classList || !inner.classList.contains("lens-mag-in")) {
        inner = document.createElement("div");
        mag.innerHTML = "";
        mag.appendChild(inner);
      }
      /* the copy carries the row's classes so every label keeps the exact
         type, gaps and padding it has in the real row */
      var cls = "lens-mag-in" + (row.className ? " " + row.className : "");
      if (inner.className !== cls) inner.className = cls;

      while (inner.firstChild) inner.removeChild(inner.firstChild);

      var list = items(), i, it, r, g;
      for (i = 0; i < list.length; i++) {
        it = list[i];
        r = it.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        g = it.cloneNode(true);
        strip(g);
        g.classList.add("lens-ghost");
        g.style.left = (r.left - ox + sx).toFixed(2) + "px";
        g.style.top = (r.top - oy + sy).toFixed(2) + "px";
        g.style.width = r.width.toFixed(2) + "px";
        g.style.height = r.height.toFixed(2) + "px";
        inner.appendChild(g);
      }
    }

    function apply() {
      var w = Math.max(8, S.w + S.sw * 6);
      var h = Math.max(8, S.h + S.sw * 3);
      var x = S.x - (w - S.w) / 2;
      var y = S.y - (h - S.h) / 2;

      if (KEY) CACHE[KEY] = { x: x, y: y, w: w, h: h };

      lens.style.width = w.toFixed(2) + "px";
      lens.style.height = h.toFixed(2) + "px";
      lens.style.transform = "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0)";

      /* the copy is drawn as if the glass magnified the page under it:
         scaled about the lens centre, then shifted into lens-local space */
      var s = reduce ? 1 : MAG + S.sw * 0.02;
      var cx = x + w / 2, cy = y + h / 2;
      mag.style.transform = "translate3d(" + (cx * (1 - s) - x).toFixed(2) + "px," +
        (cy * (1 - s) - y).toFixed(2) + "px,0) scale(" + s.toFixed(4) + ")";
    }

    var reduce = !!(mq && mq.matches);

    function live(on) {
      host.classList.toggle("is-live", on);
      if (row !== host) row.classList.toggle("is-live", on);
    }

    function measure(animate, follow) {
      if (!host.contains(lens)) host.appendChild(lens);   /* row re-rendered */
      var chip = activeItem();
      if (!chip) {                        /* nothing chosen: no lens at all */
        live(false);
        lens.style.opacity = "0";
        S.chip = null;
        return;
      }
      var hr = host.getBoundingClientRect();
      var cr = chip.getBoundingClientRect();
      if (!cr.width || !cr.height) return;     /* row hidden: keep last state */
      lens.style.opacity = "";

      /* host-local content coordinates: rects minus the host box, plus the
         host's own scroll when the host is the scrolling element */
      var ox = hr.left + (host.clientLeft || 0);
      var oy = hr.top + (host.clientTop || 0);
      var sx = host.scrollLeft || 0, sy = host.scrollTop || 0;

      /* The row may have scrolled since the last measure — switchTab() calls
         scrollIntoView() before this runs — so the content has moved under
         the glass. Move the pill with it first, or the travel starts from a
         stale place and the spring is thrown away. */
      var dsx = row.scrollLeft - lastScrollX;
      var dsy = row.scrollTop - lastScrollY;
      if (dsx) { S.x -= dsx; lastScrollX = row.scrollLeft; }
      if (dsy) { S.y -= dsy; lastScrollY = row.scrollTop; }

      if (S.chip && S.chip !== chip && row.scrollWidth > row.clientWidth + 1) {
        var before = row.scrollLeft;
        ensureVisible(chip);
        if (row.scrollLeft !== before) { measure(animate, follow); return; }
      }
      S.chip = chip;

      S.tx = cr.left - ox + sx + ix;
      S.ty = cr.top - oy + sy + iy;
      S.tw = Math.max(8, cr.width - ix * 2);
      S.th = Math.max(8, cr.height - iy * 2);

      buildCopy(ox, oy, sx, sy);

      if (!S.ready || (!animate && !follow) || reduce) {
        S.x = S.tx; S.vx = 0;
        S.y = S.ty; S.vy = 0;
        S.w = S.tw; S.vw = 0;
        S.h = S.th; S.vh = 0;
        S.sw = 0; S.tsw = 0;
        S.ready = true;
        live(true);
        apply();
        return;
      }
      live(true);
      if (follow) apply();
      start();
    }

    function settled() {
      return Math.abs(S.tx - S.x) < 0.12 && Math.abs(S.vx) < 0.6 &&
             Math.abs(S.ty - S.y) < 0.12 && Math.abs(S.vy) < 0.6 &&
             Math.abs(S.tw - S.w) < 0.12 && Math.abs(S.vw) < 0.6 &&
             Math.abs(S.th - S.h) < 0.12 && Math.abs(S.vh) < 0.6 &&
             Math.abs(S.tsw - S.sw) < 0.002;
    }

    function step(dt) {
      var n = Math.max(1, Math.ceil(dt / 0.008));
      var d = dt / n, i;
      for (i = 0; i < n; i++) {
        S.vx += (K_X * (S.tx - S.x) - C_X * S.vx) * d; S.x += S.vx * d;
        S.vy += (K_X * (S.ty - S.y) - C_X * S.vy) * d; S.y += S.vy * d;
        S.vw += (K_W * (S.tw - S.w) - C_W * S.vw) * d; S.w += S.vw * d;
        S.vh += (K_W * (S.th - S.h) - C_W * S.vh) * d; S.h += S.vh * d;
        S.sw += (S.tsw - S.sw) * Math.min(1, d * 16);
      }
    }

    function frame(t) {
      S.raf = 0;
      var dt = Math.min(0.05, (t - S.last) / 1000 || 0.016);
      S.last = t;
      step(dt);
      if (settled()) {
        S.x = S.tx; S.vx = 0; S.y = S.ty; S.vy = 0;
        S.w = S.tw; S.vw = 0; S.h = S.th; S.vh = 0; S.sw = S.tsw;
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
      if (reduce || !t || !t.closest) return;
      var it = t.closest("button, a, [role='tab']");
      if (!it || !row.contains(it)) return;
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

    /* the lens follows every change of the chosen item */
    if (window.MutationObserver) {
      new MutationObserver(function (muts) {
        var own = true, i;
        for (i = 0; i < muts.length; i++) {
          if (!lens.contains(muts[i].target)) { own = false; break; }
        }
        if (own) return;                       /* our own copy changed */
        measure(true);
      }).observe(row, {
        childList: true, subtree: true,
        attributes: true,
        attributeFilter: ["aria-pressed", "aria-selected", "aria-current", "class", "hidden"]
      });
    }
    row.addEventListener("scroll", function () { measure(false, true); }, { passive: true });
    if (host !== row) host.addEventListener("scroll", function () { measure(false, true); }, { passive: true });
    window.addEventListener("resize", function () { measure(false); });
    window.addEventListener("hashchange", function () {
      requestAnimationFrame(function () { measure(false); });
    });
    if (window.ResizeObserver) {
      /* the first observation of a fresh copy must not snap: it is the
         hand-over from the copy this one replaced */
      var ro = new ResizeObserver(function () { measure(true); });
      ro.observe(row);
      ro.observe(host);
    }
    if (mq && mq.addEventListener) {
      mq.addEventListener("change", function (e) { reduce = e.matches; measure(false); });
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { measure(false); });
    }
    window.addEventListener("load", function () { measure(false); });

    var carried = KEY && CACHE[KEY];
    if (carried) {
      S.x = carried.x; S.y = carried.y; S.w = carried.w; S.h = carried.h;
      S.ready = true;
    }

    var api = {
      host: host, row: row,
      measure: measure,
      refresh: function () { measure(false); }
    };
    host.__lens = api;

    measure(!!carried);
    requestAnimationFrame(function () { measure(!!carried); });
    return api;
  }

  function scan(root) {
    var nodes = (root || document).querySelectorAll("[data-lens]"), i, out = [];
    for (i = 0; i < nodes.length; i++) out.push(attach(nodes[i]));
    return out;
  }

  function refresh() {
    var hosts = document.querySelectorAll("[data-lens]"), i;
    for (i = 0; i < hosts.length; i++) {
      var api = hosts[i].__lens || attach(hosts[i]);
      if (api) api.measure(false);
    }
  }

  window.LensTabs = { scan: scan, refresh: refresh, attach: attach };

  /* rows that are rendered later (order cards, the product picker, a sheet)
     bring their own host: pick them up without every renderer remembering */
  var pending = 0;
  function scheduleScan() {
    if (pending) return;
    pending = requestAnimationFrame(function () { pending = 0; scan(document); });
  }
  if (window.MutationObserver) {
    new MutationObserver(function (muts) {
      var i, j, n;
      for (i = 0; i < muts.length; i++) {
        for (j = 0; j < muts[i].addedNodes.length; j++) {
          n = muts[i].addedNodes[j];
          if (n.nodeType !== 1) continue;
          if ((n.hasAttribute && n.hasAttribute("data-lens") && !n.__lens) ||
              (n.querySelector && n.querySelector("[data-lens]"))) { scheduleScan(); return; }
        }
      }
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { scan(document); });
  } else {
    scan(document);
  }
})();

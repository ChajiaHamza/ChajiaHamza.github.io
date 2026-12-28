/* ============================================================
   ELECTRO TISSA — store #2 · admin · استوديو صورة المنتج
   Takes a phone photo and turns it into a 1:1 product image in
   the store's own design: square crop with pan and zoom, white
   balance + levels, an optional plain-background cutout, a clean
   studio ground with a soft shadow, and the brand and model.
   Everything runs in this page: no server, no build step, no key.
   The result replaces the product's cover photo as a JPEG data URL,
   the same way «صورة من الهاتف» stores one.
   ============================================================ */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const PREVIEW = 640;        /* the square the stage draws */
  const OUT = 1000;           /* the square the saved image gets */
  const MAX_SRC = 1600;       /* the photo is shrunk to this before anything */
  const MAX_BYTES = 190 * 1024;
  const ZOOM_MAX = 4;

  const DEFAULTS = {
    wb: true, levels: true,
    bright: 0, contrast: 0, sat: 100,
    cut: true, tol: 50,
    bg: "light", shadow: true,
    scale: 0.78,
    brand: "", model: "", mark: true
  };

  const st = {
    img: null, W: 0, H: 0,
    cx: 0, cy: 0, s: 0, minS: 0,
    view: "after",
    opts: Object.assign({}, DEFAULTS),
    raf: 0, weak: false, bbox: null, autoOff: false,
    gen: 0,          /* bumps for every photo loaded into the studio */
    target: null     /* where a finished photo goes; empty means the cover */
  };

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ---------------- the dialog ---------------- */
  const HTML = `
  <div class="st-scrim" data-st-close></div>
  <div class="st-card" role="dialog" aria-modal="true" aria-labelledby="stTitle">
    <header class="st-head">
      <h2 id="stTitle">استوديو صورة المنتج</h2>
      <div class="st-head-act">
        <div class="st-seg" role="group" aria-label="عرض الصورة">
          <button type="button" data-view="after" aria-pressed="true">النتيجة</button>
          <button type="button" data-view="before" aria-pressed="false">الأصل</button>
        </div>
        <button type="button" class="icon-btn st-x" data-st-close aria-label="إغلاق">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>
        </button>
      </div>
    </header>

    <div class="st-body">
      <div class="st-stage" id="stStage">
        <canvas id="stCanvas" width="640" height="640" aria-label="معاينة صورة المنتج"></canvas>
        <span class="st-badge" id="stBadge">1:1 · 1000×1000</span>
        <div class="st-empty" id="stEmpty">
          <span class="st-empty-ico">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5"/></svg>
          </span>
          <b>اختر صورة المنتج</b>
          <span>صوّر السلعة على ورقة بيضاء، وسنعزلها عن الخلفية ونحسّن ضوءها.</span>
          <div class="st-pick">
            <button class="btn btn-primary btn-sm" type="button" id="stCam">
              <span data-icon="phone" aria-hidden="true"></span><span>الكاميرا</span>
            </button>
            <button class="btn btn-ghost btn-sm" type="button" id="stGal">
              <span data-icon="image" aria-hidden="true"></span><span>من المعرض</span>
            </button>
          </div>
        </div>
      </div>

      <div class="st-tools">
        <details class="st-sec">
          <summary><span>الصورة</span><span class="st-sec-ico" data-icon="image" aria-hidden="true"></span></summary>
          <div class="st-sec-body">
            <div class="st-pick">
              <button class="btn btn-ghost btn-sm" type="button" id="stCam2">
                <span data-icon="phone" aria-hidden="true"></span><span>الكاميرا</span>
              </button>
              <button class="btn btn-ghost btn-sm" type="button" id="stGal2">
                <span data-icon="image" aria-hidden="true"></span><span>من المعرض</span>
              </button>
            </div>
            <p class="hint">صوّر السلعة فوق ورقة أو قماش أبيض، والضوء من الجانب لا من فوقها مباشرة.</p>
          </div>
        </details>

        <details class="st-sec" open>
          <summary><span>القص والتكبير</span><span class="st-sec-ico" data-icon="sliders" aria-hidden="true"></span></summary>
          <div class="st-sec-body">
            <div class="st-row">
              <label for="stZoom">التكبير</label>
              <input id="stZoom" class="st-range" type="range" min="1" max="4" step="0.05" value="1">
            </div>
            <div class="st-row st-row-end">
              <button class="btn btn-ghost btn-sm" type="button" id="stCenter">توسيط السلعة</button>
            </div>
            <p class="hint">اسحب الصورة بإصبعك لتوسيط السلعة داخل المربع، وقرّب بإصبعين.</p>
          </div>
        </details>

        <details class="st-sec" open>
          <summary><span>الخلفية</span><span class="st-sec-ico" data-icon="box" aria-hidden="true"></span></summary>
          <div class="st-sec-body">
            <div class="st-row">
              <span class="st-lbl">عزل المنتج عن الخلفية</span>
              <button type="button" class="switch" data-sw="cut" role="switch" aria-checked="true" aria-label="عزل المنتج عن الخلفية"><span></span></button>
            </div>
            <div class="st-row" data-when="cut">
              <label for="stTol">قوة العزل</label>
              <input id="stTol" class="st-range" type="range" min="10" max="90" step="1" value="50">
            </div>
            <div class="st-row" data-when="cut">
              <span class="st-lbl">أرضية الصورة</span>
              <div class="st-swatch" role="group" aria-label="أرضية الصورة">
                <button type="button" data-bg="light" aria-pressed="true"><i></i>فاتحة</button>
                <button type="button" data-bg="dark" aria-pressed="false"><i></i>داكنة</button>
              </div>
            </div>
            <div class="st-row" data-when="cut">
              <span class="st-lbl">ظل ناعم تحت المنتج</span>
              <button type="button" class="switch" data-sw="shadow" role="switch" aria-checked="true" aria-label="ظل ناعم تحت المنتج"><span></span></button>
            </div>
            <div class="st-row" data-when="cut">
              <label for="stScale">حجم المنتج</label>
              <input id="stScale" class="st-range" type="range" min="55" max="100" step="1" value="78">
            </div>
            <p class="hint" id="stCutHint">العزل يشتغل تلقائيًا بلا إعدادات. صوّر السلعة على ورقة بيضاء لتكون أنظف.</p>
          </div>
        </details>

        <details class="st-sec">
          <summary><span>التحسين</span><span class="st-sec-ico" data-icon="bolt" aria-hidden="true"></span></summary>
          <div class="st-sec-body">
            <div class="st-row">
              <span class="st-lbl">توازن الأبيض تلقائيًا</span>
              <button type="button" class="switch is-on" data-sw="wb" role="switch" aria-checked="true" aria-label="توازن الأبيض تلقائيًا"><span></span></button>
            </div>
            <div class="st-row">
              <span class="st-lbl">المستويات تلقائيًا</span>
              <button type="button" class="switch is-on" data-sw="levels" role="switch" aria-checked="true" aria-label="المستويات تلقائيًا"><span></span></button>
            </div>
            <div class="st-row">
              <label for="stBright">السطوع</label>
              <input id="stBright" class="st-range" type="range" min="-40" max="40" step="1" value="0">
            </div>
            <div class="st-row">
              <label for="stContrast">التباين</label>
              <input id="stContrast" class="st-range" type="range" min="-40" max="40" step="1" value="0">
            </div>
            <div class="st-row">
              <label for="stSat">التشبع</label>
              <input id="stSat" class="st-range" type="range" min="0" max="160" step="1" value="100">
            </div>
          </div>
        </details>

        <details class="st-sec" open>
          <summary><span>الكتابة على الصورة</span><span class="st-sec-ico" data-icon="edit" aria-hidden="true"></span></summary>
          <div class="st-sec-body">
            <div class="st-fld">
              <label for="stBrand">الماركة</label>
              <input id="stBrand" placeholder="مثال: itel" autocomplete="off">
            </div>
            <div class="st-fld">
              <label for="stModel">الموديل</label>
              <input id="stModel" placeholder="مثال: it2163" autocomplete="off">
            </div>
            <div class="st-row">
              <span class="st-lbl">علامة المتجر أسفل الصورة</span>
              <button type="button" class="switch is-on" data-sw="mark" role="switch" aria-checked="true" aria-label="علامة المتجر أسفل الصورة"><span></span></button>
            </div>
            <p class="hint">اتركهما فارغين فلا تُكتب أي كتابة على الصورة.</p>
          </div>
        </details>
      </div>
    </div>

    <footer class="st-foot">
      <button class="btn btn-ghost" type="button" data-st-close>إلغاء</button>
      <button class="btn btn-card" type="button" id="stCard" disabled>كارطة المنتج</button>
      <button class="btn btn-primary" type="button" id="stSave" disabled>استعمال الصورة</button>
    </footer>

    <input type="file" id="stFile" accept="image/*" hidden>
    <input type="file" id="stCamFile" accept="image/*" capture="environment" hidden>
  </div>`;

  let root = null;

  function build() {
    root = document.createElement("div");
    root.className = "st";
    root.id = "studio";
    root.hidden = true;
    root.innerHTML = HTML;
    document.body.appendChild(root);
    if (typeof paintIcons === "function") paintIcons(root);
    bind();
    syncSwitches();
    return root;
  }

  /* ---------------- photo loading ---------------- */
  function imgFromFile(file) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onerror = () => reject(new Error("read"));
      fr.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("decode"));
        img.onload = () => resolve(img);
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  async function loadSource(file) {
    let src = null;
    if (window.createImageBitmap) {
      try { src = await createImageBitmap(file, { imageOrientation: "from-image" }); }
      catch (e) {
        try { src = await createImageBitmap(file); } catch (e2) { src = null; }
      }
    }
    if (!src) src = await imgFromFile(file);
    const w = src.width, h = src.height;
    const k = Math.min(1, MAX_SRC / Math.max(w, h));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * k));
    c.height = Math.max(1, Math.round(h * k));
    const ctx = c.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(src, 0, 0, c.width, c.height);
    if (src.close) src.close();
    return c;
  }

  /* put a photo on the stage: cover, an extra slot, or a fresh pick */
  function adopt(src) {
    const w = src.width || src.naturalWidth || 0;
    const h = src.height || src.naturalHeight || 0;
    if (!w || !h) throw new Error("empty");
    const k = Math.min(1, MAX_SRC / Math.max(w, h));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * k));
    c.height = Math.max(1, Math.round(h * k));
    const ctx = c.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(src, 0, 0, c.width, c.height);
    st.img = c;
    st.W = c.width;
    st.H = c.height;
    st.minS = Math.min(st.W, st.H);
    st.s = st.minS;
    st.cx = st.W / 2;
    st.cy = st.H / 2;
    st.autoOff = false;
    st.gen++;
    /* frame the shot on the product before anything is drawn */
    const bb = detectProduct();
    if (bb) frameTo(bb);
    $("#stEmpty").hidden = true;
    $("#stSave").disabled = false;
    const cardBtn = $("#stCard");
    if (cardBtn) cardBtn.disabled = false;
    $("#stZoom").value = String(clamp(st.minS / st.s, 1, ZOOM_MAX));
    paint();
    requestMatte(0);
  }

  async function useFile(file) {
    if (!file) return;
    if (file.type && !/^image\//.test(file.type)) { toast("اختر صورة من الهاتف."); return; }
    try {
      adopt(await loadSource(file));
    } catch (err) {
      toast("تعذّرت قراءة هذه الصورة. جرّب صورة JPG أو PNG.");
    }
  }

  /* ---------------- crop ---------------- */
  function cropRect() {
    const s = st.s;
    return {
      x: clamp(st.cx - s / 2, 0, Math.max(0, st.W - s)),
      y: clamp(st.cy - s / 2, 0, Math.max(0, st.H - s)),
      s
    };
  }

  function setZoom(z) {    const keep = cropRect();
    const cx = keep.x + keep.s / 2, cy = keep.y + keep.s / 2;
    const s = clamp(st.minS / z, st.minS / ZOOM_MAX, st.minS);
    st.s = s;
    st.cx = clamp(cx, s / 2, st.W - s / 2);
    st.cy = clamp(cy, s / 2, st.H - s / 2);
  }

  function panBy(dxCss, dyCss) {
    const stage = $("#stStage");
    const w = stage ? stage.clientWidth || 1 : 1;
    const k = st.s / w;
    st.cx = clamp(st.cx - dxCss * k, st.s / 2, Math.max(st.s / 2, st.W - st.s / 2));
    st.cy = clamp(st.cy - dyCss * k, st.s / 2, Math.max(st.s / 2, st.H - st.s / 2));
  }

  /* One quick pass over the whole photo finds where the product is, so the
     first look is already framed on it instead of on the whole table. */
  function detectProduct() {
    const S = 440;
    const k = S / Math.max(st.W, st.H);
    const w = Math.max(1, Math.round(st.W * k)), h = Math.max(1, Math.round(st.H * k));
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(st.img, 0, 0, w, h);
    let info;
    try { info = cutBackground(ctx.getImageData(0, 0, w, h), st.opts.tol); }
    catch (e) { return null; }
    if (!info.bbox || info.weak) return null;
    return { x: info.bbox.x / k, y: info.bbox.y / k, w: info.bbox.w / k, h: info.bbox.h / k };
  }

  function frameTo(bb) {
    const pad = 1.14;
    let side = Math.max(bb.w, bb.h) * pad;
    side = clamp(side, st.minS * 0.28, st.minS);
    const cx = bb.x + bb.w / 2, cy = bb.y + bb.h / 2;
    st.s = side;
    st.cx = clamp(cx, side / 2, Math.max(side / 2, st.W - side / 2));
    st.cy = clamp(cy, side / 2, Math.max(side / 2, st.H - side / 2));
  }

  /* ---------------- pixels: white balance, levels, tone ---------------- */
  function adjust(id, o) {
    const n = id.width * id.height, d = id.data;
    let kR = 1, kG = 1, kB = 1;

    if (o.wb) {
      const h = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
      for (let i = 0; i < n; i++) {
        const j = i << 2;
        h[0][d[j]]++; h[1][d[j + 1]]++; h[2][d[j + 2]]++;
      }
      const pct = (hst, p) => {
        let acc = 0; const t = n * p;
        for (let v = 0; v < 256; v++) { acc += hst[v]; if (acc >= t) return v; }
        return 255;
      };
      const hi = [pct(h[0], 0.985), pct(h[1], 0.985), pct(h[2], 0.985)];
      const tgt = Math.max(hi[0], hi[1], hi[2]);
      if (tgt > 40) {
        kR = clamp(tgt / Math.max(1, hi[0]), 0.82, 1.22);
        kG = clamp(tgt / Math.max(1, hi[1]), 0.82, 1.22);
        kB = clamp(tgt / Math.max(1, hi[2]), 0.82, 1.22);
      }
    }

    let lo = 0, hiV = 255;
    if (o.levels) {
      const lum = new Uint32Array(256);
      for (let i = 0; i < n; i++) {
        const j = i << 2;
        lum[(d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8]++;
      }
      const pct = p => {
        let acc = 0; const t = n * p;
        for (let v = 0; v < 256; v++) { acc += lum[v]; if (acc >= t) return v; }
        return 255;
      };
      lo = pct(0.004); hiV = pct(0.996);
      if (hiV - lo < 24) { lo = 0; hiV = 255; }
    }

    const span = Math.max(8, hiV - lo);
    const bright = o.bright * 2.55;
    const ct = (o.contrast + 100) / 100;
    const ctOff = 128 * (1 - ct);
    const sat = o.sat / 100;
    const ks = [kR, kG, kB];
    const lut = [new Uint8ClampedArray(256), new Uint8ClampedArray(256), new Uint8ClampedArray(256)];
    for (let c = 0; c < 3; c++) {
      for (let v = 0; v < 256; v++) {
        let x = v * ks[c];
        x = (x - lo) * (255 / span);
        x = x * ct + ctOff + bright;
        lut[c][v] = x;
      }
    }
    for (let i = 0; i < n; i++) {
      const j = i << 2;
      let r = lut[0][d[j]], g = lut[1][d[j + 1]], b = lut[2][d[j + 2]];
      if (sat !== 1) {
        const l = 0.299 * r + 0.587 * g + 0.114 * b;
        r = l + (r - l) * sat;
        g = l + (g - l) * sat;
        b = l + (b - l) * sat;
      }
      d[j] = r; d[j + 1] = g; d[j + 2] = b;
    }
  }

  /* ---------------- pixels: plain-background cutout ---------------- */
  /* The background is whatever colour fills the border band. Pixels grow
     inwards from that border while they stay close to it, so a sheet, a
     wall or a table goes and the product stays. Edges are eroded a pixel,
     feathered, and pulled away from the background colour so no halo is
     left. No model download: it works best on a plain, light ground. */
  function cutBackground(id, tol) {
    const w = id.width, h = id.height, d = id.data, n = w * h;
    const band = Math.max(2, Math.round(Math.min(w, h) * 0.025));
    const hist = new Map();
    const add = (x, y) => {
      const i = ((y * w) + x) << 2;
      const k = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3);
      const b = hist.get(k);
      if (b) { b.n++; b.r += d[i]; b.g += d[i + 1]; b.b += d[i + 2]; }
      else hist.set(k, { n: 1, r: d[i], g: d[i + 1], b: d[i + 2] });
    };
    for (let y = 0; y < h; y++) for (let x = 0; x < band; x++) { add(x, y); add(w - 1 - x, y); }
    for (let x = 0; x < w; x++) for (let y = 0; y < band; y++) { add(x, y); add(x, h - 1 - y); }
    const models = [...hist.values()].sort((a, b) => b.n - a.n).slice(0, 3)
      .map(b => [b.r / b.n, b.g / b.n, b.b / b.n]);

    const dist = (i, m) => {
      const dr = d[i] - m[0], dg = d[i + 1] - m[1], db = d[i + 2] - m[2];
      return Math.sqrt(0.3 * dr * dr + 0.59 * dg * dg + 0.11 * db * db);
    };
    const nearModel = i => {
      let best = 1e9;
      for (let k = 0; k < models.length; k++) {
        const v = dist(i, models[k]);
        if (v < best) best = v;
      }
      return best;
    };

    const T = 6 + tol * 0.5;          /* 11 … 51 */
    const T2 = T * 1.35;
    const Tp = T * 0.22;
    const bg = new Uint8Array(n);
    const queue = new Int32Array(n);
    let qh = 0, qt = 0;

    const seed = p => {
      if (bg[p]) return;
      const i = p << 2;
      if (nearModel(i) < T * 0.9) { bg[p] = 1; queue[qt++] = p; }
    };
    for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }

    while (qh < qt) {
      const p = queue[qh++];
      const pi = p << 2;
      const px = p % w, py = (p - px) / w;
      for (let k = 0; k < 4; k++) {
        const nx = px + (k === 0 ? 1 : k === 1 ? -1 : 0);
        const ny = py + (k === 2 ? 1 : k === 3 ? -1 : 0);
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const q = ny * w + nx;
        if (bg[q]) continue;
        const qi = q << 2;
        const dm = nearModel(qi);
        let take = dm < T;
        if (!take && dm < T2) {
          const dr = d[qi] - d[pi], dg = d[qi + 1] - d[pi + 1], db = d[qi + 2] - d[pi + 2];
          take = Math.sqrt(0.3 * dr * dr + 0.59 * dg * dg + 0.11 * db * db) < Tp;
        }
        if (take) { bg[q] = 1; queue[qt++] = q; }
      }
    }

    let fg = 0, minX = w, maxX = -1, minY = h, maxY = -1;
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        if (bg[row + x]) continue;
        fg++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    const ratio = fg / n;
    const fills = minX <= 1 && minY <= 1 && maxX >= w - 2 && maxY >= h - 2 && ratio > 0.35;
    /* alpha: 255 product, 0 background */
    let a = new Float32Array(n);
    for (let p = 0; p < n; p++) a[p] = bg[p] ? 0 : 255;

    /* erode one pixel so the background's own edge colour goes */
    const er = new Float32Array(a);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (a[p] === 0) continue;
        if (a[p - 1] === 0 || a[p + 1] === 0 || a[p - w] === 0 || a[p + w] === 0) er[p] = 0;
      }
    }
    a = er;

    /* feather: two passes of 1-2-1 on the alpha only */
    for (let pass = 0; pass < 2; pass++) {
      const tmp = new Float32Array(n);
      for (let y = 0; y < h; y++) {
        const row = y * w;
        for (let x = 0; x < w; x++) {
          const l = a[row + (x > 0 ? x - 1 : 0)];
          const c = a[row + x];
          const r = a[row + (x < w - 1 ? x + 1 : w - 1)];
          tmp[row + x] = (l + 2 * c + r) / 4;
        }
      }
      const tmp2 = new Float32Array(n);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const u = tmp[(y > 0 ? y - 1 : 0) * w + x];
          const c = tmp[y * w + x];
          const dn = tmp[(y < h - 1 ? y + 1 : h - 1) * w + x];
          tmp2[y * w + x] = (u + 2 * c + dn) / 4;
        }
      }
      a = tmp2;
    }

    /* write alpha, and take the background colour out of soft edges */
    for (let p = 0; p < n; p++) {
      const i = p << 2;
      const av = a[p];
      if (av <= 0.5) { d[i + 3] = 0; continue; }
      if (av >= 254.5) { d[i + 3] = 255; continue; }
      const al = av / 255;
      const m = models[0];
      d[i] = clamp((d[i] - (1 - al) * m[0]) / al, 0, 255);
      d[i + 1] = clamp((d[i + 1] - (1 - al) * m[1]) / al, 0, 255);
      d[i + 2] = clamp((d[i + 2] - (1 - al) * m[2]) / al, 0, 255);
      d[i + 3] = av;
    }

    return {
      weak: ratio < 0.06 || ratio > 0.9 || fills,
      ratio, fills,
      bbox: maxX < 0 ? null : { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
    };
  }

  /* ---------------- the working square ---------------- */
  /* the 1:1 crop at `size`, colour-corrected, before anything is cut */
  function processedSquare(size) {
    const r = cropRect();
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(st.img, r.x, r.y, r.s, r.s, 0, 0, size, size);
    const id = ctx.getImageData(0, 0, size, size);
    adjust(id, st.opts);
    ctx.putImageData(id, 0, 0);
    return c;
  }

  /* ---------------- the AI matte ---------------- */
  /* The model runs on the whole square, so the matte belongs to the crop:
     the same crop always gets the same matte, whatever size is drawn. */
  function matteKey() {
    if (!st.img) return "";
    const r = cropRect();
    return st.gen + ":" + Math.round(r.x) + ":" + Math.round(r.y) + ":" + Math.round(r.s);
  }

  function matteAvailable() {
    return !!(window.ETMatte && st.img);
  }

  /* the 640² alpha, scaled to the square being drawn (cached per size) */
  const matteScale = document.createElement("canvas");
  function matteAlpha(m, size) {
    if (m.atSize === size && m.at) return m.at;
    if (!m.alphaCanvas) {
      const S = m.alpha.length === 640 * 640 ? 640 : Math.round(Math.sqrt(m.alpha.length));
      const c = document.createElement("canvas");
      c.width = c.height = S;
      const ctx = c.getContext("2d");
      const img = ctx.createImageData(S, S);
      const d = img.data;
      for (let i = 0, j = 0; i < m.alpha.length; i++, j += 4) {
        d[j] = 255; d[j + 1] = 255; d[j + 2] = 255; d[j + 3] = m.alpha[i];
      }
      ctx.putImageData(img, 0, 0);
      m.alphaCanvas = c;
    }
    matteScale.width = matteScale.height = size;
    const ctx = matteScale.getContext("2d", { willReadFrequently: true });
    ctx.clearRect(0, 0, size, size);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(m.alphaCanvas, 0, 0, size, size);
    m.at = ctx.getImageData(0, 0, size, size).data;
    m.atSize = size;
    return m.at;
  }

  function processSquare(size) {
    const o = st.opts;
    const c = processedSquare(size);
    const ctx = c.getContext("2d", { willReadFrequently: true });
    let weak = false, bbox = null;
    if (o.cut) {
      const m = matteAvailable() ? ETMatte.cached(matteKey()) : null;
      if (m) {
        const id = ctx.getImageData(0, 0, size, size);
        const d = id.data, a = matteAlpha(m, size), n = size * size;
        for (let p = 0, i = 3; p < n; p++, i += 4) d[i] = a[i];
        ctx.putImageData(id, 0, 0);
        bbox = m.bbox;
      } else {
        const id = ctx.getImageData(0, 0, size, size);
        const info = cutBackground(id, o.tol);
        weak = info.weak;
        if (info.bbox) {
          bbox = {
            x: info.bbox.x / size, y: info.bbox.y / size,
            w: info.bbox.w / size, h: info.bbox.h / size
          };
        }
        ctx.putImageData(id, 0, 0);
      }
    }
    st.weak = weak;
    st.bbox = bbox;
    return c;
  }

  /* ask the worker for the matte of the current crop, without blocking the page */
  let matteTimer = 0, matteBusy = false;
  function requestMatte(delay) {
    if (!matteAvailable() || !st.img || !st.opts.cut) return;
    clearTimeout(matteTimer);
    matteTimer = setTimeout(() => {
      if (!st.img || !st.opts.cut) return;
      const key = matteKey();
      if (ETMatte.cached(key)) return;
      if (matteBusy) { requestMatte(300); return; }
      matteBusy = true;
      ETMatte.ensure(key, processedSquare(ETMatte.S))
        .then(m => {
          matteBusy = false;
          if (!st.img) return;
          if (key === matteKey()) { if (m) schedule(); }
          else requestMatte(120);
        })
        .catch(() => { matteBusy = false; });
    }, delay == null ? 400 : delay);
  }

  /* the matte of this crop, waiting for it when the owner asked for a card */
  async function matteForCard() {
    if (!matteAvailable() || !st.opts.cut) return null;
    const key = matteKey();
    const hit = ETMatte.cached(key);
    if (hit) return hit;
    try { return await ETMatte.ensure(key, processedSquare(ETMatte.S)); }
    catch (e) { return null; }
  }

  function rawSquare(size) {
    const r = cropRect();
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(st.img, r.x, r.y, r.s, r.s, 0, 0, size, size);
    return c;
  }

  /* ---------------- composition ---------------- */
  const FONT = '"Alexandria", system-ui, sans-serif';

  function fitFont(ctx, text, weight, size, maxW, minSize) {
    let s = size;
    while (s > minSize) {
      ctx.font = `${weight} ${s}px ${FONT}`;
      if (ctx.measureText(text).width <= maxW) break;
      s *= 0.94;
    }
    ctx.font = `${weight} ${s}px ${FONT}`;
    return s;
  }

  function drawText(ctx, S, o, dark) {
    const brand = (o.brand || "").trim();
    const model = (o.model || "").trim();
    const cut = o.cut;
    const ink = dark ? "#F3F5F7" : (cut ? "#141310" : "#FFFFFF");
    const mute = dark ? "rgba(243,245,247,.60)" : (cut ? "rgba(20,19,16,.55)" : "rgba(255,255,255,.78)");
    const x = S * 0.92;
    let y = S * 0.905;

    ctx.direction = "rtl";
    ctx.textAlign = "right";
    ctx.textBaseline = "alphabetic";

    let modelSize = 0;
    if (model) {
      modelSize = fitFont(ctx, model, 500, S * 0.030, S * 0.64, S * 0.017);
      ctx.fillStyle = mute;
      ctx.fillText(model, x, y);
      y -= modelSize * 1.85;
    }

    let brandSize = 0;
    if (brand) {
      brandSize = fitFont(ctx, brand, 700, S * 0.058, S * 0.70, S * 0.028);
      ctx.fillStyle = ink;
      ctx.fillText(brand, x, y);
      y -= brandSize * 1.55;
    }

    if (brand || model) {
      const barW = S * 0.075;
      ctx.fillStyle = "#C9F34F";
      ctx.fillRect(x - barW, y, barW, Math.max(2, S * 0.0075));
    }

    if (o.mark) {
      ctx.direction = "ltr";
      ctx.textAlign = "left";
      const ms = S * 0.0175;
      ctx.font = `600 ${ms}px ${FONT}`;
      ctx.fillStyle = mute;
      try { ctx.letterSpacing = `${Math.round(S * 0.0032)}px`; } catch (e) {}
      ctx.fillText("ELECTRO TISSA", S * 0.08, S * 0.905);
      try { ctx.letterSpacing = "0px"; } catch (e) {}
    }
  }

  function compose(prod, S, o) {
    const c = document.createElement("canvas");
    c.width = c.height = S;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    const dark = o.bg === "dark";

    if (o.cut) {
      const g = ctx.createLinearGradient(0, 0, 0, S);
      if (dark) {
        g.addColorStop(0, "#262C33"); g.addColorStop(0.55, "#171B20"); g.addColorStop(1, "#0A0C0F");
      } else {
        g.addColorStop(0, "#FDFCF9"); g.addColorStop(0.55, "#F2F1EC"); g.addColorStop(1, "#E1E0D8");
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, S, S);

      const rg = ctx.createRadialGradient(S * 0.5, S * 0.40, S * 0.02, S * 0.5, S * 0.40, S * 0.58);
      rg.addColorStop(0, dark ? "rgba(255,255,255,.10)" : "rgba(255,255,255,.85)");
      rg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, S, S);

      const side = Math.round(S * o.scale);
      const px = Math.round((S - side) / 2);
      const py = Math.round(S * 0.44 - side / 2);

      if (o.shadow) {
        const bb = st.bbox;
        let cxs = S * 0.5, cys = py + side * 0.99, rx = side * 0.42;
        if (bb) {
          cxs = px + (bb.x + bb.w / 2) * side;
          cys = py + (bb.y + bb.h) * side - side * 0.006;
          rx = Math.max(8, bb.w * side * 0.58);
        }
        const ry = Math.max(3, rx * 0.16);
        ctx.save();
        ctx.translate(cxs, cys);
        ctx.scale(1, ry / rx);
        const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
        sg.addColorStop(0, dark ? "rgba(0,0,0,.58)" : "rgba(28,26,20,.30)");
        sg.addColorStop(0.5, dark ? "rgba(0,0,0,.26)" : "rgba(28,26,20,.12)");
        sg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.drawImage(prod, px, py, side, side);
    } else {
      ctx.drawImage(prod, 0, 0, S, S);
      const g = ctx.createLinearGradient(0, S * 0.58, 0, S);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(0,0,0,.64)");
      ctx.fillStyle = g;
      ctx.fillRect(0, S * 0.58, S, S * 0.42);
    }

    drawText(ctx, S, o, o.cut && dark);
    return c;
  }

  /* ---------------- painting the stage ---------------- */
  /* ---------------- cards this studio made ----------------
     Every card carries a tiny comment segment right after the JPEG header,
     so a card can be told apart from a photo even after a reload. The studio
     never starts from a card it made: the card would be cut as the product
     and a second mark drawn under the first. */
  const CARD_TAG = "ETCARD1";
  const CARD_SEG = [0xFF, 0xEF, 0x00, 0x09, 0x45, 0x54, 0x43, 0x41, 0x52, 0x44, 0x31];

  function stampCard(url) {
    try {
      if (!/^data:image\/jpeg;base64,/i.test(url)) return url;
      const cut = url.indexOf(",");
      const bin = atob(url.slice(cut + 1));
      if (bin.charCodeAt(0) !== 0xFF || bin.charCodeAt(1) !== 0xD8) return url;
      if (bin.charCodeAt(2) === 0xFF && bin.charCodeAt(3) === 0xEF) return url;
      const out = new Uint8Array(bin.length + CARD_SEG.length);
      out[0] = 0xFF; out[1] = 0xD8;
      out.set(CARD_SEG, 2);
      for (let i = 2; i < bin.length; i++) out[i + CARD_SEG.length] = bin.charCodeAt(i);
      let str = "";
      const CH = 0x8000;
      for (let i = 0; i < out.length; i += CH) str += String.fromCharCode.apply(null, out.subarray(i, i + CH));
      return url.slice(0, cut + 1) + btoa(str);
    } catch (e) { return url; }
  }

  function isCard(src) {
    if (!/^data:image\/jpeg;base64,/i.test(src || "")) return false;
    try {
      const at = src.indexOf(",") + 1;
      const bin = atob(src.slice(at, at + 40));
      if (bin.charCodeAt(0) !== 0xFF || bin.charCodeAt(1) !== 0xD8) return false;
      if (bin.charCodeAt(2) !== 0xFF || bin.charCodeAt(3) !== 0xEF) return false;
      return bin.slice(6, 6 + CARD_TAG.length) === CARD_TAG;
    } catch (e) { return false; }
  }

  /* ---------------- the product card ----------------
     One press, nothing to fill: a 1000×1000 card in the shop's own
     colours — near-black ground, a lime frame, the cut-out large in the
     middle, the product name bottom left and the model in a lime chip.
     The logo comes from the panel settings when one is stored; otherwise
     the shop name is drawn in lime. If the background cannot be isolated
     the whole photo is fitted inside the frame instead: the card is
     always produced, never an error. */
  const CARD = 1000;
  const LIME = "#C9F34F";
  const INK = "#07080A";

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    for (const w of words) {
      const next = line ? line + " " + w : w;
      if (ctx.measureText(next).width <= maxW || !line) line = next;
      else { lines.push(line); line = w; }
      if (lines.length === maxLines) break;
    }
    if (lines.length < maxLines && line) lines.push(line);
    if (lines.length === maxLines && line && lines[lines.length - 1] !== line) {
      /* the last line keeps its ellipsis instead of a third row */
      let last = lines[maxLines - 1];
      while (last.length > 1 && ctx.measureText(last + "…").width > maxW) last = last.slice(0, -1);
      lines[maxLines - 1] = last + "…";
    }
    return lines.slice(0, maxLines);
  }

  function shopLogo() {
    try {
      if (typeof readStoreSettings === "function") {
        const s = readStoreSettings();
        if (s && typeof s.logo === "string" && /^data:image\//.test(s.logo)) return s.logo;
      }
    } catch (e) {}
    return "";
  }

  /* the shop mark: the only thing on the card besides the product */
  const BADGE_W = 544, BADGE_H = 211;          /* 1.6 × the old 340×132 */
  function badgeBox() {
    return { x: (CARD - BADGE_W) / 2, y: CARD - 18 - 44 - BADGE_H, w: BADGE_W, h: BADGE_H };
  }

  function loadImg(src) {
    return new Promise(resolve => {
      if (!src) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function drawBadge(ctx, img) {
    const b = badgeBox();
    roundRect(ctx, b.x, b.y, b.w, b.h, 54);
    ctx.fillStyle = "#15181C";
    ctx.fill();
    ctx.strokeStyle = "rgba(201,243,79,.28)";
    ctx.lineWidth = 3;
    ctx.stroke();
    if (!img) {
      ctx.fillStyle = LIME;
      ctx.font = `700 54px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("ELECTRO TISSA", CARD / 2, b.y + b.h / 2 + 3);
      return;
    }
    const pad = 29;
    const k = Math.min((b.w - pad * 2) / img.width, (b.h - pad * 2) / img.height);
    const w = img.width * k, h = img.height * k;
    ctx.drawImage(img, CARD / 2 - w / 2, b.y + b.h / 2 - h / 2, w, h);
  }

  /* ---------------- the product card ----------------
     One press, nothing to fill: a 1000×1000 card in the shop's own
     colours — near-black ground, a lime frame inset from the edge, the
     cut-out large in the middle, and the shop's mark at the bottom.
     Nothing else: no name, no model, no wording. If the background
     cannot be isolated the whole photo is fitted inside the frame
     instead: the card is always produced, never an error. */
  function buildCard(logo) {
    const o = st.opts;
    const c = document.createElement("canvas");
    c.width = c.height = CARD;
    const ctx = c.getContext("2d");

    /* ground */
    ctx.fillStyle = "#0A0B0D";
    ctx.fillRect(0, 0, CARD, CARD);
    const glow = ctx.createRadialGradient(CARD / 2, CARD * 0.44, 40, CARD / 2, CARD * 0.44, CARD * 0.52);
    glow.addColorStop(0, "rgba(201,243,79,.16)");
    glow.addColorStop(0.55, "rgba(201,243,79,.05)");
    glow.addColorStop(1, "rgba(201,243,79,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, CARD, CARD);

    /* the product: cut out when the studio managed it, the whole photo when not */
    const badge = badgeBox();
    const prod = processSquare(CARD);
    const cutOk = o.cut && !st.weak && st.bbox && st.bbox.w > 0.06 && st.bbox.h > 0.06;
    const area = { x: 92, y: 92, w: CARD - 184, h: badge.y - 92 - 26 };
    if (cutOk) {
      const b = st.bbox;
      const sx = b.x * CARD, sy = b.y * CARD, sw = b.w * CARD, sh = b.h * CARD;
      const k = Math.min(area.w / sw, area.h / sh) * 0.94;
      const w = sw * k, h = sh * k;
      const dx = area.x + (area.w - w) / 2;
      const dy = area.y + (area.h - h) / 2;
      /* a soft shadow so the piece sits on the ground */
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,.55)";
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 14;
      ctx.drawImage(prod, sx, sy, sw, sh, dx, dy, w, h);
      ctx.restore();
    } else {
      /* no cut-out: the photo itself, fitted inside the frame */
      const k = Math.min(area.w / CARD, area.h / CARD);
      const w = CARD * k, h = CARD * k;
      const dx = area.x + (area.w - w) / 2;
      const dy = area.y + (area.h - h) / 2;
      ctx.save();
      roundRect(ctx, dx, dy, w, h, 26);
      ctx.clip();
      ctx.drawImage(rawSquare(CARD), dx, dy, w, h);
      ctx.restore();
      ctx.strokeStyle = "rgba(255,255,255,.10)";
      ctx.lineWidth = 2;
      roundRect(ctx, dx, dy, w, h, 26);
      ctx.stroke();
    }

    /* the lime frame, inset a few pixels from the edge */
    roundRect(ctx, 18, 18, CARD - 36, CARD - 36, 40);
    ctx.strokeStyle = LIME;
    ctx.lineWidth = 7;
    ctx.stroke();

    /* the shop's mark, bottom centre */
    drawBadge(ctx, logo || null);
    return c;
  }

  /* the finished photo goes back where the studio was opened from:
     the cover by default, or the slot the owner pressed */
  function applyResult(url) {
    const target = st.target;
    st.target = null;
    if (typeof target === "function") { target(url); return; }
    setPreview(url);
    if (typeof renderGalEdit === "function") renderGalEdit();
  }

  async function makeCard() {
    if (!st.img) return;
    const btn = $("#stCard");
    const label = btn.textContent;
    btn.disabled = true;
    try {
      btn.textContent = st.opts.cut ? "جارٍ عزل المنتج…" : "جارٍ تجهيز الكارطة…";
      await fontsReady();
      /* the matte is the only thing worth waiting for; if it does not come
         the card is still built, from the plain cut or the whole photo */
      if (st.opts.cut) await matteForCard();
      btn.textContent = "جارٍ تجهيز الكارطة…";
      const logo = await loadImg(shopLogo());
      const card = buildCard(logo);
      let q = 0.9;
      let url = card.toDataURL("image/jpeg", q);
      while (url.length * 0.75 > MAX_BYTES * 1.6 && q > 0.6) {
        q -= 0.06;
        url = card.toDataURL("image/jpeg", q);
      }
      applyResult(stampCard(url));
      toast("كارطة المنتج جاهزة.");
      close();
    } catch (err) {
      toast("تعذّر إنشاء الكارطة. جرّب صورة أخرى.");
    } finally {
      btn.disabled = false;
      btn.textContent = label;
    }
  }

  function paint() {
    if (!root) return;
    const canvas = $("#stCanvas");
    if (!canvas || !st.img) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, PREVIEW, PREVIEW);

    if (st.view === "before") {
      ctx.drawImage(rawSquare(PREVIEW), 0, 0);
    } else {
      const prod = processSquare(PREVIEW);
      /* a cluttered ground punches holes in the product, which is worse than
         no cutout at all: fall back to the whole photo and say so */
      if (st.opts.cut && st.weak && !st.autoOff) {
        st.autoOff = true;
        st.opts.cut = false;
        st.bbox = null;
        syncSwitches();
        toast("الخلفية مزدحمة: أطفأنا العزل. صوّر السلعة على ورقة بيضاء لصورة معزولة.");
        paint();
        return;
      }
      const out = compose(prod, PREVIEW, st.opts);
      ctx.drawImage(out, 0, 0);
      if (st.opts.cut) {
        $("#stCutHint").textContent = st.weak
          ? "لم نتمكّن من عزل السلعة في هذه الصورة. صوّرها على ورقة بيضاء، أو أطفئ العزل."
          : "العزل يشتغل تلقائيًا. صوّر السلعة على ورقة بيضاء لتكون أنظف.";
      }
    }
  }

  function schedule() {
    if (!st.img) return;
    if (st.raf) return;
    st.raf = requestAnimationFrame(() => {
      st.raf = 0;
      paint();
    });
    /* a moved or zoomed crop needs its own matte; a still one is already there */
    if (st.view === "after") requestMatte(600);
  }

  /* ---------------- fonts, save ---------------- */
  async function fontsReady() {
    if (!document.fonts || !document.fonts.load) return;
    try {
      await Promise.all([
        document.fonts.load(`700 60px Alexandria`),
        document.fonts.load(`500 40px Alexandria`),
        document.fonts.load(`600 24px Alexandria`)
      ]);
      await document.fonts.ready;
    } catch (e) {}
  }

  async function save() {
    if (!st.img) return;
    const btn = $("#stSave");
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = st.opts.cut ? "جارٍ عزل المنتج…" : "جارٍ التحضير…";
    try {
      await fontsReady();
      if (st.opts.cut) await matteForCard();
      btn.textContent = "جارٍ التحضير…";
      const prod = processSquare(OUT);
      const out = compose(prod, OUT, st.opts);
      let q = 0.86;
      let url = out.toDataURL("image/jpeg", q);
      while (url.length * 0.75 > MAX_BYTES && q > 0.58) {
        q -= 0.06;
        url = out.toDataURL("image/jpeg", q);
      }
      applyResult(url);
      toast("صورة المنتج جاهزة 1:1");
      close();
    } catch (err) {
      toast("تعذّر إنشاء الصورة. جرّب صورة أخرى.");
    } finally {
      btn.disabled = false;
      btn.textContent = label;
    }
  }

  /* ---------------- open / close ---------------- */
  function open(keepTarget) {
    if (!root) build();
    if (!keepTarget) st.target = null;
    if (window.ETMatte) ETMatte.prefetch();
    const brandEl = $("#fBrand");
    const nameEl = $("#fName");
    const brand = brandEl ? brandEl.value.trim() : "";
    const name = nameEl ? nameEl.value.trim() : "";
    let model = name;
    if (brand && name.toLowerCase().startsWith(brand.toLowerCase())) {
      model = name.slice(brand.length).trim();
    }
    $("#stBrand").value = brand || st.opts.brand;
    $("#stModel").value = model || st.opts.model;
    st.opts.brand = $("#stBrand").value;
    st.opts.model = $("#stModel").value;

    root.hidden = false;
    document.body.classList.add("st-live");
    document.body.style.overflow = "hidden";
    syncSwitches();
    st.view = "after";
    $$("[data-view]", root).forEach(b => b.setAttribute("aria-pressed", String(b.getAttribute("data-view") === "after")));
    if (st.img) paint();
    else $("#stEmpty").hidden = false;
  }

  /* open the studio on one photo of the product; the result goes back to
     the slot the caller names, not to the cover */
  function openFor(src, apply) {
    if (!src) return;
    if (isCard(src)) {
      toast("هذه الصورة كارطة صنعها الاستوديو. اختر صورة المنتج الأصلية لتشتغل عليها.");
      return;
    }
    if (!root) build();
    st.target = typeof apply === "function" ? apply : null;
    open(true);
    const img = new Image();
    img.decoding = "async";
    img.onload = () => { try { adopt(img); } catch (e) { toast("تعذّرت قراءة هذه الصورة."); } };
    img.onerror = () => { st.target = null; toast("تعذّرت قراءة هذه الصورة."); };
    img.src = src;
  }

  function close() {
    if (!root) return;
    root.hidden = true;
    document.body.classList.remove("st-live");
    /* the product form stays open behind the studio and keeps the page locked */
    const form = $("#modal");
    document.body.style.overflow = form && !form.hidden ? "hidden" : "";
  }

  /* ---------------- wiring ---------------- */
  function syncSwitches() {
    $$("[data-sw]", root).forEach(b => {
      const k = b.getAttribute("data-sw");
      const on = !!st.opts[k];
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-checked", String(on));
    });
    $$("[data-when='cut']", root).forEach(el => { el.hidden = !st.opts.cut; });
    $$("[data-bg]", root).forEach(b => {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-bg") === st.opts.bg));
    });
  }

  function bind() {
    const stage = $("#stStage");
    const file = $("#stFile");
    const camFile = $("#stCamFile");

    $("#stCam").addEventListener("click", () => camFile.click());
    $("#stGal").addEventListener("click", () => file.click());
    $("#stCam2").addEventListener("click", () => camFile.click());
    $("#stGal2").addEventListener("click", () => file.click());
    file.addEventListener("change", e => { useFile(e.target.files[0]); e.target.value = ""; });
    camFile.addEventListener("change", e => { useFile(e.target.files[0]); e.target.value = ""; });

    $$("[data-st-close]", root).forEach(b => b.addEventListener("click", close));
    $("#stSave").addEventListener("click", save);
    const cardBtn = $("#stCard");
    if (cardBtn) cardBtn.addEventListener("click", makeCard);

    $$("[data-view]", root).forEach(b => b.addEventListener("click", () => {
      st.view = b.getAttribute("data-view");
      $$("[data-view]", root).forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      paint();
    }));

    $$("[data-sw]", root).forEach(b => b.addEventListener("click", () => {
      const k = b.getAttribute("data-sw");
      st.opts[k] = !st.opts[k];
      syncSwitches();
      paint();
    }));

    $$("[data-bg]", root).forEach(b => b.addEventListener("click", () => {
      st.opts.bg = b.getAttribute("data-bg");
      syncSwitches();
      paint();
    }));

    const zoom = $("#stZoom");
    zoom.addEventListener("input", () => { setZoom(Number(zoom.value)); schedule(); });
    $("#stTol").addEventListener("input", e => { st.opts.tol = Number(e.target.value); schedule(); });
    $("#stScale").addEventListener("input", e => { st.opts.scale = Number(e.target.value) / 100; schedule(); });
    $("#stBright").addEventListener("input", e => { st.opts.bright = Number(e.target.value); schedule(); });
    $("#stContrast").addEventListener("input", e => { st.opts.contrast = Number(e.target.value); schedule(); });
    $("#stSat").addEventListener("input", e => { st.opts.sat = Number(e.target.value); schedule(); });
    $("#stBrand").addEventListener("input", e => { st.opts.brand = e.target.value; schedule(); });
    $("#stModel").addEventListener("input", e => { st.opts.model = e.target.value; schedule(); });
    $("#stCenter").addEventListener("click", () => {
      st.cx = st.W / 2;
      st.cy = st.H / 2;
      paint();
    });

    /* drag to pan, pinch or wheel to zoom */
    const pts = new Map();
    let pinch = null;

    const dist2 = () => {
      const v = [...pts.values()];
      return Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y) || 1;
    };

    stage.addEventListener("pointerdown", e => {
      if (!st.img || st.view === "before") return;
      stage.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) pinch = { d: dist2(), s: st.s };
    });

    stage.addEventListener("pointermove", e => {
      if (!st.img || st.view === "before" || !pts.has(e.pointerId)) return;
      const prev = pts.get(e.pointerId);
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) {
        panBy(dx, dy);
      } else if (pts.size === 2 && pinch) {
        const k = pinch.d / dist2();
        st.s = clamp(pinch.s * k, st.minS / ZOOM_MAX, st.minS);
        st.cx = clamp(st.cx, st.s / 2, Math.max(st.s / 2, st.W - st.s / 2));
        st.cy = clamp(st.cy, st.s / 2, Math.max(st.s / 2, st.H - st.s / 2));
        $("#stZoom").value = String(clamp(st.minS / st.s, 1, ZOOM_MAX));
      }
      schedule();
    });

    const drop = e => {
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch = null;
    };
    stage.addEventListener("pointerup", drop);
    stage.addEventListener("pointercancel", drop);

    stage.addEventListener("wheel", e => {
      if (!st.img || st.view === "before") return;
      e.preventDefault();
      const z = clamp(st.minS / st.s * (1 + e.deltaY * 0.0015), 1, ZOOM_MAX);
      setZoom(z);
      $("#stZoom").value = String(z);
      schedule();
    }, { passive: false });

    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && root && !root.hidden) close();
    });
  }

  /* ---------------- start ---------------- */
  function init() {
    const btn = $("#photoStudio");
    if (!btn) return;
    btn.addEventListener("click", () => open());
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.ETPhotoStudio = { open, close, openFor, isCard };
})();

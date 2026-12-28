/* ============================================================
   ELECTRO TISSA — admin · عزل المنتج بالذكاء الاصطناعي
   The page side of the cut-out model. Keeps one worker alive,
   asks it for a matte of the current 1:1 crop, and remembers the
   answer so the preview, the studio image and the product card
   all share one matte.
   If the model cannot be fetched, or the browser cannot run
   WASM, every call resolves to null and the studio keeps its old
   plain-background cut. Nothing is shown to the shop owner.
   ============================================================ */
(function () {
  "use strict";

  const S = 640;                 /* the square the matte is made at */
  const WORKER_URL = "matte-worker.js";
  const MAX_CACHE = 8;

  let worker = null;
  let ready = false;
  let failed = false;
  let failures = 0;
  let seq = 0;
  let lastMs = 0;

  const cache = new Map();       /* key → { alpha, bbox, ms } */
  const inflight = new Map();    /* key → Promise */
  const waiting = new Map();     /* job id → { resolve, timer } */

  function supported() {
    try {
      return typeof Worker === "function" &&
        typeof WebAssembly === "object" &&
        typeof WebAssembly.instantiate === "function";
    } catch (e) { return false; }
  }

  function ensureWorker() {
    if (worker || failed || !supported()) return worker;
    try {
      worker = new Worker(WORKER_URL, { type: "module" });
    } catch (e) {
      try { worker = new Worker(WORKER_URL); }
      catch (e2) { failed = true; return null; }
    }
    worker.onmessage = e => {
      const d = e.data || {};
      if (d.type === "ready") { ready = true; failures = 0; return; }
      if (d.type === "fail") { failed = true; return; }
      const job = waiting.get(d.id);
      if (!job) return;
      waiting.delete(d.id);
      clearTimeout(job.timer);
      if (d.type === "done" && d.alpha) job.resolve({ alpha: new Uint8Array(d.alpha), ms: d.ms || 0 });
      else job.resolve(null);
    };
    worker.onerror = () => {
      failed = true;
      waiting.forEach(job => { clearTimeout(job.timer); job.resolve(null); });
      waiting.clear();
    };
    try { worker.postMessage({ type: "init" }); } catch (e) { failed = true; }
    return worker;
  }

  /* the model runs on the whole square; the mask that comes back is 640² */
  function run(rgba) {
    const w = ensureWorker();
    if (!w) return Promise.resolve(null);
    const id = ++seq;
    return new Promise(resolve => {
      const timer = setTimeout(() => { waiting.delete(id); resolve(null); }, 40000);
      waiting.set(id, { resolve, timer });
      try {
        w.postMessage({ type: "run", id, size: S, rgba }, [rgba.buffer]);
      } catch (e) {
        clearTimeout(timer);
        waiting.delete(id);
        resolve(null);
      }
    });
  }

  function bboxOf(alpha) {
    const w = S, h = S;
    let minX = w, minY = h, maxX = -1, maxY = -1, count = 0;
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        if (alpha[row + x] > 128) {
          count++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    const ratio = count / (w * h);
    /* nothing found, or the whole square came back: not a cut-out */
    if (maxX < 0 || ratio < 0.015 || ratio > 0.94) return null;
    return {
      x: minX / w, y: minY / h,
      w: (maxX - minX + 1) / w, h: (maxY - minY + 1) / h,
      ratio
    };
  }

  function cached(key) {
    return key ? (cache.get(key) || null) : null;
  }

  /* canvas: the 1:1 crop at 640, already colour-corrected */
  function ensure(key, canvas) {
    if (!key) return Promise.resolve(null);
    if (cache.has(key)) return Promise.resolve(cache.get(key));
    if (inflight.has(key)) return inflight.get(key);
    if (failed || !supported()) return Promise.resolve(null);
    let data;
    try {
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      data = ctx.getImageData(0, 0, S, S).data;
    } catch (e) { return Promise.resolve(null); }

    const p = run(data).then(res => {
      inflight.delete(key);
      if (!res || !res.alpha) {
        failures++;
        if (failures >= 3) failed = true;
        return null;
      }
      failures = 0;
      const bbox = bboxOf(res.alpha);
      if (!bbox) return null;
      const hit = { alpha: res.alpha, bbox, ms: res.ms, at: 0, atSize: 0 };
      lastMs = res.ms;
      cache.set(key, hit);
      while (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
      return hit;
    });
    inflight.set(key, p);
    return p;
  }

  /* warm the model while the owner is still filling the form */
  let warmed = false;
  function prefetch() {
    if (warmed || failed || !supported()) return;
    warmed = true;
    const idle = window.requestIdleCallback || (fn => setTimeout(fn, 1200));
    idle(() => ensureWorker());
  }

  window.ETMatte = {
    S,
    cached,
    ensure,
    prefetch,
    bboxOf,
    get lastMs() { return lastMs; },
    get state() { return failed ? "failed" : ready ? "ready" : "idle"; }
  };
})();

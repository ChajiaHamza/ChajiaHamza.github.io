/* ============================================================
   ELECTRO TISSA — admin · عامل عزل المنتج
   Runs the cut-out model (u2netp, ONNX) with onnxruntime-web in
   WASM, off the page thread, so the studio stays responsive.
   The page sends the 1:1 crop as RGBA at 640×640; this worker
   sends back a 640×640 alpha matte: the model's mask, lifted to
   full resolution and pulled onto the photo's own edges.
   Everything is same-origin: models/u2netp.onnx, models/*.wasm.
   ============================================================ */

import * as ort from "./models/ort.wasm.bundle.min.mjs";

ort.env.wasm.wasmPaths = new URL("./models/", self.location.href).href;
ort.env.wasm.numThreads = 1;   /* no SharedArrayBuffer on a plain static host */
ort.env.wasm.simd = true;
ort.env.wasm.proxy = false;

const S = 640;      /* the working square */
const N = 320;      /* the model's input */
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

let session = null;
let loading = null;

async function loadModel() {
  if (session) return session;
  if (loading) return loading;
  loading = (async () => {
    const res = await fetch(new URL("./models/u2netp.onnx", self.location.href).href, { cache: "force-cache" });
    if (!res.ok) throw new Error("model " + res.status);
    const buf = new Uint8Array(await res.arrayBuffer());
    session = await ort.InferenceSession.create(buf, {
      executionProviders: ["wasm"],
      graphOptimizationLevel: "all"
    });
    return session;
  })();
  try { return await loading; }
  finally { loading = null; }
}

/* ---------------- small helpers ---------------- */
function boxFilter(src, r, w, h, dst) {
  const W = w + 1;
  const ii = new Float64Array(W * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    const o = y * w, o2 = (y + 1) * W;
    for (let x = 0; x < w; x++) {
      row += src[o + x];
      ii[o2 + x + 1] = ii[o2 - W + x + 1] + row;
    }
  }
  for (let y = 0; y < h; y++) {
    const y0 = y - r < 0 ? 0 : y - r;
    const y1 = y + r > h - 1 ? h - 1 : y + r;
    const a0 = y0 * W, a1 = (y1 + 1) * W;
    const area = (y1 - y0 + 1);
    for (let x = 0; x < w; x++) {
      const x0 = x - r < 0 ? 0 : x - r;
      const x1 = x + r > w - 1 ? w - 1 : x + r;
      dst[y * w + x] =
        (ii[a1 + x1 + 1] - ii[a0 + x1 + 1] - ii[a1 + x0] + ii[a0 + x0]) / (area * (x1 - x0 + 1));
    }
  }
}

/* edge-aware refinement: the model's mask at 320 is soft, the photo's own
   edges are not, so the matte is fitted onto them at 640 */
function guided(I, p, w, h, r, eps) {
  const n = w * h;
  const mI = new Float32Array(n), mP = new Float32Array(n);
  const II = new Float32Array(n), IP = new Float32Array(n);
  for (let i = 0; i < n; i++) { II[i] = I[i] * I[i]; IP[i] = I[i] * p[i]; }
  boxFilter(I, r, w, h, mI);
  boxFilter(p, r, w, h, mP);
  const cI = new Float32Array(n), cIP = new Float32Array(n);
  boxFilter(II, r, w, h, cI);
  boxFilter(IP, r, w, h, cIP);
  const A = new Float32Array(n), B = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const varI = cI[i] - mI[i] * mI[i];
    const cov = cIP[i] - mI[i] * mP[i];
    const a = cov / (varI + eps);
    A[i] = a;
    B[i] = mP[i] - a * mI[i];
  }
  const mA = new Float32Array(n), mB = new Float32Array(n);
  boxFilter(A, r, w, h, mA);
  boxFilter(B, r, w, h, mB);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = mA[i] * I[i] + mB[i];
  return out;
}

function bilinear(src, sw, sh, dw, dh) {
  const out = new Float32Array(dw * dh);
  const sx = sw / dw, sy = sh / dh;
  for (let y = 0; y < dh; y++) {
    const fy = Math.min(sh - 1, Math.max(0, (y + 0.5) * sy - 0.5));
    const y0 = Math.floor(fy), y1 = Math.min(sh - 1, y0 + 1), wy = fy - y0;
    for (let x = 0; x < dw; x++) {
      const fx = Math.min(sw - 1, Math.max(0, (x + 0.5) * sx - 0.5));
      const x0 = Math.floor(fx), x1 = Math.min(sw - 1, x0 + 1), wx = fx - x0;
      const a = src[y0 * sw + x0], b = src[y0 * sw + x1];
      const c = src[y1 * sw + x0], d = src[y1 * sw + x1];
      out[y * dw + x] = (a * (1 - wx) + b * wx) * (1 - wy) + (c * (1 - wx) + d * wx) * wy;
    }
  }
  return out;
}

/* ---------------- the matte ---------------- */
function matteFrom(rgba) {
  /* 640 → 320 by a 2×2 box, then the model's own normalisation */
  const half = N;
  const chw = N * N;
  const input = new Float32Array(3 * chw);
  const px = chw * 4;
  for (let y = 0; y < half; y++) {
    for (let x = 0; x < half; x++) {
      let r = 0, g = 0, b = 0;
      for (let dy = 0; dy < 2; dy++) {
        const row = ((y * 2 + dy) * S + x * 2) * 4;
        for (let dx = 0; dx < 2; dx++) {
          const i = row + dx * 4;
          r += rgba[i]; g += rgba[i + 1]; b += rgba[i + 2];
        }
      }
      const o = y * N + x;
      input[o] = (r / 4 / 255 - MEAN[0]) / STD[0];
      input[chw + o] = (g / 4 / 255 - MEAN[1]) / STD[1];
      input[2 * chw + o] = (b / 4 / 255 - MEAN[2]) / STD[2];
    }
  }

  const tensor = new ort.Tensor("float32", input, [1, 3, N, N]);
  const feeds = {};
  feeds[session.inputNames[0]] = tensor;

  const t0 = performance.now();
  const res = session.run(feeds);
  return Promise.resolve(res).then(out => {
    const ms = Math.round(performance.now() - t0);
    const first = out[session.outputNames[0]];
    const raw = first.data;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < raw.length; i++) { const v = raw[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
    const span = Math.max(hi - lo, 1e-6);
    const small = new Float32Array(chw);
    for (let i = 0; i < chw; i++) small[i] = (raw[i] - lo) / span;

    /* lift to 640 and pull the edge onto the photo */
    const big = bilinear(small, N, N, S, S);
    const lum = new Float32Array(S * S);
    for (let i = 0, j = 0; i < S * S; i++, j += 4) {
      lum[i] = (0.299 * rgba[j] + 0.587 * rgba[j + 1] + 0.114 * rgba[j + 2]) / 255;
    }
    const ref = guided(lum, big, S, S, 6, 1e-4);
    const alpha = new Uint8Array(S * S);
    for (let i = 0; i < S * S; i++) {
      let v = (ref[i] - 0.35) / 0.30;
      v = v < 0 ? 0 : v > 1 ? 1 : v;
      alpha[i] = (v * 255) | 0;
    }
    return { alpha, ms };
  });
}

self.onmessage = async e => {
  const d = e.data || {};
  if (d.type === "init") {
    try {
      await loadModel();
      self.postMessage({ type: "ready" });
    } catch (err) {
      self.postMessage({ type: "fail", message: String(err && err.message || err) });
    }
    return;
  }
  if (d.type !== "run") return;
  try {
    await loadModel();
    const out = await matteFrom(new Uint8ClampedArray(d.rgba));
    self.postMessage({ id: d.id, type: "done", ms: out.ms, alpha: out.alpha.buffer }, [out.alpha.buffer]);
  } catch (err) {
    self.postMessage({ id: d.id, type: "error", message: String(err && err.message || err) });
  }
};

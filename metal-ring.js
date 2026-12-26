/*!
 * liquid-metal ring for the Contact button.
 * Vanilla JS port of metal-fx by Jakub Antalik (MIT) - the WebGL plasma ring,
 * the travelling halo, and the shared renderer. No framework, no dependencies.
 *
 * Attaches to the site's gradient CTA buttons and paints a 1px liquid-metal
 * ring on top of them. The page's own DOM is never modified: the effect lives
 * in a fixed-position layer that follows the button's box.
 *
 * Skips itself entirely when prefers-reduced-motion is set or WebGL is
 * unavailable, and only builds the GL pipeline once a button is near the
 * viewport and the page has loaded (so it never competes with LCP).
 */
(function () {
  'use strict';

  var PRESETS = {
    chromatic: {
      colors: ['#000000', '#aae8ff', '#c5fe9e', '#f7888d', '#0d0d0d', '#fffdc3', '#007cff'],
      alphas: [1, 1, 1, 1, 1, 1, 1], direction: 80, speed: 1.2, intensity: 2, scale: 1.6,
      softness: 0.18, distortion: 0.3, complexity: 0.68, shape: 1, blur: 1,
      vignette: 0.26, vigOpacity: 0.6, shaderOpacity: 1
    },
    silver: {
      colors: ['#000000', '#dedede', '#747270', '#e5e5e5', '#0d0d0d', '#ffffff', '#e6e6e6'],
      alphas: [1, 1, 1, 1, 1, 1, 1], direction: 80, speed: 1.2, intensity: 2, scale: 2.5,
      softness: 0.18, distortion: 0.3, complexity: 0.68, shape: 1, blur: 1,
      vignette: 0.26, vigOpacity: 0.6, shaderOpacity: 0.88
    },
    // Gold retuned for this button: upstream's stops include near-black, which
    // reads as holes in the rim against a saturated purple fill. These five are
    // all metal tones, so the band stays continuous at any frame.
    gold: {
      colors: ['#c08d33', '#ffe9a8', '#ffffff', '#f3c76e', '#b8853a', '#fffdc3', '#ffffff'],
      alphas: [1, 1, 1, 1, 1, 1, 1], direction: 80, speed: 1.0, intensity: 2, scale: 2.5,
      softness: 0.18, distortion: 0.3, complexity: 0.68, shape: 1, blur: 1,
      vignette: 0.26, vigOpacity: 0.2, shaderOpacity: 1
    }
  };

  // Optional overrides on the script tag: <script src="metal-ring.js" data-preset="gold" data-ring="2">
  var SELF = document.currentScript;
  var D = (SELF && SELF.dataset) || {};
  var PRESET = PRESETS[D.preset] || PRESETS.gold;
  if (D.colors) {
    var cs = D.colors.split(',');
    for (var ci = 0; ci < 5; ci++) PRESET.colors[ci] = cs[ci] || PRESET.colors[ci];
  }
  if (D.scale) PRESET.scale = parseFloat(D.scale);
  if (D.vig) PRESET.vigOpacity = parseFloat(D.vig);
  if (D.opacity) PRESET.shaderOpacity = parseFloat(D.opacity);
  if (D.speed) PRESET.speed = parseFloat(D.speed);

  var GL_SIZE = 96;          // offscreen shader canvas, CSS px before DPR
  var GL_DPR_CAP = 2;
  var FRAME_MS = 66;         // ~15fps: the plasma drifts slowly, this is invisible
  var GLOW_READBACK_MS = 6000;
  var CANON_W = 140, CANON_H = 40;
  var SHADER_SCALE = 1.6, RING_PX = D.ring ? parseFloat(D.ring) : 3;
  var GLOW_ON = D.glow !== '0';
  var READBACK_MS = D.readback ? parseFloat(D.readback) : GLOW_READBACK_MS;
  var GLOW_EVERY = D.skip ? parseInt(D.skip, 10) : 1;
  var REF_W = 140, REF_H = 40, REF_R = 20;

  var VERT = 'attribute vec2 a_position; void main(){ gl_Position = vec4(a_position, 0.0, 1.0); }';

  var FRAG = [
    'precision highp float;',
    'uniform vec2 u_resolution;',
    'uniform float u_time;',
    'uniform vec3 u_color1, u_color2, u_color3, u_color4, u_color5;',
    'uniform float u_alpha1, u_alpha2, u_alpha3, u_alpha4, u_alpha5;',
    'uniform float u_intensity, u_scale, u_direction;',
    'uniform float u_softness, u_distortion, u_complexity, u_shape;',
    'uniform float u_vignette, u_vigOpacity, u_blur, u_shaderOpacity;',
    'vec3 mod289(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }',
    'vec2 mod289v2(vec2 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }',
    'vec3 permute(vec3 x){ return mod289((x * 34.0 + 1.0) * x); }',
    'float snoise(vec2 v){',
    '  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);',
    '  vec2 i = floor(v + dot(v, C.yy));',
    '  vec2 x0 = v - i + dot(i, C.xx);',
    '  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);',
    '  vec4 x12 = x0.xyxy + C.xxzz;',
    '  x12.xy -= i1;',
    '  i = mod289v2(i);',
    '  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));',
    '  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);',
    '  m = m * m; m = m * m;',
    '  vec3 x_ = 2.0 * fract(p * C.www) - 1.0;',
    '  vec3 h = abs(x_) - 0.5;',
    '  vec3 ox = floor(x_ + 0.5);',
    '  vec3 a0 = x_ - ox;',
    '  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);',
    '  vec3 g;',
    '  g.x = a0.x * x0.x + h.x * x0.y;',
    '  g.yz = a0.yz * x12.xz + h.yz * x12.yw;',
    '  return 130.0 * dot(m, g);',
    '}',
    'float fbm(vec2 p, float oct){',
    '  float val = 0.0, amp = 0.5;',
    '  int n = int(oct);',
    '  for (int i = 0; i < 7; i++) { if (i >= n) break; val += amp * snoise(p); p *= 2.0; amp *= 0.5; }',
    '  return val;',
    '}',
    'float nfbm(vec2 p){ return fbm(p, 3.0 + u_complexity * 4.0); }',
    'vec3 palette(float t){',
    '  t = clamp(t, 0.0, 1.0); t = t * t * (3.0 - 2.0 * t);',
    '  float k = 64.0;',
    '  float w1 = u_alpha1 * exp(-k * t * t);',
    '  float w2 = u_alpha2 * exp(-k * (t - 0.25) * (t - 0.25));',
    '  float w3 = u_alpha3 * exp(-k * (t - 0.5) * (t - 0.5));',
    '  float w4 = u_alpha4 * exp(-k * (t - 0.75) * (t - 0.75));',
    '  float w5 = u_alpha5 * exp(-k * (t - 1.0) * (t - 1.0));',
    '  float total = w1 + w2 + w3 + w4 + w5 + 0.0001;',
    '  return (u_color1 * w1 + u_color2 * w2 + u_color3 * w3 + u_color4 * w4 + u_color5 * w5) / total;',
    '}',
    'vec2 warp(vec2 p, float t){',
    '  float str = u_distortion * 2.0;',
    '  return vec2(nfbm(p + vec2(t * 0.1, 0.0)), nfbm(p + vec2(0.0, t * 0.12) + 5.0)) * str;',
    '}',
    'vec3 computeEffect(vec2 uv, float aspect, float t, float dist, float cpx){',
    '  vec2 p = (uv - 0.5) * u_scale;',
    '  p.x *= aspect;',
    '  p += vec2(cos(u_direction), sin(u_direction)) * t * 0.15;',
    '  float freq = 3.0 + cpx * 8.0;',
    '  float val = 0.0;',
    '  val += sin(p.x * freq + t);',
    '  val += sin(p.y * freq + t * 1.3);',
    '  val += sin((p.x + p.y) * freq * 0.7 + t * 0.7);',
    '  val += sin(length(p) * freq * 0.8 - t * 1.5);',
    '  vec2 w = warp(p, t);',
    '  val += (w.x + w.y) * dist;',
    '  val = val * 0.2 * u_intensity + 0.5;',
    '  return palette(clamp(val, 0.0, 1.0));',
    '}',
    'void main(){',
    '  vec2 uv = gl_FragCoord.xy / u_resolution;',
    '  float aspect = u_resolution.x / u_resolution.y;',
    '  float t = u_time;',
    '  // Upstream blurs with 5 taps of this whole function, which inlines five',
    '  // copies of the noise field and dominates shader-compile time on phones.',
    '  // The source texture is 96px upscaled to the button, so bilinear filtering',
    '  // already softens it; one tap looks the same and compiles far faster.',
    '  vec3 col = computeEffect(uv, aspect, t, u_distortion, u_complexity);',
    '  col *= 1.0 + 0.0 * u_blur;',
    '  col = pow(col, vec3(1.3));',
    '  float edgeDist = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));',
    '  float vigPx = 40.0 / min(u_resolution.x, u_resolution.y);',
    '  float vigRange = vigPx * (1.0 + u_vignette * 3.0);',
    '  float vig = edgeDist * edgeDist / (vigRange * vigRange);',
    '  vig = smoothstep(0.0, 1.0, vig);',
    '  col *= mix(1.0, vig, u_vignette * u_vigOpacity);',
    '  float alpha = (u_alpha1 + u_alpha2 + u_alpha3 + u_alpha4 + u_alpha5) / 5.0;',
    '  alpha += 0.0 * (u_softness + u_shape);',
    '  gl_FragColor = vec4(col, alpha * u_shaderOpacity);',
    '}'
  ].join('\n');

  var UNIFORMS = ['u_resolution', 'u_time', 'u_color1', 'u_color2', 'u_color3', 'u_color4', 'u_color5',
    'u_alpha1', 'u_alpha2', 'u_alpha3', 'u_alpha4', 'u_alpha5',
    'u_intensity', 'u_scale', 'u_direction', 'u_softness', 'u_distortion', 'u_complexity', 'u_shape',
    'u_vignette', 'u_vigOpacity', 'u_blur', 'u_shaderOpacity'];

  // ── small helpers ────────────────────────────────────────────────────────
  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
  }
  function rgbToHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, h = 0;
    var s = max === 0 ? 0 : d / max;
    if (d !== 0) {
      if (max === r) h = ((g - b) / d + 6) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, max];
  }
  function hsvToRgb(h, s, v) {
    var i = Math.floor(h * 6), f = h * 6 - i;
    var p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
    var r = 0, g = 0, b = 0;
    switch (i % 6) {
      case 0: r = v; g = t; b = p; break;
      case 1: r = q; g = v; b = p; break;
      case 2: r = p; g = v; b = t; break;
      case 3: r = p; g = q; b = v; break;
      case 4: r = t; g = p; b = v; break;
      case 5: r = v; g = p; b = q; break;
    }
    return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
  }
  function smoothstep(a, b, x) {
    if (a === b) return x < a ? 0 : 1;
    var t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }
  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, Math.min(w, h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }
  function tween(from, to, dur) { return { from: from, to: to, dur: dur, start: -1, val: from, done: false }; }
  function tweenStart(tw, now) { tw.start = now; tw.val = tw.from; tw.done = false; }
  function tweenTick(tw, now) {
    if (!tw || tw.done || tw.start < 0) return tw ? tw.val : 0;
    var t = Math.min(1, (now - tw.start) / tw.dur);
    tw.val = tw.from + (tw.to - tw.from) * smoothstep(t);
    if (t >= 1) tw.done = true;
    return tw.val;
  }

  // ── shared WebGL renderer ────────────────────────────────────────────────
  var GL = null;

  function buildPipeline(gl) {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    function sh(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        throw new Error('shader: ' + gl.getShaderInfoLog(s));
      }
      return s;
    }
    var program = gl.createProgram();
    gl.attachShader(program, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(program));
    gl.useProgram(program);
    var buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uniforms = {};
    for (var i = 0; i < UNIFORMS.length; i++) uniforms[UNIFORMS[i]] = gl.getUniformLocation(program, UNIFORMS[i]);
    return { program: program, buffer: buffer, uniforms: uniforms };
  }

  function ensureGL() {
    if (GL) return GL;
    var dpr = Math.min(GL_DPR_CAP, window.devicePixelRatio || 1);
    var size = Math.round(GL_SIZE * dpr);
    var canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    var gl = null;
    try {
      gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'low-power' })
        || canvas.getContext('experimental-webgl', { alpha: true, premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: true });
    } catch (e) { gl = null; }
    if (!gl) return null;
    var pipe;
    try { pipe = buildPipeline(gl); } catch (e) { return null; }
    GL = {
      canvas: canvas, gl: gl, program: pipe.program, buffer: pipe.buffer, uniforms: pipe.uniforms,
      dpr: dpr, startMs: performance.now(), lastFrame: 0, rafId: 0,
      instances: [], presetDirty: true, frameCount: 0,
      pixels: new Uint8Array(size * size * 4), pixelsW: size, pixelsH: size, lastReadback: 0,
      lost: false
    };
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); GL.lost = true; }, false);
    return GL;
  }

  function uploadPreset() {
    var gl = GL.gl, u = GL.uniforms;
    gl.uniform2f(u.u_resolution, GL.canvas.width, GL.canvas.height);
    for (var i = 0; i < 5; i++) {
      var c = hexToRgb(PRESET.colors[i]);
      gl.uniform3f(u['u_color' + (i + 1)], c[0], c[1], c[2]);
      gl.uniform1f(u['u_alpha' + (i + 1)], PRESET.alphas[i]);
    }
    gl.uniform1f(u.u_intensity, PRESET.intensity);
    gl.uniform1f(u.u_scale, PRESET.scale);
    gl.uniform1f(u.u_direction, (PRESET.direction * Math.PI) / 180);
    gl.uniform1f(u.u_softness, PRESET.softness);
    gl.uniform1f(u.u_distortion, PRESET.distortion);
    gl.uniform1f(u.u_complexity, PRESET.complexity);
    gl.uniform1f(u.u_shape, PRESET.shape);
    gl.uniform1f(u.u_vignette, PRESET.vignette);
    gl.uniform1f(u.u_vigOpacity, PRESET.vigOpacity);
    gl.uniform1f(u.u_blur, PRESET.blur);
    gl.uniform1f(u.u_shaderOpacity, PRESET.shaderOpacity);
    GL.presetDirty = false;
  }

  function renderShared(now) {
    var gl = GL.gl, u = GL.uniforms;
    var t = ((now - GL.startMs) / 1000) * PRESET.speed;
    gl.viewport(0, 0, GL.canvas.width, GL.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (GL.presetDirty) uploadPreset();
    gl.uniform1f(u.u_time, t);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    GL.frameCount++;
  }

  // ── glow pixel sampling ──────────────────────────────────────────────────
  function ensurePixels() {
    var now = performance.now();
    if (now - GL.lastReadback < READBACK_MS) return;
    GL.lastReadback = now;
    var gl = GL.gl;
    gl.readPixels(0, 0, GL.canvas.width, GL.canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, GL.pixels);
  }
  function mapToBuffer(inst, x, y) {
    var cw = GL.canvas.width, ch = GL.canvas.height, dpr = inst.dpr;
    var dw = inst.cssW * dpr, dh = inst.cssH * dpr;
    var bdW = CANON_W * dpr, bdH = CANON_H * dpr;
    var srcW = (dw * (cw / bdW)) / inst.shaderScale;
    var srcH = (dh * (ch / bdH)) / inst.shaderScale;
    if (srcW > cw) srcW = cw;
    if (srcH > ch) srcH = ch;
    var sx = (cw - srcW) / 2, sy = (ch - srcH) / 2;
    return {
      x: Math.round(sx + (x / inst.cssW) * srcW),
      y: Math.round(ch - 1 - (sy + (y / inst.cssH) * srcH))
    };
  }
  function sampleLum(inst, x, y, radius) {
    ensurePixels();
    var m = mapToBuffer(inst, x, y), W = GL.pixelsW, H = GL.pixelsH, buf = GL.pixels;
    var r = Math.max(1, radius | 0);
    var x0 = Math.max(0, m.x - r), x1 = Math.min(W, m.x + r + 1);
    var y0 = Math.max(0, m.y - r), y1 = Math.min(H, m.y + r + 1);
    var lum = 0, n = 0;
    for (var py = y0; py < y1; py++) {
      var row = py * W;
      for (var px = x0; px < x1; px++) {
        var i = (row + px) * 4;
        lum += (0.2126 * buf[i] + 0.7152 * buf[i + 1] + 0.0722 * buf[i + 2]) / 255;
        n++;
      }
    }
    return n ? lum / n : 0;
  }
  function sampleRGB(inst, x, y, radius) {
    ensurePixels();
    var m = mapToBuffer(inst, x, y), W = GL.pixelsW, H = GL.pixelsH, buf = GL.pixels;
    var r = Math.max(1, radius | 0);
    var x0 = Math.max(0, m.x - r), x1 = Math.min(W, m.x + r + 1);
    var y0 = Math.max(0, m.y - r), y1 = Math.min(H, m.y + r + 1);
    var R = 0, G = 0, B = 0, n = 0;
    for (var py = y0; py < y1; py++) {
      var row = py * W;
      for (var px = x0; px < x1; px++) {
        var i = (row + px) * 4;
        R += buf[i]; G += buf[i + 1]; B += buf[i + 2]; n++;
      }
    }
    if (!n) return { r: 255, g: 255, b: 255 };
    return { r: R / n, g: G / n, b: B / n };
  }

  // ── perimeter geometry (rounded-rect arc-length sampling) ────────────────
  var INSET = 1.5;
  var PERIM_SAMPLES = 16;
  var HALO_SEGMENTS = 16, EXTRA_SEGMENTS = 8;
  var EXTRA_SCALE = 1 / 3;
  var EXTRA_STROKE_OUTER = 4.0 * EXTRA_SCALE;
  var EXTRA_STROKE_CORE = 2.0 * EXTRA_SCALE;
  var EXTRA_BLUR_OUTER = 2.0 * EXTRA_SCALE;
  var EXTRA_BLUR_CORE = 1.35 * EXTRA_SCALE;
  var EXTRA_FADE_R = 13.0 * EXTRA_SCALE;

  function rrPerim(w, h, r) {
    var rr = Math.max(0, Math.min(r, Math.min(w, h) / 2));
    return 2 * Math.max(0, w - 2 * rr) + 2 * Math.max(0, h - 2 * rr) + 2 * Math.PI * rr;
  }
  function shapePerim(w, h, r) { return rrPerim(w, h, r); }

  function sampleAtArc(s, w, h, r, inset, outward) {
    var rr = Math.max(0, Math.min(r, Math.min(w, h) / 2));
    var topLen = Math.max(0, w - 2 * rr), sideLen = Math.max(0, h - 2 * rr);
    var arcLen = (Math.PI * rr) / 2;
    var perim = 2 * (topLen + sideLen) + 4 * arcLen;
    s = ((s % perim) + perim) % perim;
    var rad = Math.max(0, rr - inset + outward);
    var d = s, theta, o = { x: 0, y: 0 };
    if (d < topLen) { o.x = rr + d; o.y = inset - outward; return o; }
    d -= topLen;
    if (d < arcLen) {
      theta = -Math.PI / 2 + (arcLen > 0 ? d / arcLen : 0) * (Math.PI / 2);
      o.x = (w - rr) + rad * Math.cos(theta); o.y = rr + rad * Math.sin(theta); return o;
    }
    d -= arcLen;
    if (d < sideLen) { o.x = w - inset + outward; o.y = rr + d; return o; }
    d -= sideLen;
    if (d < arcLen) {
      theta = (arcLen > 0 ? d / arcLen : 0) * (Math.PI / 2);
      o.x = (w - rr) + rad * Math.cos(theta); o.y = (h - rr) + rad * Math.sin(theta); return o;
    }
    d -= arcLen;
    if (d < topLen) { o.x = w - rr - d; o.y = h - inset + outward; return o; }
    d -= topLen;
    if (d < arcLen) {
      theta = Math.PI / 2 + (arcLen > 0 ? d / arcLen : 0) * (Math.PI / 2);
      o.x = rr + rad * Math.cos(theta); o.y = (h - rr) + rad * Math.sin(theta); return o;
    }
    d -= arcLen;
    if (d < sideLen) { o.x = inset - outward; o.y = h - rr - d; return o; }
    d -= sideLen;
    theta = Math.PI + (arcLen > 0 ? d / arcLen : 0) * (Math.PI / 2);
    o.x = rr + rad * Math.cos(theta); o.y = rr + rad * Math.sin(theta);
    return o;
  }
  function tangentAngleAtArc(s, w, h, r, inset) {
    var a = sampleAtArc(s - 0.1, w, h, r, inset, 0);
    var b = sampleAtArc(s + 0.1, w, h, r, inset, 0);
    return Math.atan2(b.y - a.y, b.x - a.x);
  }
  function blobPath(halfLen, segments) {
    var step = (halfLen * 2) / segments, d = '';
    for (var i = 0; i <= segments; i++) d += (i === 0 ? 'M ' : 'L ') + (-halfLen + i * step).toFixed(3) + ' 0 ';
    return d;
  }
  function perimTable(w, h, r) {
    var perim = shapePerim(w, h, r), table = [];
    for (var i = 0; i < PERIM_SAMPLES; i++) {
      var arc = (i / PERIM_SAMPLES) * perim;
      var pt = sampleAtArc(arc, w, h, r, INSET, 0);
      table.push({ x: pt.x, y: pt.y, arc: arc });
    }
    return table;
  }

  function svgMarkup(w, h, r, p) {
    var ringInset = 1;
    var innerR = Math.max(0, r - ringInset);
    var fX = '-200', fY = '-200', fW = '540', fH = '440';
    var fRect = 'x="' + fX + '" y="' + fY + '" width="' + fW + '" height="' + fH + '"';
    var fr = fRect + ' filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"';
    var g = 'stroke-linecap="round" stroke-linejoin="round" fill="none"';
    return '<defs>' +
      '<filter id="' + p + '_bXl" ' + fr + '><feGaussianBlur stdDeviation="8.4"/></filter>' +
      '<filter id="' + p + '_bLg" ' + fr + '><feGaussianBlur stdDeviation="4.8"/></filter>' +
      '<filter id="' + p + '_bMd" ' + fr + '><feGaussianBlur stdDeviation="2.1"/></filter>' +
      '<filter id="' + p + '_bSm" ' + fr + '><feGaussianBlur stdDeviation="0.9"/></filter>' +
      '<filter id="' + p + '_ebO" ' + fr + '><feGaussianBlur stdDeviation="' + EXTRA_BLUR_OUTER + '"/></filter>' +
      '<filter id="' + p + '_ebC" ' + fr + '><feGaussianBlur stdDeviation="' + EXTRA_BLUR_CORE + '"/></filter>' +
      '<radialGradient id="' + p + '_fg" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="white"/><stop offset="0.30" stop-color="white"/><stop offset="0.65" stop-color="#404040"/><stop offset="1" stop-color="black"/></radialGradient>' +
      '<mask id="' + p + '_fm" maskUnits="userSpaceOnUse" ' + fRect + '><rect ' + fRect + ' fill="black"/><circle id="' + p + '_fc" cx="0" cy="0" r="' + EXTRA_FADE_R.toFixed(3) + '" fill="url(#' + p + '_fg)"/></mask>' +
      '<mask id="' + p + '_rm" maskUnits="userSpaceOnUse" ' + fRect + '><rect ' + fRect + ' fill="#808080"/><rect x="0" y="0" width="' + w + '" height="' + h + '" rx="' + r + '" ry="' + r + '" fill="white"/><rect x="' + ringInset + '" y="' + ringInset + '" width="' + (w - ringInset * 2) + '" height="' + (h - ringInset * 2) + '" rx="' + innerR + '" ry="' + innerR + '" fill="black"/></mask>' +
      '</defs>' +
      '<g id="' + p + '_h" mask="url(#' + p + '_rm)" opacity="0"><rect ' + fRect + ' fill="none"/>' +
      '<g id="' + p + '_hI" stroke="white">' +
      '<path id="' + p + '_pXl" stroke-width="26.4" opacity="0.385" filter="url(#' + p + '_bXl)" ' + g + '/>' +
      '<path id="' + p + '_pLg" stroke-width="15.6" opacity="0.595" filter="url(#' + p + '_bLg)" ' + g + '/>' +
      '<path id="' + p + '_pMd" stroke-width="7.2" opacity="0.70" filter="url(#' + p + '_bMd)" ' + g + '/>' +
      '<path id="' + p + '_pSm" stroke-width="3.0" opacity="0.70" filter="url(#' + p + '_bSm)" ' + g + '/>' +
      '</g></g>' +
      '<g id="' + p + '_e" mask="url(#' + p + '_rm)" opacity="0"><rect ' + fRect + ' fill="none"/>' +
      '<g mask="url(#' + p + '_fm)"><g id="' + p + '_eI" stroke="white">' +
      '<path id="' + p + '_eO" stroke-width="' + EXTRA_STROKE_OUTER + '" opacity="0.85" filter="url(#' + p + '_ebO)" ' + g + '/>' +
      '<path id="' + p + '_eC" stroke-width="' + EXTRA_STROKE_CORE + '" opacity="1.0" filter="url(#' + p + '_ebC)" ' + g + '/>' +
      '</g></g></g>';
  }

  var glowSeq = 0;

  function buildGlow(container, w, h, r) {
    var p = 'mrx' + (++glowSeq);
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = svgMarkup(w, h, r, p);
    container.appendChild(svg);
    function q(id) { return svg.querySelector('#' + p + '_' + id); }
    var haloGroup = q('h'), haloInner = q('hI'), extraGroup = q('e'), extraInner = q('eI'), fadeCircle = q('fc');
    var ratio = shapePerim(w, h, r) / rrPerim(REF_W, REF_H, REF_R);
    var haloD = blobPath(Math.max(1, 7.8 * ratio), HALO_SEGMENTS);
    var extraD = blobPath(Math.max(0.6, 9.13952 * EXTRA_SCALE * ratio), EXTRA_SEGMENTS);
    [q('pXl'), q('pLg'), q('pMd'), q('pSm')].forEach(function (el) { el.setAttribute('d', haloD); });
    [q('eO'), q('eC')].forEach(function (el) { el.setAttribute('d', extraD); });
    [haloInner, extraInner].forEach(function (el) {
      el.style.transformOrigin = '0 0';
      el.style.willChange = 'transform';
      el.style.transition = 'transform 100ms linear';
    });
    [haloGroup, extraGroup].forEach(function (el) {
      el.style.willChange = 'opacity';
      el.style.transition = 'opacity 100ms linear';
    });
    fadeCircle.style.willChange = 'transform';
    return {
      svg: svg, haloGroup: haloGroup, haloInner: haloInner, extraGroup: extraGroup,
      extraInner: extraInner, fadeCircle: fadeCircle,
      w: w, h: h, r: r, perim: perimTable(w, h, r),
      currentIdx: 0, appearedAt: 0, opacity: 0, reloc: null, relocNext: -1,
      wanderS: 0, wanderTarget: 0, wanderFrames: 0,
      tintFrom: { r: 255, g: 255, b: 255 }, tintTarget: { r: 255, g: 255, b: 255 }, tint: null, tintHold: 0,
      lastHalo: '', lastExtra: ''
    };
  }

  var FADE_RATE = 0.00875, LO = 0.08, HI = 0.32, RELOC_DELTA = 0.05, MIN_DWELL = 3000;
  var PEAK_OP = 0.85, BASE_OP = 0.34, RELOC_FADE = 1500;
  var WANDER_RANGE = 15, WANDER_LERP = 0.0075, WANDER_RETARGET = 120;
  var HALO_OP_MUL = 0.8, EXTRA_INTENSITY = 3.51;
  var TINT_HOLD = 2000, TINT_FADE = 400;

  function updateGlow(h, inst, now) {
    var W = h.w, H = h.h, R = h.r, perim = h.perim;
    if (!perim.length) return;
    var halfWin = 2;
    var maxLum = -1, maxIdx = h.currentIdx, curLum = 0;
    for (var i = 0; i < perim.length; i++) {
      var lum = sampleLum(inst, perim[i].x, perim[i].y, halfWin);
      if (lum > maxLum) { maxLum = lum; maxIdx = i; }
      if (i === h.currentIdx) curLum = lum;
    }
    var dwell = h.appearedAt > 0 && now - h.appearedAt < MIN_DWELL;
    var targetOp = BASE_OP + (PEAK_OP - BASE_OP) * smoothstep(LO, HI, curLum);
    var rival = !dwell && maxLum - curLum > RELOC_DELTA;

    if (!h.reloc || h.reloc.done) {
      if (h.appearedAt === 0) {
        h.currentIdx = maxIdx; h.appearedAt = now;
        h.wanderS = 0; h.wanderTarget = 0; h.wanderFrames = 0;
        h.reloc = tween(0, targetOp, RELOC_FADE); tweenStart(h.reloc, now);
      } else if (h.reloc && h.reloc.done && h.reloc.to === 0) {
        h.currentIdx = h.relocNext; h.appearedAt = now;
        h.wanderS = 0; h.wanderTarget = 0; h.wanderFrames = 0;
        var np = perim[h.currentIdx];
        var nl = sampleLum(inst, np.x, np.y, halfWin);
        h.reloc = tween(0, BASE_OP + (PEAK_OP - BASE_OP) * smoothstep(LO, HI, nl), RELOC_FADE);
        tweenStart(h.reloc, now);
      } else if (rival) {
        h.relocNext = maxIdx;
        h.reloc = tween(h.opacity, 0, RELOC_FADE); tweenStart(h.reloc, now);
      } else {
        h.opacity += (targetOp - h.opacity) * FADE_RATE;
      }
    }
    if (h.reloc) h.opacity = tweenTick(h.reloc, now);
    h.opacity = Math.max(0, Math.min(1, h.opacity));

    var ratio = shapePerim(W, H, R) / rrPerim(REF_W, REF_H, REF_R);
    var wanderRange = WANDER_RANGE * ratio;
    if (h.wanderFrames++ >= WANDER_RETARGET) { h.wanderTarget = (Math.random() * 2 - 1) * wanderRange; h.wanderFrames = 0; }
    h.wanderS += (h.wanderTarget - h.wanderS) * WANDER_LERP;

    var arc = perim[h.currentIdx].arc + h.wanderS;
    var pt = sampleAtArc(arc, W, H, R, INSET, 0);
    var tangent = tangentAngleAtArc(arc, W, H, R, INSET);
    var rot = 'rotate(' + tangent.toFixed(4) + 'rad)';
    h.haloInner.style.transform = 'translate(' + pt.x.toFixed(3) + 'px,' + pt.y.toFixed(3) + 'px) ' + rot;
    var outPt = sampleAtArc(arc, W, H, R, INSET, 1.0 * ratio);
    h.extraInner.style.transform = 'translate(' + outPt.x.toFixed(3) + 'px,' + outPt.y.toFixed(3) + 'px) ' + rot;
    h.fadeCircle.style.transform = 'translate(' + outPt.x.toFixed(3) + 'px,' + outPt.y.toFixed(3) + 'px)';

    var samp = sampleRGB(inst, pt.x, pt.y, halfWin);
    if (!h.tint) {
      h.tintFrom = { r: samp.r, g: samp.g, b: samp.b };
      h.tintTarget = { r: samp.r, g: samp.g, b: samp.b };
      h.tint = tween(0, 1, TINT_FADE); tweenStart(h.tint, now);
      h.tintHold = now + TINT_HOLD;
    } else if (h.tint.done) {
      if (now >= h.tintHold) {
        h.tintFrom = { r: h.tintTarget.r, g: h.tintTarget.g, b: h.tintTarget.b };
        h.tintTarget = { r: samp.r, g: samp.g, b: samp.b };
        h.tint = tween(0, 1, TINT_FADE); tweenStart(h.tint, now);
        h.tintHold = now + TINT_HOLD;
      }
    }
    var ft = tweenTick(h.tint, now);
    var hR = h.tintFrom.r + (h.tintTarget.r - h.tintFrom.r) * ft;
    var hG = h.tintFrom.g + (h.tintTarget.g - h.tintFrom.g) * ft;
    var hB = h.tintFrom.b + (h.tintTarget.b - h.tintFrom.b) * ft;
    var peak = Math.max(hR, hG, hB) || 1;
    var tR = Math.round(255 * (hR / peak)), tG = Math.round(255 * (hG / peak)), tB = Math.round(255 * (hB / peak));
    var tinted = 'rgb(' + tR + ',' + tG + ',' + tB + ')';
    if (tinted !== h.lastHalo) { h.lastHalo = tinted; h.haloInner.style.stroke = tinted; }
    if (h.lastExtra !== '#ffffff') { h.lastExtra = '#ffffff'; h.extraInner.style.stroke = '#ffffff'; }

    h.haloGroup.style.opacity = (h.opacity * HALO_OP_MUL).toFixed(3);
    h.extraGroup.style.opacity = Math.min(1, h.opacity * EXTRA_INTENSITY).toFixed(3);
  }

  // ── per-button instance ──────────────────────────────────────────────────
  function copyToInstance(inst) {
    var dpr = inst.dpr, dw = inst.canvas.width, dh = inst.canvas.height;
    if (dw < 1 || dh < 1) return;
    var cw = GL.canvas.width, ch = GL.canvas.height;
    var srcW = (dw * (cw / (CANON_W * dpr))) / inst.shaderScale;
    var srcH = (dh * (ch / (CANON_H * dpr))) / inst.shaderScale;
    if (srcW > cw) srcW = cw;
    if (srcH > ch) srcH = ch;
    var sx = Math.max(0, (cw - srcW) / 2), sy = Math.max(0, (ch - srcH) / 2);
    inst.ctx.clearRect(0, 0, dw, dh);
    inst.ctx.drawImage(GL.canvas, sx, sy, srcW, srcH, 0, 0, dw, dh);
    // punch the interior so the button itself shows through
    var stroke = inst.ring * dpr;
    inst.ctx.save();
    inst.ctx.globalCompositeOperation = 'destination-out';
    inst.ctx.fillStyle = '#000';
    roundRectPath(inst.ctx, stroke, stroke, dw - 2 * stroke, dh - 2 * stroke, Math.max(0, (inst.radius - inst.ring) * dpr));
    inst.ctx.fill();
    inst.ctx.restore();
    inst.everCopied = true;
  }

  function resizeInstance(inst) {
    inst.dpr = window.devicePixelRatio || 1;
    var w = Math.max(1, Math.round(inst.cssW * inst.dpr));
    var h = Math.max(1, Math.round(inst.cssH * inst.dpr));
    if (inst.canvas.width !== w) inst.canvas.width = w;
    if (inst.canvas.height !== h) inst.canvas.height = h;
  }

  function tick(now) {
    if (!GL || GL.lost) { if (GL) GL.rafId = 0; return; }
    var anyWork = false;
    for (var i = 0; i < GL.instances.length; i++) {
      var it = GL.instances[i];
      if (it.visible && (!it.paused || !it.everCopied)) { anyWork = true; break; }
    }
    if (!anyWork) { GL.rafId = 0; return; }
    GL.rafId = requestAnimationFrame(tick);
    if (now - GL.lastFrame < FRAME_MS) return;
    GL.lastFrame = now;
    renderShared(now);
    for (var j = 0; j < GL.instances.length; j++) {
      var inst = GL.instances[j];
      if (!inst.visible) continue;
      if (inst.paused && inst.everCopied) continue;
      copyToInstance(inst);
      if (inst.glow && !inst.paused && GL.frameCount % GLOW_EVERY === 0) updateGlow(inst.glow, inst, now);
    }
  }

  function startLoop() {
    if (GL && GL.rafId === 0 && !GL.lost) GL.rafId = requestAnimationFrame(tick);
  }

  // ── attachment: a fixed layer that follows each button's box ─────────────
  var STYLE = '' +
    '.mr-layer{position:fixed;left:0;top:0;width:0;height:0;z-index:30;pointer-events:none}' +
    '.mr-host{position:absolute;left:0;top:0;pointer-events:none;will-change:transform}' +
    '.mr-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;border-radius:inherit;pointer-events:none}' +
    '.mr-glow{position:absolute;inset:0;pointer-events:none;z-index:3}' +
    '.mr-glow svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;opacity:.7}';

  function injectStyle() {
    if (document.getElementById('metal-ring-style')) return;
    var s = document.createElement('style');
    s.id = 'metal-ring-style';
    s.textContent = STYLE;
    document.head.appendChild(s);
  }

  var attached = [];

  function createInstance(btn) {
    if (!ensureGL()) return null;
    var layer = document.createElement('div');
    layer.className = 'mr-layer';
    var host = document.createElement('div');
    host.className = 'mr-host';
    var canvas = document.createElement('canvas');
    canvas.className = 'mr-canvas';
    var glowHost = document.createElement('div');
    glowHost.className = 'mr-glow';
    host.appendChild(canvas);
    host.appendChild(glowHost);
    layer.appendChild(host);
    document.body.appendChild(layer);

    var rect = btn.getBoundingClientRect();
    var w = Math.max(1, rect.width);
    var h = Math.max(1, rect.height);
    var radius = Math.min(w, h) / 2;
    host.style.width = w + 'px';
    host.style.height = h + 'px';
    host.style.borderRadius = radius + 'px';
    host.style.transform = 'translate3d(' + rect.left + 'px,' + rect.top + 'px,0)';

    var inst = {
      btn: btn, layer: layer, host: host, canvas: canvas, glowHost: glowHost,
      ctx: canvas.getContext('2d'),
      cssW: w, cssH: h, radius: radius, ring: RING_PX, shaderScale: SHADER_SCALE,
      visible: true, paused: false, everCopied: false, dpr: window.devicePixelRatio || 1,
      lastX: rect.left, lastY: rect.top, lastW: w, lastH: h, glow: null
    };
    resizeInstance(inst);
    inst.glow = GLOW_ON ? buildGlow(glowHost, w, h, radius) : null;
    GL.instances.push(inst);
    startLoop();
    return inst;
  }

  function updateGeometry(inst) {
    var r = inst.btn.getBoundingClientRect();
    var w = Math.max(1, r.width);
    var h = Math.max(1, r.height);
    var x = Math.round(r.left * 100) / 100;
    var y = Math.round(r.top * 100) / 100;
    if (x !== inst.lastX || y !== inst.lastY) {
      inst.lastX = x; inst.lastY = y;
      inst.host.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    }
    if (w !== inst.lastW || h !== inst.lastH) {
      inst.lastW = w; inst.lastH = h; inst.cssW = w; inst.cssH = h;
      var radius = Math.min(w, h) / 2;
      inst.radius = radius;
      inst.host.style.width = w + 'px';
      inst.host.style.height = h + 'px';
      inst.host.style.borderRadius = radius + 'px';
      resizeInstance(inst);
      inst.glowHost.innerHTML = '';
      inst.glow = GLOW_ON ? buildGlow(inst.glowHost, w, h, radius) : null;
    }
  }

  var geomRaf = 0;
  function geometryLoop() {
    geomRaf = 0;
    var live = false;
    for (var i = 0; i < attached.length; i++) {
      var inst = attached[i];
      if (!inst.btn.isConnected) { detach(inst); i--; continue; }
      if (!inst.visible) continue;
      updateGeometry(inst);
      live = true;
    }
    if (live) geomRaf = requestAnimationFrame(geometryLoop);
  }
  function kickGeometry() { if (!geomRaf) geomRaf = requestAnimationFrame(geometryLoop); }

  function detach(inst) {
    inst.visible = false;
    var i = attached.indexOf(inst);
    if (i !== -1) attached.splice(i, 1);
    var gi = GL ? GL.instances.indexOf(inst) : -1;
    if (gi !== -1) GL.instances.splice(gi, 1);
    if (inst.layer.parentNode) inst.layer.parentNode.removeChild(inst.layer);
  }

  function attach(btn) {
    if (btn.__metalRing) return;
    var inst = createInstance(btn);
    if (!inst) return;
    btn.__metalRing = true;
    attached.push(inst);

    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        inst.visible = entries[i].isIntersecting;
        inst.layer.style.display = inst.visible ? '' : 'none';
        if (inst.visible) { kickGeometry(); startLoop(); }
      }
    }, { rootMargin: '200px' });
    io.observe(btn);
    inst.io = io;

    kickGeometry();
  }

  function isCandidate(btn) {
    if (btn.type === 'submit') return false;
    if (btn.closest('[role="dialog"],[aria-modal="true"],dialog')) return false;
    if (!/(^|\s)rounded-full(\s|$)/.test(btn.className)) return false;
    var bg = getComputedStyle(btn).backgroundImage;
    if (bg && bg !== 'none' && bg.indexOf('gradient') !== -1) return true;
    return /contact|تواصل|اتصل/i.test(btn.textContent || '');
  }

  function findButtons() {
    var all = document.querySelectorAll('button');
    var out = [];
    for (var i = 0; i < all.length; i++) if (isCandidate(all[i])) out.push(all[i]);
    return out;
  }

  function boot() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var probe = document.createElement('canvas');
    var ok = false;
    try { ok = !!(probe.getContext('webgl') || probe.getContext('experimental-webgl')); } catch (e) { ok = false; }
    if (!ok) return;
    injectStyle();
    var btns = findButtons();
    if (!btns.length) return;
    for (var i = 0; i < btns.length; i++) attach(btns[i]);
    window.addEventListener('scroll', kickGeometry, { passive: true });
    window.addEventListener('resize', function () { for (var j = 0; j < attached.length; j++) kickGeometry(); }, { passive: true });
    document.addEventListener('visibilitychange', function () {
      if (!GL) return;
      if (document.hidden) { if (GL.rafId) { cancelAnimationFrame(GL.rafId); GL.rafId = 0; } }
      else startLoop();
    });
    window.__metalRing = { instances: attached, gl: function () { return GL; } };
  }

  function whenLoaded() {
    // Let the page finish its own entrance animations and settle before we
    // spend any main-thread time on decoration.
    var ric = window.requestIdleCallback || function (cb) { return setTimeout(cb, 300); };
    setTimeout(function () {
      ric(function () { boot(); }, { timeout: 1500 });
    }, 900);
  }

  if (document.readyState === 'complete') whenLoaded();
  else window.addEventListener('load', whenLoaded, { once: true });
})();

/* ============================================================
   motion.js — one place for every spring in the app
   Physics-based, interruptible, Reduce-Motion aware.
   ============================================================ */
(function (w) {
  'use strict';

  /* Shared spring settings. Quick, almost no bounce, except `pop`. */
  var SPRINGS = {
    sheet: { stiffness: 330, damping: 34, mass: 1 },   /* open / close the bottom sheet */
    snap:  { stiffness: 420, damping: 30, mass: 1 },   /* sheet snapping back into place */
    press: { stiffness: 900, damping: 42, mass: 1 },   /* card / button press-down */
    chip:  { stiffness: 620, damping: 38, mass: 1 },   /* chip + tab selection */
    pop:   { stiffness: 480, damping: 17, mass: 1 }    /* the one playful moment: picking a design */
  };

  var mq = w.matchMedia ? w.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!(mq && mq.matches); }

  /**
   * Animate a number from -> to with a spring.
   * Interruptible: call the returned handle's .stop() and start again from the
   * current value and velocity — the new spring takes over smoothly.
   */
  function springTo(opts) {
    var from = opts.from, to = opts.to, v0 = opts.velocity || 0;
    var cfg = opts.spring || SPRINGS.sheet;
    var onUpdate = opts.onUpdate || function () {};
    var onDone = opts.onDone;

    if (reduced() || !w.requestAnimationFrame) {      /* Respect Reduce Motion: land instantly */
      onUpdate(to);
      if (onDone) onDone();
      return { stop: function () {} };
    }

    var k = cfg.stiffness, c = cfg.damping, m = cfg.mass;
    var x = from, v = v0, last = performance.now(), raf = 0, stopped = false;

    function step(now) {
      if (stopped) return;
      var dt = Math.min((now - last) / 1000, 1 / 20);
      last = now;
      var n = Math.max(1, Math.ceil(dt / (1 / 240)));   /* substep for stability */
      var h = dt / n;
      for (var i = 0; i < n; i++) {
        var a = (-k * (x - to) - c * v) / m;
        v += a * h;
        x += v * h;
      }
      if (Math.abs(x - to) < 0.08 && Math.abs(v) < 0.08) {
        onUpdate(to);
        if (onDone) onDone();
        return;
      }
      onUpdate(x);
      raf = w.requestAnimationFrame(step);
    }
    raf = w.requestAnimationFrame(step);

    return {
      stop: function () { stopped = true; cancelAnimationFrame(raf); }
    };
  }

  /* A plain fade stays a fade — used only where motion would be noise. */
  function fade(el, to, ms) {
    if (!el) return;
    el.style.transition = 'opacity ' + (reduced() ? 0 : (ms || 180)) + 'ms linear';
    el.style.opacity = String(to);
  }

  w.MOTION = { SPRINGS: SPRINGS, springTo: springTo, reduced: reduced, fade: fade };
})(window);

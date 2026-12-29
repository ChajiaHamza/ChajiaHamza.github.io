/* ============================================================
   haptics.js — the only place haptics are fired, with an on/off setting
   Android: navigator.vibrate. iPhone browsers: not available — we say so,
   we never fake it.
   ============================================================ */
(function (w, d) {
  'use strict';

  var KEY = 'hzm.designs.haptics.v1';

  var PATTERNS = {
    light:   [10],          /* toggle, tab, picking an item, a sheet snapping */
    success: [12, 60, 18],  /* only after something really completed */
    warn:    [26, 40, 26]   /* a failed action, or before a destructive one */
  };

  var supported = typeof w.navigator !== 'undefined' && typeof w.navigator.vibrate === 'function';

  /* iPhone/iPad browsers (Safari, Chrome on iOS, Firefox on iOS) never expose vibrate. */
  var isIOS = /iPad|iPhone|iPod/.test(w.navigator.userAgent || '') ||
              (w.navigator.platform === 'MacIntel' && w.navigator.maxTouchPoints > 1);
  var blockedOnIOS = isIOS && !supported;

  var enabled = true;
  try {
    var raw = w.localStorage.getItem(KEY);
    if (raw === '0') enabled = false;
    if (raw === '1') enabled = true;
  } catch (e) { /* private mode: keep the default */ }

  function fire(kind) {
    if (!enabled || !supported) return false;
    var pattern = PATTERNS[kind] || PATTERNS.light;
    try { w.navigator.vibrate(pattern); } catch (e) { return false; }
    return true;
  }

  function setEnabled(on) {
    enabled = !!on;
    try { w.localStorage.setItem(KEY, enabled ? '1' : '0'); } catch (e) {}
  }

  w.HAPTICS = {
    fire: fire,
    enabled: function () { return enabled; },
    setEnabled: setEnabled,
    supported: supported,
    blockedOnIOS: blockedOnIOS,
    isIOS: isIOS
  };
})(window, document);

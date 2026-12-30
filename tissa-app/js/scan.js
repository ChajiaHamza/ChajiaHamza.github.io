/* قراءة رمز QR من الكاميرا.
 * - BarcodeDetector (Chrome على أندرويد) إن كان متوفراً.
 * - وإلا jsQR المرافق داخل المشروع.
 */
(function (global) {
  'use strict';

  var stream = null;
  var video = null;
  var canvas = null;
  var ctx = null;
  var running = false;
  var detector = null;
  var frameTimer = null;

  function stopStream() {
    if (stream) {
      stream.getTracks().forEach(function (track) { try { track.stop(); } catch (e) {} });
      stream = null;
    }
  }

  function stop() {
    running = false;
    if (frameTimer) { clearTimeout(frameTimer); frameTimer = null; }
    if (video) {
      try { video.pause(); } catch (e) {}
      try { video.srcObject = null; } catch (e) {}
    }
    stopStream();
  }

  function makeDetector() {
    if (!('BarcodeDetector' in global)) return Promise.resolve(null);
    var BD = global.BarcodeDetector;
    if (typeof BD.getSupportedFormats !== 'function') {
      try { return Promise.resolve(new BD({ formats: ['qr_code'] })); } catch (e) { return Promise.resolve(null); }
    }
    return BD.getSupportedFormats().then(function (formats) {
      if (!formats || formats.indexOf('qr_code') === -1) return null;
      try { return new BD({ formats: ['qr_code'] }); } catch (e) { return null; }
    }).catch(function () { return null; });
  }

  function describeError(err) {
    var name = err && err.name ? err.name : '';
    if (name === 'NotAllowedError' || name === 'SecurityError') {
      return 'لم يُسمح بالوصول إلى الكاميرا. افتح إعدادات المتصفح واسمح للكاميرا لهذا الموقع، ثم أعد المحاولة.';
    }
    if (name === 'NotFoundError' || name === 'OverconstrainedError') {
      return 'لم أجد كاميرا على هذا الجهاز. استعمل «البيع بدون مسح».';
    }
    if (name === 'NotReadableError') {
      return 'الكاميرا مستعملة في تطبيق آخر. أغلق التطبيق الآخر وأعد المحاولة.';
    }
    if (!global.isSecureContext) {
      return 'الكاميرا تحتاج اتصالاً آمناً (https). افتح الموقع على العنوان الكامل.';
    }
    return 'تعذّر تشغيل الكاميرا. استعمل «البيع بدون مسح».';
  }

  function start(options) {
    var opts = options || {};
    video = opts.video;
    var onCode = opts.onCode;
    var onStatus = opts.onStatus || function () {};
    var onError = opts.onError || function () {};

    stop();
    running = true;

    if (!global.isSecureContext) {
      onError('الكاميرا تحتاج اتصالاً آمناً (https). استعمل «البيع بدون مسح».');
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      onError('هذا المتصفح لا يدعم فتح الكاميرا من الصفحة. استعمل «البيع بدون مسح».');
      return;
    }

    canvas = document.createElement('canvas');
    ctx = canvas.getContext('2d', { willReadFrequently: true });

    navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      }
    }).then(function (mediaStream) {
      if (!running) { mediaStream.getTracks().forEach(function (t) { t.stop(); }); return; }
      stream = mediaStream;
      video.setAttribute('playsinline', '');
      video.muted = true;
      video.srcObject = mediaStream;
      return video.play().catch(function () {});
    }).then(function () {
      return makeDetector();
    }).then(function (d) {
      detector = d;
      onStatus(detector ? 'وجّه الكاميرا نحو الملصق' : 'وجّه الكاميرا نحو الملصق');
      tick(onCode, onStatus);
    }).catch(function (err) {
      running = false;
      stopStream();
      onError(describeError(err));
    });
  }

  function tick(onCode, onStatus) {
    if (!running) return;
    var delay = 220;

    function next() {
      if (!running) return;
      frameTimer = setTimeout(function () { tick(onCode, onStatus); }, delay);
    }

    if (!video || video.readyState < 2 || !video.videoWidth) {
      next();
      return;
    }

    if (detector) {
      detector.detect(video).then(function (codes) {
        if (codes && codes.length && codes[0].rawValue) {
          if (running) { running = false; onCode(String(codes[0].rawValue)); }
          return;
        }
        next();
      }).catch(function () {
        detector = null; // تراجع إلى jsQR
        next();
      });
      return;
    }

    if (!global.jsQR) { next(); return; }

    var w = video.videoWidth;
    var h = video.videoHeight;
    var scale = Math.min(1, 720 / Math.max(w, h));
    var cw = Math.round(w * scale);
    var ch = Math.round(h * scale);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    ctx.drawImage(video, 0, 0, cw, ch);
    var image;
    try {
      image = ctx.getImageData(0, 0, cw, ch);
    } catch (e) {
      next();
      return;
    }
    var found = global.jsQR(image.data, cw, ch, { inversionAttempts: 'dontInvert' });
    if (found && found.data) {
      if (running) { running = false; onCode(String(found.data)); }
      return;
    }
    next();
  }

  global.TissaScan = {
    start: start,
    stop: stop,
    describeError: describeError
  };
})(window);

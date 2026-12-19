(function () {
  'use strict';

  var WA_NUMBER = '212662841113';
  var PRODUCTS = {
    n105:      { name: 'نوكيا 105',                   img: 'images/nokia-105-560.jpg' },
    n1202:     { name: 'نوكيا 1202',                  img: 'images/nokia-1202-560.jpg' },
    n1280:     { name: 'نوكيا 1280',                  img: 'images/nokia-1280-560.jpg' },
    itel:      { name: 'itel it2163',                 img: 'images/itel-it2163-560.jpg' },
    cableL:    { name: 'كابل USB-C إلى Lightning',     img: 'images/cable-lightning-560.jpg' },
    cableC:    { name: 'كابل USB-C إلى USB-C',         img: 'images/cable-usbc-560.jpg' },
    charger25: { name: 'شاحن USB-C 25 واط',            img: 'images/charger-25w-560.jpg' },
    watch:     { name: 'ساعة Z16 Pro',                img: 'images/watch-z16pro-560.jpg' }
  };

  var cart = {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function read(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  cart = read('et-cart', {});
  if (typeof cart !== 'object' || !cart) cart = {};

  function qtyTotal() {
    return Object.keys(cart).reduce(function (n, k) { return n + (cart[k] || 0); }, 0);
  }
  function countLabel(n) {
    if (n === 1) return 'منتج واحد';
    if (n === 2) return 'منتجان';
    return n + ' منتجات';
  }

  /* ---------- toast ---------- */
  var toastEl = $('#toast');
  var toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.firstElementChild.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  /* ---------- add buttons ---------- */
  var ADD_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg> زيد';
  var ON_SVG  = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M4 12.5 9 17.5 20 6.5"/></svg> مضاف';

  function syncButtons() {
    $$('[data-add]').forEach(function (b) {
      var id = b.getAttribute('data-add');
      var on = (cart[id] || 0) > 0;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.innerHTML = on ? ON_SVG : ADD_SVG;
    });
  }

  function syncBar() {
    var n = qtyTotal();
    var badge = $('#cartCount');
    if (badge) { badge.textContent = n; badge.classList.toggle('on', n > 0); }
    var bar = $('#orderbar');
    var barN = $('#orderbarN');
    if (bar) bar.classList.toggle('show', n > 0);
    if (barN) barN.textContent = countLabel(n);
  }

  document.addEventListener('click', function (e) {
    var add = e.target.closest('[data-add]');
    if (add) {
      var id = add.getAttribute('data-add');
      if (!PRODUCTS[id]) return;
      cart[id] = (cart[id] || 0) + 1;
      write('et-cart', cart);
      syncButtons(); syncBar(); renderList();
      toast(PRODUCTS[id].name + ' تزاد فالطلب');
      return;
    }
    if (e.target.closest('[data-open-order]')) { openSheet(); return; }
    if (e.target.closest('[data-close]')) { closeSheet(); return; }
    var act = e.target.closest('[data-act]');
    if (act) {
      var pid = act.getAttribute('data-id');
      var kind = act.getAttribute('data-act');
      if (kind === 'plus') cart[pid] = (cart[pid] || 0) + 1;
      if (kind === 'minus') { cart[pid] = (cart[pid] || 0) - 1; if (cart[pid] <= 0) delete cart[pid]; }
      if (kind === 'del') delete cart[pid];
      write('et-cart', cart);
      syncButtons(); syncBar(); renderList();
    }
  });

  /* ---------- order list ---------- */
  var olist = $('#olist');
  function renderList() {
    if (!olist) return;
    var ids = Object.keys(cart).filter(function (k) { return PRODUCTS[k] && cart[k] > 0; });
    olist.innerHTML = '';
    if (!ids.length) {
      var li = document.createElement('li');
      li.className = 'empty';
      li.textContent = 'مازال ما زدتي حتى منتج. سد هاد النافذة واختار من الأقسام.';
      olist.appendChild(li);
      return;
    }
    ids.forEach(function (id) {
      var p = PRODUCTS[id];
      var li = document.createElement('li');
      li.className = 'orow';

      var img = document.createElement('img');
      img.src = p.img; img.alt = ''; img.loading = 'lazy';

      var t = document.createElement('div');
      t.className = 'orow-t';
      var b = document.createElement('b'); b.textContent = p.name;
      var s = document.createElement('span'); s.textContent = 'الثمن كيتأكد فواتساب';
      t.appendChild(b); t.appendChild(s);

      var q = document.createElement('div');
      q.className = 'qty';
      var minus = document.createElement('button');
      minus.type = 'button'; minus.textContent = '−';
      minus.setAttribute('data-act', 'minus'); minus.setAttribute('data-id', id);
      minus.setAttribute('aria-label', 'نقص');
      var num = document.createElement('span'); num.textContent = cart[id];
      var plus = document.createElement('button');
      plus.type = 'button'; plus.textContent = '+';
      plus.setAttribute('data-act', 'plus'); plus.setAttribute('data-id', id);
      plus.setAttribute('aria-label', 'زيد');
      q.appendChild(minus); q.appendChild(num); q.appendChild(plus);

      li.appendChild(img); li.appendChild(t); li.appendChild(q);
      olist.appendChild(li);
    });
  }

  /* ---------- sheet ---------- */
  var sheet = $('#orderSheet');
  function openSheet() {
    if (!sheet) return;
    renderList();
    if (typeof sheet.showModal === 'function') {
      if (!sheet.open) sheet.showModal();
    } else {
      sheet.setAttribute('open', '');
    }
    document.body.classList.add('locked');
  }
  function closeSheet() {
    if (!sheet) return;
    if (typeof sheet.close === 'function') sheet.close();
    else sheet.removeAttribute('open');
    document.body.classList.remove('locked');
  }
  if (sheet) {
    sheet.addEventListener('close', function () { document.body.classList.remove('locked'); });
    sheet.addEventListener('click', function (e) {
      if (e.target === sheet) closeSheet();
    });
  }

  /* ---------- form ---------- */
  var form = $('#orderForm');
  var FIELDS = [
    { wrap: '#f-name',  input: '#i-name',  key: 'name',
      ok: function (v) { return v.trim().length >= 2; } },
    { wrap: '#f-phone', input: '#i-phone', key: 'phone',
      ok: function (v) { var c = v.replace(/[^\d+]/g, ''); return /^(?:\+?212|0)[5-7]\d{8}$/.test(c); } },
    { wrap: '#f-addr',  input: '#i-addr',  key: 'addr',
      ok: function (v) { return v.trim().length >= 4; } }
  ];

  var saved = read('et-contact', {});
  FIELDS.forEach(function (f) {
    var el = $(f.input);
    if (el && saved[f.key]) el.value = saved[f.key];
    if (el) el.addEventListener('input', function () {
      var w = $(f.wrap);
      if (w && f.ok(el.value)) w.classList.remove('bad');
    });
  });

  function buildMessage(v) {
    var ids = Object.keys(cart).filter(function (k) { return PRODUCTS[k] && cart[k] > 0; });
    var lines = ['السلام عليكم، بغيت نطلب من إلكترو تيسة:', ''];
    if (ids.length) {
      ids.forEach(function (id) { lines.push('• ' + PRODUCTS[id].name + ' × ' + cart[id]); });
    } else {
      lines.push('• بغيت نستفسر على المنتجات اللي عندكم');
    }
    lines.push('');
    lines.push('الاسم: ' + v.name.trim());
    lines.push('الهاتف: ' + v.phone.trim());
    lines.push('العنوان: ' + v.addr.trim());
    if (v.note && v.note.trim()) { lines.push('ملاحظة: ' + v.note.trim()); }
    lines.push('');
    lines.push('— الطلب جا من الموقع (نموذج تجريبي)');
    return lines.join('\n');
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var values = {};
      var firstBad = null;
      FIELDS.forEach(function (f) {
        var el = $(f.input);
        var val = el ? el.value : '';
        values[f.key] = val;
        var good = f.ok(val);
        var w = $(f.wrap);
        if (w) w.classList.toggle('bad', !good);
        if (!good && !firstBad) firstBad = el;
      });
      if (firstBad) {
        firstBad.focus();
        toast('كمّل المعلومات الناقصة');
        return;
      }
      values.note = $('#i-note') ? $('#i-note').value : '';
      write('et-contact', { name: values.name, phone: values.phone, addr: values.addr });

      var msg = buildMessage(values);
      var url = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(msg);
      var win = null;
      try { win = window.open(url, '_blank', 'noopener'); } catch (err) { win = null; }
      if (!win) window.location.href = url;
      toast('تحوّل على واتساب — كمّل الإرسال تما');
    });
  }

  /* ---------- reveal ---------- */
  var items = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  syncButtons();
  syncBar();
  renderList();
})();

/* إلكترو تيسة — سلة + طلب على واتساب */
(function () {
  'use strict';

  var WA_NUMBER = '212662841113';
  var FREE_OVER = 300;

  var PRODUCTS = {
    n105:   { name: 'نوكيا 105',                price: 199, img: 'images/nokia-105-560.jpg' },
    n1202:  { name: 'نوكيا 1202',               price: 179, img: 'images/nokia-1202-560.jpg' },
    n1280:  { name: 'نوكيا 1280',               price: 249, img: 'images/nokia-1280-560.jpg' },
    itel:   { name: 'itel it2163',              price: 189, img: 'images/itel-it2163-560.jpg' },
    cableL: { name: 'كابل USB-C إلى Lightning', price: 79,  img: 'images/cable-lightning-560.jpg' },
    cableC: { name: 'كابل USB-C إلى USB-C',     price: 79,  img: 'images/cable-usbc-560.jpg' },
    chg25:  { name: 'شاحن USB-C 25 واط',        price: 149, img: 'images/charger-25w-560.jpg' },
    watch:  { name: 'ساعة Z16 Pro الذكية',      price: 299, img: 'images/watch-z16pro-560.jpg' }
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function read(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v || fallback; } catch (e) { return fallback; }
  }
  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }
  function money(n) { return n + ' د.م'; }

  var cart = read('et-cart', {});
  Object.keys(cart).forEach(function (k) { if (!PRODUCTS[k]) delete cart[k]; });

  var countEl = $('#cartCount'), barEl = $('#bar'), barN = $('#barN'), barTotal = $('#barTotal');
  var listEl = $('#cartList'), emptyEl = $('#cartEmpty'), sumEl = $('#cartSum');
  var subEl = $('#subTotal'), grandEl = $('#grandTotal'), freeEl = $('#freeNote');
  var delivEl = $('#delivVal');
  if (!delivEl) {
    var dl = document.querySelector('#cartSum .cart-line b.muted');
    if (dl) { dl.id = 'delivVal'; delivEl = dl; }
  }
  var form = $('#orderForm'), cartEl = $('#cart'), scrim = $('#scrim');
  var toastEl = $('#toast'), toastTimer = null;

  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2400);
  }

  function count() {
    var n = 0;
    Object.keys(cart).forEach(function (k) { n += cart[k]; });
    return n;
  }
  function subtotal() {
    var t = 0;
    Object.keys(cart).forEach(function (k) { t += PRODUCTS[k].price * cart[k]; });
    return t;
  }

  function sync() {
    var n = count(), total = subtotal();

    if (countEl) {
      countEl.textContent = n;
      countEl.classList.toggle('is-empty', n === 0);
    }
    if (barEl) {
      barEl.classList.toggle('show', n > 0);
      if (barN) barN.textContent = n;
      if (barTotal) barTotal.textContent = money(total);
    }

    $$('[data-add]').forEach(function (btn) {
      var id = btn.getAttribute('data-add');
      var inCart = !!cart[id];
      btn.classList.toggle('is-in', inCart);
      btn.textContent = inCart ? 'فالسلة ✓' : 'زيد للسلة';
    });

    render();
  }

  function render() {
    if (!listEl) return;
    listEl.innerHTML = '';
    var keys = Object.keys(cart);

    if (emptyEl) emptyEl.hidden = keys.length > 0;
    if (sumEl) sumEl.hidden = keys.length === 0;
    if (form) form.hidden = keys.length === 0;

    keys.forEach(function (id) {
      var p = PRODUCTS[id], q = cart[id];
      var li = document.createElement('li');
      li.className = 'cart-item';
      li.innerHTML =
        '<img src="' + p.img + '" alt="' + p.name + '" width="56" height="56">' +
        '<div class="ci-mid"><div class="ci-name">' + p.name + '</div>' +
        '<div class="ci-price">' + money(p.price) + '</div></div>' +
        '<div class="ci-end">' +
          '<div class="qty">' +
            '<button type="button" data-act="minus" data-id="' + id + '" aria-label="نقص">−</button>' +
            '<span>' + q + '</span>' +
            '<button type="button" data-act="plus" data-id="' + id + '" aria-label="زيد">+</button>' +
          '</div>' +
          '<span class="ci-line">' + money(p.price * q) + '</span>' +
        '</div>';
      listEl.appendChild(li);
    });

    if (subEl) subEl.textContent = money(subtotal());
    if (grandEl) grandEl.textContent = money(subtotal());
    if (delivEl) {
      if (count() > 0 && subtotal() >= FREE_OVER) {
        delivEl.textContent = 'مجاني';
        delivEl.classList.remove('muted');
      } else {
        delivEl.textContent = 'كيتأكد فـ واتساب';
        delivEl.classList.add('muted');
      }
    }
    if (freeEl) {
      var rest = FREE_OVER - subtotal();
      if (rest > 0 && count() > 0) {
        freeEl.hidden = false;
        freeEl.innerHTML = 'زيد <b>' + rest + ' د.م</b> وتوصيل مجاني فـ تيسة.';
      } else if (count() > 0) {
        freeEl.hidden = false;
        freeEl.innerHTML = 'التوصيل مجاني فـ تيسة والضواحي.';
      } else {
        freeEl.hidden = true;
      }
    }
  }

  /* ---------- open / close ---------- */
  function openCart() {
    if (!cartEl) return;
    cartEl.classList.add('open');
    cartEl.setAttribute('aria-hidden', 'false');
    if (scrim) scrim.hidden = false;
    document.body.classList.add('locked');
  }
  function closeCart() {
    if (!cartEl) return;
    cartEl.classList.remove('open');
    cartEl.setAttribute('aria-hidden', 'true');
    if (scrim) scrim.hidden = true;
    document.body.classList.remove('locked');
  }

  document.addEventListener('click', function (e) {
    var add = e.target.closest('[data-add]');
    if (add) {
      var id = add.getAttribute('data-add');
      if (!PRODUCTS[id]) return;
      cart[id] = (cart[id] || 0) + 1;
      write('et-cart', cart);
      sync();
      toast(PRODUCTS[id].name + ' تزادت فالسلة');
      return;
    }
    if (e.target.closest('[data-open-cart]')) { openCart(); return; }
    if (e.target.closest('[data-close-cart]')) { closeCart(); return; }
    var act = e.target.closest('[data-act]');
    if (act) {
      var pid = act.getAttribute('data-id');
      var kind = act.getAttribute('data-act');
      if (kind === 'plus') cart[pid] = (cart[pid] || 0) + 1;
      if (kind === 'minus') { cart[pid] = (cart[pid] || 0) - 1; if (cart[pid] <= 0) delete cart[pid]; }
      write('et-cart', cart);
      sync();
    }
  });

  if (scrim) scrim.addEventListener('click', closeCart);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeCart();
  });

  /* ---------- sort ---------- */
  var sortSel = $('#sortSel');
  if (sortSel) {
    sortSel.addEventListener('change', function () {
      var mode = sortSel.value;
      $$('[data-grid]').forEach(function (grid) {
        var cards = $$('.p-card', grid);
        cards.sort(function (a, b) {
          var pa = Number(a.getAttribute('data-price')), pb = Number(b.getAttribute('data-price'));
          if (mode === 'cheap') return pa - pb;
          if (mode === 'expensive') return pb - pa;
          return 0;
        });
        cards.forEach(function (c) { grid.appendChild(c); });
      });
      if (mode !== 'default') toast('ترتّب حسب: ' + (mode === 'cheap' ? 'الأرخص' : 'الأغلى'));
    });
  }

  /* ---------- chips active state ---------- */
  $$('.chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      $$('.chip').forEach(function (c) { c.classList.remove('is-on'); });
      chip.classList.add('is-on');
    });
  });

  /* ---------- checkout ---------- */
  var FIELDS = [
    { input: '#i-name',  wrap: '#f-name',  key: 'name',  ok: function (v) { return v.trim().length >= 2; } },
    { input: '#i-phone', wrap: '#f-phone', key: 'phone', ok: function (v) { return /^0[5-7]\d{8}$/.test(v.replace(/[\s\-]/g, '')); } },
    { input: '#i-addr',  wrap: '#f-addr',  key: 'addr',  ok: function (v) { return v.trim().length >= 4; } }
  ];

  FIELDS.forEach(function (f) {
    var el = $(f.input);
    if (el) el.addEventListener('input', function () {
      var w = $(f.wrap);
      if (w && w.classList.contains('bad') && f.ok(el.value)) w.classList.remove('bad');
    });
  });

  function buildMessage(v) {
    var lines = ['السلام عليكم، بغيت نطلب من إلكترو تيسة:', ''];
    Object.keys(cart).forEach(function (id) {
      var p = PRODUCTS[id], q = cart[id];
      lines.push('• ' + p.name + ' × ' + q + ' — ' + money(p.price * q));
    });
    lines.push('');
    lines.push('المجموع الفرعي: ' + money(subtotal()));
    lines.push('التوصيل: ' + (subtotal() >= FREE_OVER ? 'مجاني (تيسة والضواحي)' : 'كيتأكد فـ واتساب'));
    lines.push('المجموع: ' + money(subtotal()));
    lines.push('');
    lines.push('الاسم: ' + v.name);
    lines.push('الهاتف: ' + v.phone);
    lines.push('العنوان: ' + v.addr);
    if (v.note) lines.push('ملاحظة: ' + v.note);
    lines.push('');
    lines.push('— الطلب جا من الموقع (نموذج تجريبي)');
    return lines.join('\n');
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!count()) { toast('السلة خاوية'); return; }

      var values = {}, firstBad = null;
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
      values.note = $('#i-note') ? $('#i-note').value.trim() : '';
      write('et-contact', { name: values.name, phone: values.phone, addr: values.addr });

      var url = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(buildMessage(values));
      var win = null;
      try { win = window.open(url, '_blank', 'noopener'); } catch (err) { win = null; }
      if (!win) window.location.href = url;
      toast('تحوّل على واتساب — كمّل الإرسال تما');
    });
  }

  /* ---------- prefill ---------- */
  var saved = read('et-contact', null);
  if (saved) {
    if ($('#i-name') && saved.name) $('#i-name').value = saved.name;
    if ($('#i-phone') && saved.phone) $('#i-phone').value = saved.phone;
    if ($('#i-addr') && saved.addr) $('#i-addr').value = saved.addr;
  }

  sync();
})();

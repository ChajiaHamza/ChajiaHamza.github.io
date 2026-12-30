/* واجهة التطبيق */
(function () {
  'use strict';

  var db = window.TissaDb;
  var state = {
    products: [],
    sales: [],
    view: 'stock',
    query: '',
    editingId: null,
    sale: null,
    labelProduct: null
  };

  var el = {};
  var toastTimer = null;
  var scanRetryTimer = null;

  /* ---------- أدوات ---------- */

  function $(id) { return document.getElementById(id); }

  function node(tag, className, text) {
    var n = document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }

  function fmtNum(value) {
    var v = Math.round((Number(value) || 0) * 100) / 100;
    var neg = v < 0;
    v = Math.abs(v);
    var whole = Math.floor(v);
    var frac = Math.round((v - whole) * 100);
    var out = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    if (frac) out += '.' + (frac < 10 ? '0' + frac : String(frac));
    return (neg ? '-' : '') + out;
  }

  function money(value) { return fmtNum(value) + ' د.م.'; }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function fmtTime(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var now = new Date();
    var hm = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    var day = function (x) { return x.getFullYear() + '-' + x.getMonth() + '-' + x.getDate(); };
    if (day(d) === day(now)) return 'اليوم ' + hm;
    var yesterday = new Date(now.getTime() - 86400000);
    if (day(d) === day(yesterday)) return 'أمس ' + hm;
    return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear() + ' · ' + hm;
  }

  function toast(message) {
    el.toast.textContent = message;
    el.toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.hidden = true; }, 3200);
  }

  function qrSvg(text, cellSize) {
    var qr = window.qrcode(0, 'M');
    qr.addData(String(text));
    qr.make();
    return qr.createSvgTag({ cellSize: cellSize || 4, margin: 3, scalable: true });
  }

  /* ---------- تحميل البيانات ---------- */

  function refresh() {
    return Promise.all([db.listProducts(), db.listSales()]).then(function (res) {
      state.products = res[0];
      state.sales = res[1];
      renderAll();
    }).catch(function (err) {
      toast('تعذّر تحميل البيانات: ' + (err && err.message ? err.message : 'خطأ غير معروف'));
    });
  }

  function renderAll() {
    renderStock();
    renderSell();
    renderArchive();
  }

  /* ---------- البضاعة ---------- */

  function renderStock() {
    var q = state.query.trim().toLowerCase();
    var items = state.products.filter(function (p) {
      if (!q) return true;
      return p.name.toLowerCase().indexOf(q) !== -1 || p.code.toLowerCase().indexOf(q) !== -1;
    });

    var totalPieces = state.products.reduce(function (s, p) { return s + p.qty; }, 0);
    var totalValue = state.products.reduce(function (s, p) { return s + p.qty * p.price; }, 0);

    el.stockStats.textContent = '';
    el.stockStats.appendChild(stat('عدد السلع', fmtNum(state.products.length)));
    el.stockStats.appendChild(stat('مجموع القطع', fmtNum(totalPieces)));
    el.stockStats.appendChild(stat('قيمة المخزون', fmtNum(totalValue), 'د.م.'));

    el.stockList.textContent = '';
    items.forEach(function (p) { el.stockList.appendChild(productCard(p)); });

    el.stockEmpty.hidden = state.products.length > 0;
    if (state.products.length && !items.length) {
      el.stockEmpty.hidden = false;
      el.stockEmpty.textContent = 'لا توجد سلعة تطابق «' + state.query + '».';
    } else if (state.products.length) {
      el.stockEmpty.hidden = true;
    } else {
      el.stockEmpty.textContent = 'لا توجد سلع بعد. أضف أول سلعة لتحصل على رمز QR خاص بها.';
    }
  }

  function stat(label, value, unit) {
    var box = node('div', 'stat');
    box.appendChild(node('span', 'stat-label', label));
    var v = node('span', 'stat-value', value);
    if (unit) {
      v.appendChild(document.createTextNode(' '));
      v.appendChild(node('small', null, unit));
    }
    box.appendChild(v);
    return box;
  }

  function qtyBadge(qty) {
    var cls = 'qty-badge';
    if (qty <= 0) cls += ' is-out';
    else if (qty <= 3) cls += ' is-low';
    var b = node('div', cls, fmtNum(qty));
    b.appendChild(node('span', null, qty <= 0 ? 'نفدت' : 'متوفر'));
    return b;
  }

  function productCard(p) {
    var li = node('li', 'card product');
    var main = node('div');
    main.appendChild(node('div', 'product-name', p.name));
    var meta = node('div', 'product-meta');
    meta.appendChild(node('span', 'price', money(p.price)));
    meta.appendChild(node('span', 'code', p.code));
    main.appendChild(meta);
    li.appendChild(main);
    li.appendChild(qtyBadge(p.qty));

    var actions = node('div', 'product-actions');
    var sell = node('button', 'btn btn-secondary', 'بيع');
    sell.type = 'button';
    sell.dataset.act = 'sell';
    sell.dataset.id = p.id;
    var edit = node('button', 'btn', 'تعديل');
    edit.type = 'button';
    edit.dataset.act = 'edit';
    edit.dataset.id = p.id;
    var label = node('button', 'btn', 'الملصق');
    label.type = 'button';
    label.dataset.act = 'label';
    label.dataset.id = p.id;
    actions.appendChild(sell);
    actions.appendChild(edit);
    actions.appendChild(label);
    li.appendChild(actions);
    return li;
  }

  /* ---------- البيع ---------- */

  function renderSell() {
    el.sellList.textContent = '';
    state.products.forEach(function (p) {
      var li = node('li', 'card');
      var row = node('div', 'sell-row');
      var info = node('div', 'sell-info');
      info.appendChild(node('div', 'sell-name', p.name));
      info.appendChild(node('div', 'sell-sub', money(p.price) + ' · المتوفر ' + fmtNum(p.qty)));
      row.appendChild(info);
      var btn = node('button', 'btn btn-secondary', p.qty > 0 ? 'بيع' : 'نفدت');
      btn.type = 'button';
      btn.dataset.act = 'sell';
      btn.dataset.id = p.id;
      if (p.qty <= 0) btn.disabled = true;
      row.appendChild(btn);
      li.appendChild(row);
      el.sellList.appendChild(li);
    });
    el.sellEmpty.hidden = state.products.length > 0;
  }

  /* ---------- الأرشيف ---------- */

  function renderArchive() {
    var total = state.sales.reduce(function (s, x) { return s + x.total; }, 0);
    var pieces = state.sales.reduce(function (s, x) { return s + x.qty; }, 0);

    el.archiveStats.textContent = '';
    el.archiveStats.appendChild(stat('مجموع المبيعات', fmtNum(total), 'د.م.'));
    el.archiveStats.appendChild(stat('عدد المبيعات', fmtNum(state.sales.length)));
    el.archiveStats.appendChild(stat('القطع المباعة', fmtNum(pieces)));

    el.salesList.textContent = '';
    state.sales.forEach(function (s) {
      var li = node('li', 'card sale');
      li.appendChild(node('div', 'sale-name', s.name));
      li.appendChild(node('div', 'sale-amount', money(s.total)));
      li.appendChild(node('div', 'sale-sub', fmtNum(s.qty) + ' × ' + money(s.unitPrice) + (s.source === 'scan' ? ' · بالمسح' : ' · يدوياً')));
      li.appendChild(node('div', 'sale-time', fmtTime(s.at)));
      el.salesList.appendChild(li);
    });
    el.salesEmpty.hidden = state.sales.length > 0;

    var sold = {};
    state.sales.forEach(function (s) {
      sold[s.productId] = (sold[s.productId] || 0) + s.qty;
    });

    el.perItemList.textContent = '';
    var rows = state.products.map(function (p) {
      return { name: p.name, out: sold[p.id] || 0, left: p.qty };
    });
    state.sales.forEach(function (s) {
      if (!state.products.some(function (p) { return p.id === s.productId; })) {
        if (!rows.some(function (r) { return r.name === s.name; })) {
          rows.push({ name: s.name, out: sold[s.productId] || 0, left: 0 });
        }
      }
    });
    rows.forEach(function (r) {
      var li = node('li', 'card per-item');
      li.appendChild(node('div', 'sell-name', r.name));
      li.appendChild(node('div', 'pill out', 'خرج ' + fmtNum(r.out)));
      var left = node('div', 'pill left' + (r.left <= 0 ? ' zero' : ''), 'باقي ' + fmtNum(r.left));
      li.appendChild(left);
      el.perItemList.appendChild(li);
    });
  }

  /* ---------- التنقل ---------- */

  function setView(view) {
    state.view = view;
    el.views.stock.hidden = view !== 'stock';
    el.views.sell.hidden = view !== 'sell';
    el.views.archive.hidden = view !== 'archive';
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (tab) {
      var active = tab.dataset.view === view;
      tab.classList.toggle('is-active', active);
      if (active) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    });
    if (location.hash !== '#' + view) {
      try { history.replaceState(null, '', '#' + view); } catch (e) {}
    }
    window.scrollTo(0, 0);
  }

  /* ---------- إضافة / تعديل سلعة ---------- */

  function openProductDialog(product) {
    state.editingId = product ? product.id : null;
    el.productTitle.textContent = product ? 'تعديل السلعة' : 'إضافة سلعة';
    el.fName.value = product ? product.name : '';
    el.fPrice.value = product ? String(product.price) : '';
    el.fQty.value = product ? String(product.qty) : '';
    el.productError.hidden = true;
    el.dlgProduct.showModal();
    setTimeout(function () { el.fName.focus(); }, 60);
  }

  function submitProduct(ev) {
    ev.preventDefault();
    var name = el.fName.value.trim();
    var price = Number(el.fPrice.value);
    var qty = Number(el.fQty.value);
    if (!name) return showProductError('اكتب اسم السلعة.');
    if (!isFinite(price) || price < 0 || el.fPrice.value === '') return showProductError('اكتب ثمن السلعة بالأرقام.');
    if (!isFinite(qty) || qty < 0 || el.fQty.value === '') return showProductError('اكتب الكمية بالأرقام.');

    var wasEditing = !!state.editingId;
    var action = wasEditing
      ? db.updateProduct(state.editingId, { name: name, price: price, qty: Math.round(qty) })
      : db.addProduct({ name: name, price: price, qty: Math.round(qty) });

    action.then(function (product) {
      el.dlgProduct.close();
      return refresh().then(function () {
        if (wasEditing) {
          toast('تم حفظ التعديل: ' + product.name);
        } else {
          toast('تمت إضافة «' + product.name + '» ورمزها ' + product.code);
          openLabelDialog(product);
        }
      });
    }).catch(function (err) {
      showProductError(err && err.message ? err.message : 'تعذّر الحفظ.');
    });
  }

  function showProductError(message) {
    el.productError.textContent = message;
    el.productError.hidden = false;
  }

  /* ---------- تأكيد البيع ---------- */

  function openSaleDialog(product, source) {
    if (!product) return;
    state.sale = { product: product, qty: 1, source: source || 'manual' };
    el.saleName.textContent = product.name;
    el.saleMeta.textContent = money(product.price) + ' · المتوفر ' + fmtNum(product.qty);
    el.saleQty.value = '1';
    el.saleQty.max = String(product.qty);
    el.saleError.hidden = true;
    el.saleSubmit.disabled = product.qty <= 0;
    if (product.qty <= 0) {
      el.saleError.textContent = 'هذه السلعة نفدت من المخزون.';
      el.saleError.hidden = false;
    }
    updateSaleTotal();
    el.dlgSale.showModal();
  }

  function currentSaleQty() {
    var n = Math.round(Number(el.saleQty.value));
    if (!isFinite(n) || n < 1) n = 1;
    return n;
  }

  function updateSaleTotal() {
    if (!state.sale) return;
    var qty = currentSaleQty();
    el.saleTotal.textContent = money(state.sale.product.price * qty);
  }

  function stepQty(delta) {
    if (!state.sale) return;
    var max = state.sale.product.qty;
    var next = currentSaleQty() + delta;
    if (next < 1) next = 1;
    if (next > max) next = Math.max(1, max);
    el.saleQty.value = String(next);
    updateSaleTotal();
  }

  function submitSale(ev) {
    ev.preventDefault();
    if (!state.sale) return;
    var product = state.sale.product;
    var qty = currentSaleQty();
    if (qty > product.qty) {
      el.saleError.textContent = 'الكمية المتوفرة ' + fmtNum(product.qty) + ' فقط.';
      el.saleError.hidden = false;
      return;
    }
    el.saleSubmit.disabled = true;
    db.addSale({ productId: product.id, qty: qty, source: state.sale.source }).then(function (res) {
      el.dlgSale.close();
      state.sale = null;
      return refresh().then(function () {
        toast('تم البيع: ' + res.sale.name + ' × ' + fmtNum(res.sale.qty) + ' — المتبقي ' + fmtNum(res.product.qty));
      });
    }).catch(function (err) {
      el.saleError.textContent = err && err.message ? err.message : 'تعذّر تسجيل البيع.';
      el.saleError.hidden = false;
    }).then(function () {
      el.saleSubmit.disabled = false;
    });
  }

  /* ---------- الملصق ---------- */

  function openLabelDialog(product) {
    state.labelProduct = product;
    var box = el.labelPreview;
    box.textContent = '';
    var wrap = node('div');
    wrap.innerHTML = qrSvg(product.code, 5);
    box.appendChild(wrap);
    box.appendChild(node('div', 'lp-name', product.name));
    box.appendChild(node('div', 'lp-price', money(product.price)));
    box.appendChild(node('div', 'lp-code', product.code));
    el.dlgLabel.showModal();
  }

  function openPrint(code) {
    var url = 'print.html' + (code ? '?code=' + encodeURIComponent(code) : '');
    window.open(url, '_blank');
  }

  /* ---------- المسح ---------- */

  function openScanner() {
    el.scanner.hidden = false;
    setScannerStatus('وجّه الكاميرا نحو الملصق');
    window.TissaScan.start({
      video: el.scannerVideo,
      onCode: handleScanCode,
      onStatus: setScannerStatus,
      onError: function (message) {
        setScannerStatus(message, true);
      }
    });
  }

  function closeScanner() {
    if (scanRetryTimer) { clearTimeout(scanRetryTimer); scanRetryTimer = null; }
    window.TissaScan.stop();
    el.scanner.hidden = true;
  }

  function setScannerStatus(message, isError) {
    el.scannerStatus.textContent = message;
    el.scannerStatus.classList.toggle('is-error', !!isError);
  }

  function handleScanCode(code) {
    window.TissaScan.stop();
    if (navigator.vibrate) { try { navigator.vibrate(60); } catch (e) {} }
    db.findByCode(code).then(function (product) {
      if (!product) {
        setScannerStatus('هذا الرمز غير مسجّل في المخزون: ' + code, true);
        scanRetryTimer = setTimeout(function () {
          setScannerStatus('وجّه الكاميرا نحو الملصق');
          openScanner();
        }, 1600);
        return;
      }
      closeScanner();
      openSaleDialog(product, 'scan');
    }).catch(function () {
      setScannerStatus('تعذّر البحث في المخزون. أعد المحاولة.', true);
    });
  }

  /* ---------- ربط الأحداث ---------- */

  function wire() {
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (tab) {
      tab.addEventListener('click', function () { setView(tab.dataset.view); });
    });

    el.btnAdd.addEventListener('click', function () { openProductDialog(null); });
    el.btnPrintAll.addEventListener('click', function () {
      if (!state.products.length) { toast('أضف سلعة أولاً.'); return; }
      openPrint(null);
    });
    el.stockSearch.addEventListener('input', function () {
      state.query = el.stockSearch.value;
      renderStock();
    });

    el.stockList.addEventListener('click', function (ev) {
      var btn = ev.target.closest('button[data-act]');
      if (!btn) return;
      var product = state.products.filter(function (p) { return p.id === btn.dataset.id; })[0];
      if (!product) return;
      if (btn.dataset.act === 'sell') openSaleDialog(product, 'manual');
      if (btn.dataset.act === 'edit') openProductDialog(product);
      if (btn.dataset.act === 'label') openLabelDialog(product);
    });

    el.sellList.addEventListener('click', function (ev) {
      var btn = ev.target.closest('button[data-act]');
      if (!btn) return;
      var product = state.products.filter(function (p) { return p.id === btn.dataset.id; })[0];
      if (product) openSaleDialog(product, 'manual');
    });

    el.btnScan.addEventListener('click', openScanner);
    el.scannerClose.addEventListener('click', closeScanner);
    el.scannerManual.addEventListener('click', function () {
      closeScanner();
      setView('sell');
    });

    el.formProduct.addEventListener('submit', submitProduct);
    el.formSale.addEventListener('submit', submitSale);
    el.saleQty.addEventListener('input', updateSaleTotal);
    el.saleQty.addEventListener('change', updateSaleTotal);
    el.qtyMinus.addEventListener('click', function () { stepQty(-1); });
    el.qtyPlus.addEventListener('click', function () { stepQty(1); });
    el.labelPrintOne.addEventListener('click', function () {
      if (state.labelProduct) openPrint(state.labelProduct.code);
    });

    Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function (btn) {
      btn.addEventListener('click', function () {
        var dlg = btn.closest('dialog');
        if (dlg) dlg.close();
      });
    });

    el.dlgProduct.addEventListener('close', function () { state.editingId = null; });
    el.dlgSale.addEventListener('close', function () { state.sale = null; });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && !el.scanner.hidden) closeScanner();
    });
  }

  function routeFromHash() {
    var hash = (location.hash || '').replace('#', '');
    if (hash === 'sell' || hash === 'archive' || hash === 'stock') {
      setView(hash);
    } else {
      setView('stock');
    }
    if (hash === 'scan') {
      setView('sell');
      setTimeout(openScanner, 120);
    }
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }

  function init() {
    el = {
      views: { stock: $('view-stock'), sell: $('view-sell'), archive: $('view-archive') },
      stockStats: $('stock-stats'),
      stockList: $('stock-list'),
      stockEmpty: $('stock-empty'),
      stockSearch: $('stock-search'),
      sellList: $('sell-list'),
      sellEmpty: $('sell-empty'),
      archiveStats: $('archive-stats'),
      salesList: $('sales-list'),
      salesEmpty: $('sales-empty'),
      perItemList: $('per-item-list'),
      btnAdd: $('btn-add'),
      btnPrintAll: $('btn-print-all'),
      btnScan: $('btn-scan'),
      scanner: $('scanner'),
      scannerVideo: $('scanner-video'),
      scannerStatus: $('scanner-status'),
      scannerClose: $('scanner-close'),
      scannerManual: $('scanner-manual'),
      dlgProduct: $('dlg-product'),
      formProduct: $('form-product'),
      productTitle: $('product-title'),
      fName: $('f-name'),
      fPrice: $('f-price'),
      fQty: $('f-qty'),
      productError: $('product-error'),
      productSubmit: $('product-submit'),
      dlgSale: $('dlg-sale'),
      formSale: $('form-sale'),
      saleName: $('sale-name'),
      saleMeta: $('sale-meta'),
      saleQty: $('sale-qty'),
      saleTotal: $('sale-total'),
      saleError: $('sale-error'),
      saleSubmit: $('sale-submit'),
      qtyMinus: $('qty-minus'),
      qtyPlus: $('qty-plus'),
      dlgLabel: $('dlg-label'),
      labelPreview: $('label-preview'),
      labelPrintOne: $('label-print-one'),
      toast: $('toast')
    };

    wire();
    routeFromHash();
    refresh();
    registerServiceWorker();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

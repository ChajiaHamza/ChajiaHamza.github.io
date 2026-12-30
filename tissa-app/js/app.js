/* واجهة التطبيق */
(function () {
  'use strict';

  var db = window.TissaDb;
  var state = {
    products: [],
    sales: [],
    customers: [],
    payments: [],
    view: 'stock',
    query: '',
    editingId: null,
    sale: null,
    cart: [],
    labelProduct: null,
    photoData: null,
    openCustomerId: null,
    openSaleId: null,
    period: 'month',
    archiveQuery: '',
    customersQuery: '',
    shopName: 'حانوتي',
    restocks: [],
    restockProduct: null,
    team: [],
    member: null,
    unlocked: false,
    ownerCode: '1234',
    log: []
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

  function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  function fmtTime(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var now = new Date();
    var hm = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    if (sameDay(d, now)) return 'اليوم ' + hm;
    if (sameDay(d, new Date(now.getTime() - 86400000))) return 'أمس ' + hm;
    return fmtDate(iso) + ' · ' + hm;
  }

  function fmtDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear();
  }

  function normalizeName(value) {
    return String(value || '').trim().replace(/\s+/g, ' ');
  }

  function waNumber(phone) {
    var digits = String(phone || '').replace(/[^\d]/g, '');
    if (!digits) return '';
    if (digits.indexOf('212') === 0) return digits;
    if (digits.charAt(0) === '0') return '212' + digits.slice(1);
    if (digits.length === 9) return '212' + digits;
    return digits;
  }

  function toast(message) {
    el.toast.textContent = message;
    el.toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.hidden = true; }, 3400);
  }

  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        var max = 600;
        var scale = Math.min(1, max / Math.max(img.width, img.height));
        var cw = Math.max(1, Math.round(img.width * scale));
        var ch = Math.max(1, Math.round(img.height * scale));
        var canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(img, 0, 0, cw, ch);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('تعذّر قراءة الصورة.'));
      };
      img.src = url;
    });
  }

  function showPhotoPreview(data) {
    if (data) {
      el.photoPreview.src = data;
      el.photoPreview.hidden = false;
      el.photoPickLabel.textContent = 'تغيير الصورة';
    } else {
      el.photoPreview.removeAttribute('src');
      el.photoPreview.hidden = true;
      el.photoPickLabel.textContent = 'التقاط صورة أو اختيارها من المعرض';
    }
  }

  function qrSvg(text, cellSize) {
    var qr = window.qrcode(0, 'M');
    qr.addData(String(text));
    qr.make();
    return qr.createSvgTag({ cellSize: cellSize || 4, margin: 3, scalable: true });
  }

  /* ---------- الفريق ---------- */

  var MEMBER_KEY = 'tissa-member';

  function canSeeMoney() {
    return !!(state.member && state.member.role === 'owner') || state.unlocked;
  }

  function currentMemberId() {
    try { return localStorage.getItem(MEMBER_KEY); } catch (e) { return null; }
  }

  function setCurrentMember(id) {
    try { localStorage.setItem(MEMBER_KEY, id); } catch (e) {}
    state.member = state.team.filter(function (m) { return m.id === id; })[0] || null;
    state.unlocked = false;
  }

  function logAction(action, detail) {
    if (!state.member) return;
    db.addLog({
      memberId: state.member.id,
      memberName: state.member.name,
      action: action,
      detail: detail || ''
    }).catch(function () {});
  }

  function loadTeam() {
    return Promise.all([db.listTeam(), db.getSetting('ownerCode')]).then(function (res) {
      state.team = res[0];
      state.ownerCode = res[1] || '1234';
      state.shopName = res[2] || 'حانوتي';
      var chain = Promise.resolve();
      if (!state.team.length) {
        chain = db.addMember({ name: 'صاحب المحل', role: 'owner' }).then(function (m) {
          state.team = [m];
          return db.setSetting('ownerCode', state.ownerCode);
        });
      }
      return chain.then(function () {
        var saved = currentMemberId();
        var pick = state.team.filter(function (m) { return m.id === saved; })[0]
          || state.team.filter(function (m) { return m.role === 'owner'; })[0]
          || state.team[0];
        state.member = pick || null;
        if (pick) { try { localStorage.setItem(MEMBER_KEY, pick.id); } catch (e) {} }
        return db.getSetting('tier').then(function (tier) {
          window.HANOUTI_TIER = (window.HANOUTI_TIERS && window.HANOUTI_TIERS[tier]) ? tier : 'pro';
          applyTier();
        }).then(function () {
          return db.listLog(40).then(function (rows) { state.log = rows; });
        });
      });
    }).catch(function () {});
  }

  function applyTier() {
    var on = window.featureOn || function () { return true; };
    var setHidden = function (el, feature) { if (el) el.hidden = !on(feature); };
    setHidden(el.btnSuppliers, 'suppliers');
    setHidden(document.querySelector('.tab[data-view=customers]'), 'customers');
    setHidden(document.querySelector('.tab[data-view=money]'), 'stats');
    Array.prototype.forEach.call(document.querySelectorAll('.product-actions'), function () {});
    if (!on('stats') && state.view === 'money') setView('stock');
  }

  /* ---------- تحميل البيانات ---------- */

  function refresh() {
    return Promise.all([
      db.listProducts(),
      db.listSales(),
      db.listCustomers(),
      db.listPayments(),
      db.listRestocks()
    ]).then(function (res) {
      state.products = res[0];
      state.sales = res[1];
      state.customers = res[2];
      state.payments = res[3];
      state.restocks = res[4] || [];
      renderAll();
      if (state.view === 'customer' && state.openCustomerId) renderCustomerPage();
    }).catch(function (err) {
      toast('تعذّر تحميل البيانات: ' + (err && err.message ? err.message : 'خطأ غير معروف'));
    });
  }

  function renderAll() {
    renderStock();
    renderSell();
    renderArchive();
    renderMoney();
    renderCustomers();
    renderSuppliers();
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
    el.stockStats.appendChild(stat('قيمة المخزون (د.م.)', fmtNum(totalValue)));

    var low = state.products.filter(function (p) { return p.qty > 0 && p.qty <= p.lowAt; });
    var out = state.products.filter(function (p) { return p.qty <= 0; });
    var alert = $('stock-alert');
    if (!alert) {
      alert = node('div', 'stock-alert');
      alert.id = 'stock-alert';
      el.stockStats.parentNode.insertBefore(alert, el.stockSearch.parentNode);
    }
    alert.textContent = '';
    if (low.length || out.length) {
      var parts = [];
      if (out.length) parts.push(out.length + ' سلعة نفدت');
      if (low.length) parts.push(low.length + ' سلعة قاربت على النفاد');
      alert.appendChild(node('strong', null, parts.join(' · ')));
      alert.hidden = false;
    } else {
      alert.hidden = true;
    }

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

  function qtyBadge(qty, lowAt) {
    var limit = lowAt === undefined ? 3 : lowAt;
    var cls = 'qty-badge';
    if (qty <= 0) cls += ' is-out';
    else if (qty <= limit) cls += ' is-low';
    var b = node('div', cls, fmtNum(qty));
    b.appendChild(node('span', null, qty <= 0 ? 'نفدت' : (qty <= limit ? 'باقي قليل' : 'متوفر')));
    return b;
  }

  function productCard(p) {
    var li = node('li', 'card product');
    var main = node('div');
    if (p.photo) {
      var thumb = document.createElement('img');
      thumb.className = 'product-thumb';
      thumb.src = p.photo;
      thumb.alt = '';
      main.appendChild(thumb);
    }
    main.appendChild(node('div', 'product-name', p.name));
    var meta = node('div', 'product-meta');
    meta.appendChild(node('span', 'price', 'بيع ' + money(p.price)));
    if (canSeeMoney()) meta.appendChild(node('span', 'price is-cost', 'شراء ' + money(p.cost)));
    meta.appendChild(node('span', 'code', p.code));
    main.appendChild(meta);
    li.appendChild(main);
    li.appendChild(qtyBadge(p.qty, p.lowAt));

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
    if (p.labelPrice !== null && p.labelPrice !== undefined && Number(p.labelPrice) !== Number(p.price)) {
      label.classList.add('btn-warn');
      label.textContent = 'الملصق قديم';
    }
    var restock = node('button', 'btn', 'توريد');
    restock.type = 'button';
    restock.dataset.act = 'restock';
    restock.dataset.id = p.id;
    if (window.featureOn && !window.featureOn('restock')) restock.hidden = true;
    actions.appendChild(sell);
    actions.appendChild(restock);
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
    var active = activeSales();
    var total = active.reduce(function (s, x) { return s + x.total; }, 0);
    var unpaid = active.reduce(function (s, x) { return s + x.remaining; }, 0);

    el.archiveStats.textContent = '';
    el.archiveStats.appendChild(stat('مجموع المبيعات (د.م.)', fmtNum(total)));
    el.archiveStats.appendChild(stat('غير مدفوع (د.م.)', fmtNum(unpaid)));
    el.archiveStats.appendChild(stat('عدد المبيعات', fmtNum(active.length)));

    var q = state.archiveQuery.trim().toLowerCase();
    var rows = state.sales.filter(function (s) {
      if (!q) return true;
      var hay = [s.name || '', s.title || '', s.customerName || '', s.sellerName || '', s.code || ''];
      saleLines(s).forEach(function (l) { hay.push(l.name || '', l.code || ''); });
      return hay.join(' ').toLowerCase().indexOf(q) !== -1;
    });

    el.salesList.textContent = '';
    rows.forEach(function (s) {
      var li = node('li', 'card sale' + (s.cancelled ? ' is-cancelled' : ''));
      li.appendChild(node('div', 'sale-name', saleTitle(s)));
      li.appendChild(node('div', 'sale-amount', s.cancelled ? 'ملغاة' : money(s.total)));
      var sub = saleSubline(s) + (s.source === 'scan' ? ' · بالمسح' : ' · يدوياً');
      if (s.sellerName) sub += ' · ' + s.sellerName;
      if (s.customerName) sub += ' · ' + s.customerName;
      if (!s.paid && !s.cancelled) sub += s.paidAmount > 0 ? ' · باقي ' + fmtNum(s.remaining) + ' د.م.' : ' · غير مدفوع';
      li.appendChild(node('div', 'sale-sub' + (s.paid ? '' : ' is-unpaid'), sub));
      li.appendChild(node('div', 'sale-time', fmtTime(s.at)));
      li.addEventListener('click', function () { openPurchaseDialog(s.id); });
      el.salesList.appendChild(li);
    });
    el.salesEmpty.hidden = rows.length > 0;

    var sold = {};
    activeSales().forEach(function (s) {
      saleLines(s).forEach(function (l) {
        sold[l.productId] = (sold[l.productId] || 0) + l.qty;
      });
    });

    el.perItemList.textContent = '';
    var rows = state.products.map(function (p) {
      return { name: p.name, out: sold[p.id] || 0, left: p.qty };
    });
    activeSales().forEach(function (s) {
      saleLines(s).forEach(function (l) {
        if (state.products.some(function (p) { return p.id === l.productId; })) return;
        if (!rows.some(function (r) { return r.name === l.name; })) {
          rows.push({ name: l.name, out: sold[l.productId] || 0, left: 0 });
        }
      });
    });
    rows.forEach(function (r) {
      var li = node('li', 'card per-item');
      li.appendChild(node('div', 'sell-name', r.name));
      li.appendChild(node('div', 'pill out', 'خرج ' + fmtNum(r.out)));
      li.appendChild(node('div', 'pill left' + (r.left <= 0 ? ' zero' : ''), 'باقي ' + fmtNum(r.left)));
      el.perItemList.appendChild(li);
    });
  }

  /* ---------- الإحصائيات ---------- */

  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو', 'يوليو', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر'];

  function periodRange(period) {
    var now = new Date();
    var start;
    var end;
    var days;
    if (period === 'today') {
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      end = new Date(start.getTime() + 86400000);
      days = 1;
    } else if (period === 'month') {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    } else {
      end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      start = new Date(end.getTime() - 30 * 86400000);
      days = 30;
    }
    return { start: start, end: end, days: days };
  }

  function salesInPeriod(range) {
    return activeSales().filter(function (s) {
      var t = new Date(s.at);
      return t >= range.start && t < range.end;
    });
  }

  function renderMoney() {
    var locked = !canSeeMoney();
    el.moneyLock.hidden = !locked;
    el.moneyPeriod.hidden = locked;
    if (locked) {
      el.moneyTiles.textContent = '';
      el.moneyChartWrap.hidden = true;
      el.moneyChartTitle.hidden = true;
      el.moneyItems.textContent = '';
      el.moneySales.textContent = '';
      el.moneyEmpty.hidden = true;
      return;
    }
    var range = periodRange(state.period);
    var sales = salesInPeriod(range);

    var revenue = sales.reduce(function (a, x) { return a + x.total; }, 0);
    var cash = sales.reduce(function (a, x) { return a + x.paidAmount; }, 0);
    var due = Math.round((revenue - cash) * 100) / 100;
    var profit = sales.reduce(function (a, x) { return a + x.profit; }, 0);

    el.moneyTiles.textContent = '';
    el.moneyTiles.appendChild(tile('المبيعات', money(revenue)));
    el.moneyTiles.appendChild(tile('نقد دخل', money(cash), 'is-good'));
    el.moneyTiles.appendChild(tile('الربح', money(profit), profit >= 0 ? '' : 'is-warn'));
    el.moneyTiles.appendChild(tile('غير مدفوع', money(due), due > 0 ? 'is-warn' : ''));

    // daily income bars
    var perDay = [];
    for (var i = 0; i < range.days; i++) perDay.push(0);
    sales.forEach(function (s) {
      var t = new Date(s.at);
      var idx = Math.floor((t - range.start) / 86400000);
      if (idx >= 0 && idx < perDay.length) perDay[idx] += s.total;
    });
    var max = Math.max.apply(null, perDay.concat([1]));
    var showChart = state.period !== 'today';
    el.moneyChartWrap.hidden = !showChart;
    el.moneyChartTitle.hidden = !showChart;

    el.moneyChart.textContent = '';
    perDay.forEach(function (v, idx) {
      var bar = node('div', 'bar');
      var fill = node('div', 'bar-fill' + (v > 0 ? '' : ' is-empty'));
      fill.style.height = Math.max(2, Math.round((v / max) * 100)) + '%';
      if (v > 0) fill.title = fmtDate(new Date(range.start.getTime() + idx * 86400000)) + ' · ' + money(v);
      bar.appendChild(fill);
      el.moneyChart.appendChild(bar);
    });

    el.moneyAxis.textContent = '';
    el.moneyAxis.appendChild(node('span', null, '1 ' + MONTHS[range.start.getMonth()]));
    el.moneyAxis.appendChild(node('span', null, String(Math.ceil(range.days / 2))));
    el.moneyAxis.appendChild(node('span', null, range.days + ' ' + MONTHS[(range.start.getMonth() + (range.days > 20 ? 0 : 1)) % 12]));

    var best = 0;
    perDay.forEach(function (v) { if (v > best) best = v; });
    el.moneyChartNote.textContent = (sales.length ? sales.length + ' بيعة' : 'لا مبيعات') + (best > 0 ? ' · أعلى يوم: ' + money(best) : '');

    var byProduct = {};
    sales.forEach(function (s) {
      saleLines(s).forEach(function (l) {
        var row = byProduct[l.productId];
        if (!row) row = byProduct[l.productId] = { name: l.name, qty: 0, total: 0, profit: 0 };
        row.qty += l.qty;
        row.total += l.total;
        row.profit += l.profit;
      });
    });
    var rows = Object.keys(byProduct).map(function (k) { return byProduct[k]; })
      .sort(function (a, b) { return b.profit - a.profit; }).slice(0, 4);

    el.moneyItems.textContent = '';
    rows.forEach(function (r) {
      var li = node('li', 'card per-item');
      li.appendChild(node('div', 'sell-name', r.name));
      li.appendChild(node('div', 'pill out', 'خرج ' + fmtNum(r.qty)));
      li.appendChild(node('div', 'pill left' + (r.profit >= 0 ? '' : ' zero'), 'ربح ' + fmtNum(r.profit)));
      el.moneyItems.appendChild(li);
    });
    el.moneyEmpty.hidden = rows.length > 0;

    el.moneySales.textContent = '';
    sales.slice(0, 6).forEach(function (s) {
      var li = node('li', 'card sale');
      li.appendChild(node('div', 'sale-name', saleTitle(s)));
      li.appendChild(node('div', 'sale-amount', money(s.total)));
      var sub = saleSubline(s) + ' · ربح ' + money(s.profit);
      if (s.customerName) sub += ' · ' + s.customerName;
      if (!s.paid) sub += s.paidAmount > 0 ? ' · باقي ' + fmtNum(s.remaining) + ' د.م.' : ' · غير مدفوع';
      li.appendChild(node('div', 'sale-sub' + (s.paid ? '' : ' is-unpaid'), sub));
      li.appendChild(node('div', 'sale-time', fmtTime(s.at)));
      el.moneySales.appendChild(li);
    });
  }

  /* ---------- بيانات تجريبية ---------- */

  var SEED_FLAG = 'tissa-seeded-v1';

  function seedIfEmpty() {
    var seeded = false;
    try { seeded = localStorage.getItem(SEED_FLAG) === '1'; } catch (e) {}
    if (seeded) return Promise.resolve(false);
    if (!window.TISSA_SEED || !window.TISSA_SEED.products || !window.TISSA_SEED.products.length) {
      return Promise.resolve(false);
    }
    return db.listProducts().then(function (products) {
      if (products.length) {
        try { localStorage.setItem(SEED_FLAG, '1'); } catch (e) {}
        return false;
      }
      var chain = Promise.resolve();
      window.TISSA_SEED.products.forEach(function (p) {
        chain = chain.then(function () {
          return db.addProduct({ name: p.name, price: p.price, cost: p.cost, qty: p.qty, photo: p.photo });
        });
      });
      return chain.then(function () {
        try { localStorage.setItem(SEED_FLAG, '1'); } catch (e) {}
        return true;
      });
    }).catch(function () { return false; });
  }

  /* ---------- حساب الزبناء ---------- */

  function activeSales() {
    return state.sales.filter(function (s) { return !s.cancelled; });
  }

  function saleLines(s) {
    if (Array.isArray(s.lines) && s.lines.length) return s.lines;
    return [{
      productId: s.productId,
      code: s.code,
      name: s.name,
      unitPrice: s.unitPrice,
      unitCost: s.unitCost,
      qty: s.qty,
      total: s.total,
      profit: s.profit
    }];
  }

  function saleTitle(s) {
    if (s.title) return s.title;
    var lines = saleLines(s);
    if (lines.length === 1) return lines[0].name;
    return lines[0].name + ' +' + (lines.length - 1);
  }

  function saleSubline(s) {
    var lines = saleLines(s);
    if (lines.length > 1) return fmtNum(lines.length) + ' سلع · ' + fmtNum(s.qty) + ' قطعة';
    return fmtNum(lines[0].qty) + ' × ' + money(lines[0].unitPrice);
  }

  function customerTotals() {
    var map = {};
    state.customers.forEach(function (c) {
      map[c.id] = { total: 0, count: 0, paid: 0, unpaid: 0, last: null };
    });
    activeSales().forEach(function (s) {
      var t = s.customerId ? map[s.customerId] : null;
      if (!t) return;
      t.total += s.total;
      t.count += 1;
      t.paid += s.paidAmount;
      t.unpaid += s.remaining;
      if (!t.last || String(s.at) > String(t.last)) t.last = s.at;
    });
    return map;
  }

  /* ---------- الزبناء ---------- */

  function avatar(name) {
    var letter = normalizeName(name).charAt(0) || '؟';
    return node('div', 'avatar', letter);
  }

  function renderCustomers() {
    var totals = customerTotals();
    var bought = 0;
    var owed = 0;
    state.customers.forEach(function (c) {
      var t = totals[c.id];
      bought += t.total;
      owed += t.unpaid;
    });

    el.customersStats.textContent = '';
    el.customersStats.appendChild(stat('عدد الزبناء', fmtNum(state.customers.length)));
    el.customersStats.appendChild(stat('مجموع مشترياتهم (د.م.)', fmtNum(bought)));
    el.customersStats.appendChild(stat('باقي عندهم (د.م.)', fmtNum(owed)));

    var cq = state.customersQuery.trim().toLowerCase();
    var visible = state.customers.filter(function (c) {
      if (!cq) return true;
      return c.name.toLowerCase().indexOf(cq) !== -1 || (c.phone || '').indexOf(cq) !== -1;
    });

    el.customersList.textContent = '';
    visible.forEach(function (c) {
      var t = totals[c.id] || { total: 0, count: 0, unpaid: 0, last: null };
      var li = node('li', 'card customer-row');
      li.appendChild(avatar(c.name));
      var info = node('div', 'sell-info');
      info.appendChild(node('div', 'sell-name', c.name));
      var sub = t.count + (t.count === 1 ? ' بيعة' : ' مبيعات') + ' · ' + money(t.total);
      if (t.last) sub += ' · آخر بيعة ' + fmtDate(t.last);
      info.appendChild(node('div', 'sell-sub', sub));
      li.appendChild(info);
      li.appendChild(node('div', 'pill ' + (t.unpaid > 0 ? 'left' : 'out'), t.unpaid > 0 ? 'باقي ' + fmtNum(t.unpaid) + ' د.م.' : 'خلص'));
      li.addEventListener('click', function () { openCustomerPage(c.id); });
      el.customersList.appendChild(li);
    });
    el.customersEmpty.hidden = visible.length > 0;
    if (state.customers.length && !visible.length) {
      el.customersEmpty.textContent = 'لا يوجد زبون يطابق «' + state.customersQuery + '».';
    } else if (!state.customers.length) {
      el.customersEmpty.textContent = 'لا يوجد زبناء بعد. يُسجَّل الزبون عند ربطه ببيعة من صفحة البيع.';
    }
  }

  function openCustomerPage(customerId) {
    state.openCustomerId = customerId;
    renderCustomerPage();
    setView('customer');
  }

  function renderCustomerPage() {
    var customer = state.customers.filter(function (c) { return c.id === state.openCustomerId; })[0];
    if (!customer) { setView('customers'); return; }
    var totals = customerTotals()[customer.id] || { total: 0, count: 0, paid: 0, unpaid: 0, last: null };

    el.custAvatar.textContent = normalizeName(customer.name).charAt(0) || '؟';
    el.custName.textContent = customer.name;
    el.custSince.textContent = 'زبون منذ ' + fmtDate(customer.createdAt);

    var phone = customer.phone || '';
    var wa = waNumber(phone);
    if (phone) {
      el.custCall.href = 'tel:' + phone.replace(/\s/g, '');
      el.custCall.classList.remove('is-off');
      el.custCall.removeAttribute('aria-disabled');
      if (wa) {
        el.custWa.href = 'https://wa.me/' + wa;
        el.custWa.classList.remove('is-off');
      } else {
        el.custWa.href = '#';
        el.custWa.classList.add('is-off');
      }
    } else {
      el.custCall.href = '#';
      el.custCall.classList.add('is-off');
      el.custWa.href = '#';
      el.custWa.classList.add('is-off');
    }

    el.custTiles.textContent = '';
    el.custTiles.appendChild(tile('مجموع الشراء', money(totals.total)));
    el.custTiles.appendChild(tile('غير مدفوع', money(totals.unpaid), 'is-warn'));
    el.custTiles.appendChild(tile('عدد المبيعات', fmtNum(totals.count)));
    el.custTiles.appendChild(tile('آخر بيعة', totals.last ? fmtDate(totals.last) : '—'));

    el.custInfo.textContent = '';
    el.custInfo.appendChild(infoRow('الهاتف', phone || 'غير مسجل'));
    el.custInfo.appendChild(infoRow('زبون منذ', fmtDate(customer.createdAt)));
    el.custInfo.appendChild(infoRow('آخر بيعة', totals.last ? fmtDate(totals.last) : 'لا توجد'));
    el.custInfo.appendChild(infoRow('عدد القطع', fmtNum(totals.pieces || 0)));

    var sales = state.sales.filter(function (s) { return s.customerId === customer.id && !s.cancelled; });
    el.custPurchases.textContent = '';
    sales.forEach(function (s) {
      var li = node('li', 'card purchase');
      var info = node('div', 'sell-info');
      info.appendChild(node('div', 'sell-name', saleTitle(s)));
      info.appendChild(node('div', 'sell-sub', saleSubline(s) + ' · ' + fmtTime(s.at)));
      li.appendChild(info);
      li.appendChild(node('div', 'purchase-right', money(s.total)));
      li.appendChild(node('div', 'badge ' + (s.paid ? 'is-paid' : 'is-due'), s.paid ? 'مدفوع' : 'غير مدفوع'));
      li.addEventListener('click', function () { openPurchaseDialog(s.id); });
      el.custPurchases.appendChild(li);
    });
    el.custPurchasesEmpty.hidden = sales.length > 0;
  }

  function tile(label, value, cls) {
    var box = node('div', 'tile' + (cls ? ' ' + cls : ''));
    box.appendChild(node('span', 'tile-label', label));
    box.appendChild(node('span', 'tile-value', value));
    return box;
  }

  function infoRow(label, value) {
    var row = node('div', 'info-row');
    row.appendChild(node('span', 'info-label', label));
    row.appendChild(node('span', 'info-value', value));
    return row;
  }

  /* ---------- تفاصيل البيعة ---------- */

  function openPurchaseDialog(saleId) {
    var sale = state.sales.filter(function (s) { return s.id === saleId; })[0];
    if (!sale) return;
    state.openSaleId = saleId;
    el.purName.textContent = saleTitle(sale);
    el.purMeta.textContent = sale.customerName ? 'الزبون: ' + sale.customerName : 'بدون زبون';
    el.purRows.textContent = '';
    el.purRows.appendChild(infoRow('التاريخ', fmtTime(sale.at)));
    var lines = saleLines(sale);
    if (lines.length === 1) {
      el.purRows.appendChild(infoRow('الرمز', lines[0].code));
      el.purRows.appendChild(infoRow('الكمية', fmtNum(lines[0].qty)));
      el.purRows.appendChild(infoRow('ثمن الوحدة', money(lines[0].unitPrice)));
    } else {
      lines.forEach(function (l) {
        el.purRows.appendChild(infoRow(l.name + ' × ' + fmtNum(l.qty), money(l.total)));
      });
      el.purRows.appendChild(infoRow('عدد القطع', fmtNum(sale.qty)));
    }
    el.purRows.appendChild(infoRow('المجموع', money(sale.total)));
    el.purRows.appendChild(infoRow('دفع', money(sale.paidAmount)));
    if (!sale.paid) el.purRows.appendChild(infoRow('الباقي', money(sale.remaining)));
    el.purRows.appendChild(infoRow('الحالة', sale.cancelled ? 'ملغاة' : (sale.paid ? 'مدفوع' : (sale.paidAmount > 0 ? 'مدفوع جزئياً' : 'غير مدفوع'))));
    el.purRows.appendChild(infoRow('الجهاز', sale.deviceId || '—'));
    if (sale.sellerName) el.purRows.appendChild(infoRow('باعها', sale.sellerName));
    el.purCancel.hidden = !!sale.cancelled;
    el.purToggle.hidden = !!sale.cancelled;
    el.purToggle.textContent = sale.paid ? 'إرجاع إلى غير مدفوع' : 'تسجيل خلاص';
    el.purToggle.classList.toggle('btn-danger', !!sale.paid);
    el.purToggle.classList.toggle('btn-primary', !sale.paid);
    el.purError.hidden = true;
    el.dlgPurchase.showModal();
  }

  function cancelPurchase() {
    var sale = state.sales.filter(function (s) { return s.id === state.openSaleId; })[0];
    if (!sale || sale.cancelled) return;
    if (!window.confirm('إلغاء هذه البيعة؟ ترجع الكمية إلى المخزون وتبقى في الأرشيف كملغاة.')) return;
    db.cancelSale(sale.id, state.member).then(function () {
      el.dlgPurchase.close();
      logAction('إلغاء بيعة', saleTitle(sale) + ' · ' + money(sale.total));
      return refresh().then(function () {
        toast('أُلغيت البيعة ورجعت ' + fmtNum(sale.qty) + ' قطعة إلى المخزون');
      });
    }).catch(function (err) {
      el.purError.textContent = err && err.message ? err.message : 'تعذّر الإلغاء.';
      el.purError.hidden = false;
    });
  }

  function openReceipt(saleId) {
    window.open('receipt.html?id=' + encodeURIComponent(saleId), '_blank');
  }

  function togglePurchasePaid() {
    var sale = state.sales.filter(function (s) { return s.id === state.openSaleId; })[0];
    if (!sale) return;
    el.purToggle.disabled = true;
    db.setSalePaid(sale.id, !sale.paid).then(function () {
      el.dlgPurchase.close();
      return refresh().then(function () {
        toast(sale.paid ? 'أُعيدت البيعة إلى غير مدفوع' : 'تم تسجيل خلاص ' + money(sale.total));
      });
    }).catch(function (err) {
      el.purError.textContent = err && err.message ? err.message : 'تعذّر الحفظ.';
      el.purError.hidden = false;
    }).then(function () {
      el.purToggle.disabled = false;
    });
  }

  function doExport() {
    db.exportAll().then(function (payload) {
      var blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      var d = new Date();
      a.href = url;
      a.download = 'hanouti-' + d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      logAction('تصدير نسخة', '');
      toast('صُدّرت النسخة');
    }).catch(function () { toast('تعذّر التصدير'); });
  }

  function doImport(file) {
    var reader = new FileReader();
    reader.onload = function () {
      var payload;
      try { payload = JSON.parse(String(reader.result)); } catch (e) { toast('الملف غير صالح'); return; }
      if (!payload || !payload.data) { toast('الملف غير صالح'); return; }
      if (!window.confirm('الاستيراد يمسح البيانات الحالية ويعوضها بالنسخة. متأكد؟')) return;
      db.importAll(payload).then(function () {
        return db.setSetting('restored', new Date().toISOString());
      }).then(function () {
        toast('رجعت النسخة، كنعاود نحمل');
        setTimeout(function () { location.reload(); }, 900);
      }).catch(function () { toast('تعذّر الاستيراد'); });
    };
    reader.readAsText(file);
  }

  function renderSettings() {
    var box = el.settingsBody;
    if (!box) return;
    box.textContent = '';

    box.appendChild(node('div', 'mini-h', 'من يستعمل التطبيق على هذا الهاتف'));
    var current = node('div', 'team-list');
    state.team.forEach(function (m) {
      var row = node('div', 'team-row');
      row.appendChild(node('span', 'team-name', m.name));
      row.appendChild(node('span', 'team-role' + (m.role === 'owner' ? ' is-owner' : ''), m.role === 'owner' ? 'صاحب المحل' : 'بائع'));
      var pick = node('button', 'btn btn-sm' + (state.member && state.member.id === m.id ? ' btn-primary' : ''), state.member && state.member.id === m.id ? 'الحالي' : 'اختار');
      pick.type = 'button';
      pick.addEventListener('click', function () {
        setCurrentMember(m.id);
        renderSettings();
        renderAll();
        toast('الآن: ' + m.name);
      });
      row.appendChild(pick);
      current.appendChild(row);
    });
    box.appendChild(current);

    var form = node('div', 'team-form');
    var nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.placeholder = 'اسم الشخص';
    nameInput.maxLength = 40;
    var roleSel = document.createElement('select');
    var o1 = document.createElement('option'); o1.value = 'seller'; o1.textContent = 'بائع';
    var o2 = document.createElement('option'); o2.value = 'owner'; o2.textContent = 'صاحب المحل';
    roleSel.appendChild(o1); roleSel.appendChild(o2);
    var addBtn = node('button', 'btn btn-primary', 'زيد');
    addBtn.type = 'button';
    addBtn.addEventListener('click', function () {
      var name = nameInput.value.trim();
      if (!name) { nameInput.focus(); return; }
      db.addMember({ name: name, role: roleSel.value }).then(function (m) {
        logAction('إضافة عضو', name + ' · ' + (roleSel.value === 'owner' ? 'صاحب المحل' : 'بائع'));
        return loadTeam();
      }).then(function () {
        renderSettings();
        toast('تزاد ' + name + ' للفريق');
      });
    });
    form.appendChild(nameInput);
    form.appendChild(roleSel);
    box.appendChild(form);
    box.appendChild(addBtn);

    if (canSeeMoney()) {
      box.appendChild(node('div', 'mini-h', 'اسم المحل على الوصل'));
      var shopForm = node('div', 'team-form');
      var shopInput = document.createElement('input');
      shopInput.type = 'text';
      shopInput.maxLength = 40;
      shopInput.value = state.shopName || 'حانوتي';
      var saveShop = node('button', 'btn', 'حفظ');
      saveShop.type = 'button';
      saveShop.addEventListener('click', function () {
        var v = shopInput.value.trim() || 'حانوتي';
        state.shopName = v;
        db.setSetting('shopName', v).then(function () { toast('تبدل اسم المحل'); });
      });
      shopForm.appendChild(shopInput);
      shopForm.appendChild(saveShop);
      box.appendChild(shopForm);

      box.appendChild(node('div', 'mini-h', 'رمز صاحب المحل'));
      var codeForm = node('div', 'team-form');
      var codeInput = document.createElement('input');
      codeInput.type = 'text';
      codeInput.inputMode = 'numeric';
      codeInput.maxLength = 8;
      codeInput.value = state.ownerCode;
      var saveCode = node('button', 'btn', 'حفظ');
      saveCode.type = 'button';
      saveCode.addEventListener('click', function () {
        var v = codeInput.value.trim();
        if (!v) return;
        state.ownerCode = v;
        db.setSetting('ownerCode', v).then(function () {
          logAction('تغيير الرمز', '');
          toast('تبدل الرمز');
        });
      });
      codeForm.appendChild(codeInput);
      codeForm.appendChild(saveCode);
      box.appendChild(codeForm);

      box.appendChild(node('div', 'mini-h', 'المستوى (للتجربة، بلا فوترة)'));
      var tierForm = node('div', 'team-form');
      var tierSel = document.createElement('select');
      ['starter', 'shop', 'pro'].forEach(function (key) {
        var opt = document.createElement('option');
        opt.value = key;
        opt.textContent = window.HANOUTI_TIERS[key].label + ' · ' + window.HANOUTI_TIERS[key].price + ' د.م./شهر';
        if (window.HANOUTI_TIER === key) opt.selected = true;
        tierSel.appendChild(opt);
      });
      var saveTier = node('button', 'btn', 'حفظ');
      saveTier.type = 'button';
      saveTier.addEventListener('click', function () {
        window.HANOUTI_TIER = tierSel.value;
        db.setSetting('tier', tierSel.value).then(function () {
          applyTier();
          renderSettings();
          toast('المستوى: ' + window.HANOUTI_TIERS[tierSel.value].label);
        });
      });
      tierForm.appendChild(tierSel);
      tierForm.appendChild(saveTier);
      box.appendChild(tierForm);

      if (!(window.featureOn && window.featureOn('backup'))) {
        box.appendChild(node('div', 'mini-h', 'سجل النشاط'));
      } else {
      box.appendChild(node('div', 'mini-h', 'نسخة احتياطية'));
      var backupRow = node('div', 'team-form');
      var exportBtn = node('button', 'btn btn-primary', 'تصدير');
      exportBtn.type = 'button';
      exportBtn.addEventListener('click', doExport);
      var importBtn = node('button', 'btn', 'استيراد');
      importBtn.type = 'button';
      importBtn.addEventListener('click', function () { el.importFile.click(); });
      backupRow.appendChild(exportBtn);
      backupRow.appendChild(importBtn);
      box.appendChild(backupRow);
      box.appendChild(node('p', 'hint', 'الملف فيه كل شيء: السلع، المبيعات، الزبناء، الفريق. احفظه عندك، ويمكن ترجعه في تيليفون آخر.'));
      box.appendChild(node('div', 'mini-h', 'سجل النشاط'));
      }
      var list = node('ul', 'log-list');
      if (!state.log.length) list.appendChild(node('li', 'mini-empty', 'لا يوجد نشاط بعد.'));
      state.log.forEach(function (row) {
        var li = document.createElement('li');
        li.appendChild(node('span', 'log-who', (row.memberName || '—') + ' · ' + row.action));
        li.appendChild(node('span', 'log-detail', row.detail || ''));
        li.appendChild(node('span', 'log-when', fmtTime(row.at)));
        list.appendChild(li);
      });
      box.appendChild(list);
    } else {
      box.appendChild(node('p', 'hint', 'المبيعات والربح وسجل النشاط كتبان لصاحب المحل فقط.'));
    }

    var info = node('div', 'info-box');
    info.appendChild(infoRow('التطبيق', 'حانوتي'));
    info.appendChild(infoRow('النسخة', 'تجريبية'));
    info.appendChild(infoRow('العملة', 'الدرهم المغربي'));
    info.appendChild(infoRow('البيانات', 'محفوظة في هذا الهاتف'));
    box.appendChild(info);
  }

  function openCustomerEdit() {
    var customer = state.customers.filter(function (c) { return c.id === state.openCustomerId; })[0];
    if (!customer) return;
    el.ceName.value = customer.name;
    el.cePhone.value = customer.phone || '';
    el.ceError.hidden = true;
    el.dlgCustomerEdit.showModal();
  }

  function submitCustomerEdit(ev) {
    ev.preventDefault();
    var name = normalizeName(el.ceName.value);
    if (!name) {
      el.ceError.textContent = 'اكتب اسم الزبون.';
      el.ceError.hidden = false;
      return;
    }
    db.updateCustomer(state.openCustomerId, { name: name, phone: el.cePhone.value }).then(function () {
      el.dlgCustomerEdit.close();
      return refresh().then(function () { toast('تم حفظ بيانات الزبون'); });
    }).catch(function (err) {
      el.ceError.textContent = err && err.message ? err.message : 'تعذّر الحفظ.';
      el.ceError.hidden = false;
    });
  }

  /* ---------- التنقل ---------- */

  function setView(view) {
    state.view = view;
    Object.keys(el.views).forEach(function (key) {
      el.views[key].hidden = key !== view;
    });
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (tab) {
      var active = tab.dataset.view === view || (view === 'customer' && tab.dataset.view === 'customers');
      tab.classList.toggle('is-active', active);
      if (active) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    });
    var hash = view === 'customer' ? '#customer' : '#' + view;
    if (location.hash !== hash) {
      try { history.replaceState(null, '', hash); } catch (e) {}
    }
    window.scrollTo(0, 0);
  }

  /* ---------- إضافة / تعديل سلعة ---------- */

  function openProductDialog(product) {
    state.editingId = product ? product.id : null;
    el.productTitle.textContent = product ? 'تعديل السلعة' : 'إضافة سلعة';
    el.fName.value = product ? product.name : '';
    el.fPrice.value = product ? String(product.price) : '';
    el.fCost.value = product ? String(product.cost) : '';
    state.photoData = product && product.photo ? product.photo : null;
    showPhotoPreview(state.photoData);
    el.fPhoto.value = '';
    el.fQty.value = product ? String(product.qty) : '';
    el.fLow.value = product ? String(product.lowAt) : '3';
    el.fSupplier.value = product ? (product.supplier || '') : '';
    refreshSupplierList();
    el.productError.hidden = true;
    updatePriceWarn();
    el.dlgProduct.showModal();
    setTimeout(function () { el.fName.focus(); }, 60);
  }

  function submitProduct(ev) {
    ev.preventDefault();
    var name = el.fName.value.trim();
    var price = Number(el.fPrice.value);
    var cost = Number(el.fCost.value);
    var qty = Number(el.fQty.value);
    var lowAt = Number(el.fLow.value);
    if (!name) return showProductError('اكتب اسم السلعة.');
    if (!isFinite(cost) || cost < 0 || el.fCost.value === '') return showProductError('اكتب ثمن الشراء بالأرقام.');
    if (!isFinite(price) || price < 0 || el.fPrice.value === '') return showProductError('اكتب ثمن البيع بالأرقام.');
    if (!isFinite(qty) || qty < 0 || el.fQty.value === '') return showProductError('اكتب الكمية بالأرقام.');
    if (!isFinite(lowAt) || lowAt < 0 || el.fLow.value === '') return showProductError('اكتب كمية التنبيه بالأرقام.');

    var wasEditing = !!state.editingId;
    var action = wasEditing
      ? db.updateProduct(state.editingId, { name: name, price: price, cost: cost, qty: Math.round(qty), lowAt: Math.round(lowAt), photo: state.photoData, supplier: el.fSupplier.value.trim() })
      : db.addProduct({ name: name, price: price, cost: cost, qty: Math.round(qty), lowAt: Math.round(lowAt), photo: state.photoData, supplier: el.fSupplier.value.trim() });

    action.then(function (product) {
      el.dlgProduct.close();
      return refresh().then(function () {
        if (wasEditing) {
          logAction('تعديل سلعة', product.name + ' · ' + money(product.price) + ' · الكمية ' + fmtNum(product.qty));
          toast('تم حفظ التعديل: ' + product.name);
        } else {
          logAction('إضافة سلعة', product.name + ' · ' + money(product.price) + ' · الكمية ' + fmtNum(product.qty));
          toast('تمت إضافة «' + product.name + '» ورمزها ' + product.code);
          openLabelDialog(product);
        }
      });
    }).catch(function (err) {
      showProductError(err && err.message ? err.message : 'تعذّر الحفظ.');
    });
  }

  function updatePriceWarn() {
    var cost = Number(el.fCost.value);
    var price = Number(el.fPrice.value);
    var bad = isFinite(cost) && isFinite(price) && el.fCost.value !== '' && el.fPrice.value !== '' && price < cost;
    el.priceWarn.hidden = !bad;
  }

  function showProductError(message) {
    el.productError.textContent = message;
    el.productError.hidden = false;
  }

  /* ---------- الموردون والتوريد ---------- */

  function supplierNames() {
    var seen = {};
    var names = [];
    state.products.forEach(function (p) {
      var n = (p.supplier || '').trim();
      if (n && !seen[n]) { seen[n] = true; names.push(n); }
    });
    state.restocks.forEach(function (r) {
      var n = (r.supplier || '').trim();
      if (n && !seen[n]) { seen[n] = true; names.push(n); }
    });
    return names.sort();
  }

  function refreshSupplierList() {
    var names = supplierNames();
    el.supplierNames.textContent = '';
    names.forEach(function (n) {
      var opt = document.createElement('option');
      opt.value = n;
      el.supplierNames.appendChild(opt);
    });
  }

  function openRestockDialog(product) {
    state.restockProduct = product;
    el.restockTitle.textContent = 'توريد: ' + product.name;
    el.rQty.value = '';
    el.rCost.value = String(product.cost);
    el.rSupplier.value = product.supplier || '';
    el.rDate.value = new Date().toISOString().slice(0, 10);
    el.restockError.hidden = true;
    refreshSupplierList();
    el.dlgRestock.showModal();
    setTimeout(function () { el.rQty.focus(); }, 60);
  }

  function submitRestock(ev) {
    ev.preventDefault();
    var product = state.restockProduct;
    if (!product) return;
    var qty = Number(el.rQty.value);
    var cost = Number(el.rCost.value);
    if (!isFinite(qty) || qty < 1) {
      el.restockError.textContent = 'اكتب الكمية الواردة.';
      el.restockError.hidden = false;
      return;
    }
    if (el.rCost.value !== '' && (!isFinite(cost) || cost < 0)) {
      el.restockError.textContent = 'اكتب ثمن الشراء بالأرقام.';
      el.restockError.hidden = false;
      return;
    }
    var at = el.rDate.value ? new Date(el.rDate.value + 'T12:00:00').toISOString() : new Date().toISOString();
    db.addRestock({
      productId: product.id,
      qty: Math.round(qty),
      cost: el.rCost.value === '' ? 0 : cost,
      supplier: el.rSupplier.value,
      at: at,
      memberName: state.member ? state.member.name : ''
    }).then(function (res) {
      el.dlgRestock.close();
      logAction('توريد', res.product.name + ' · ' + fmtNum(res.restock.qty) + ' وحدة' + (res.restock.supplier ? ' · ' + res.restock.supplier : ''));
      return refresh().then(function () {
        toast('توريد ' + fmtNum(res.restock.qty) + ' من ' + res.product.name + ' — المتبقي ' + fmtNum(res.product.qty));
      });
    }).catch(function (err) {
      el.restockError.textContent = err && err.message ? err.message : 'تعذّر تسجيل التوريد.';
      el.restockError.hidden = false;
    });
  }

  function renderSuppliers() {
    var map = {};
    state.products.forEach(function (p) {
      var n = (p.supplier || '').trim();
      if (!n) return;
      if (!map[n]) map[n] = { name: n, items: 0, units: 0, last: null };
      map[n].items += 1;
    });
    state.restocks.forEach(function (r) {
      var n = (r.supplier || '').trim();
      if (!n) return;
      if (!map[n]) map[n] = { name: n, items: 0, units: 0, last: null };
      map[n].units += r.qty;
      if (!map[n].last || String(r.at) > String(map[n].last)) map[n].last = r.at;
    });
    var rows = Object.keys(map).map(function (k) { return map[k]; })
      .sort(function (a, b) { return b.units - a.units; });

    el.suppliersList.textContent = '';
    rows.forEach(function (r) {
      var li = node('li', 'card per-item');
      li.appendChild(node('div', 'sell-name', r.name));
      li.appendChild(node('div', 'pill out', r.items + ' سلعة'));
      li.appendChild(node('div', 'pill left', 'ورد ' + fmtNum(r.units)));
      el.suppliersList.appendChild(li);
    });
    el.suppliersEmpty.hidden = rows.length > 0;

    el.restocksList.textContent = '';
    state.restocks.slice(0, 40).forEach(function (r) {
      var li = node('li', 'card');
      var row = node('div', 'sale');
      row.appendChild(node('div', 'sale-name', r.productName));
      row.appendChild(node('div', 'sale-amount', '+' + fmtNum(r.qty)));
      var sub = money(r.cost) + ' للوحدة';
      if (r.supplier) sub += ' · ' + r.supplier;
      if (r.memberName) sub += ' · ' + r.memberName;
      row.appendChild(node('div', 'sale-sub', sub));
      row.appendChild(node('div', 'sale-time', fmtTime(r.at)));
      li.appendChild(row);
      el.restocksList.appendChild(li);
    });
    el.restocksEmpty.hidden = state.restocks.length > 0;
  }

  /* ---------- تأكيد البيع ---------- */

  function refreshCustomerDatalist() {
    el.customerNames.textContent = '';
    el.saleCustomerSelect.textContent = '';
    var none = document.createElement('option');
    none.value = '';
    none.textContent = 'بدون زبون';
    el.saleCustomerSelect.appendChild(none);
    state.customers.forEach(function (c) {
      var opt = document.createElement('option');
      opt.value = c.name;
      el.customerNames.appendChild(opt);
      var o2 = document.createElement('option');
      o2.value = c.id;
      o2.textContent = c.name + (c.phone ? ' · ' + c.phone : '');
      el.saleCustomerSelect.appendChild(o2);
    });
  }

  function updateCreditFields() {
    var credit = el.saleUnpaid.checked;
    el.salePaidWrap.hidden = !credit;
    if (credit) {
      el.salePaidNow.value = el.salePaidNow.value || '0';
    }
    updateDueLine();
  }

  function updateDueLine() {
    var total = cartTotal();
    if (!el.saleUnpaid.checked) {
      el.saleDue.hidden = true;
      return;
    }
    var paidNow = Number(el.salePaidNow.value) || 0;
    if (paidNow < 0) paidNow = 0;
    if (paidNow > total) paidNow = total;
    var rest = Math.round((total - paidNow) * 100) / 100;
    el.saleDue.textContent = 'دفع الآن ' + money(paidNow) + ' · الباقي ' + money(rest);
    el.saleDue.hidden = false;
  }

  function matchedCustomer(name) {
    var wanted = normalizeName(name).toLowerCase();
    if (!wanted) return null;
    for (var i = 0; i < state.customers.length; i++) {
      if (state.customers[i].name.toLowerCase() === wanted) return state.customers[i];
    }
    return null;
  }

  function updateCustomerField() {
    var name = normalizeName(el.saleCustomer.value);
    var existing = matchedCustomer(name);
    el.salePhoneWrap.hidden = !name || !!existing;
    if (existing) {
      var totals = customerTotals()[existing.id] || { unpaid: 0 };
      el.saleCustomerHint.textContent = totals.unpaid > 0 ? 'زبون مسجّل · باقي عليه ' + money(totals.unpaid) : 'زبون مسجّل · لا باقي عليه';
      el.saleCustomerHint.hidden = false;
    } else if (name) {
      el.saleCustomerHint.textContent = 'زبون جديد، سيُسجَّل مع هذه البيعة.';
      el.saleCustomerHint.hidden = false;
    } else {
      el.saleCustomerHint.hidden = true;
      el.saleCustomerHint.textContent = '';
    }
  }

  function cartQtyOf(productId) {
    var line = state.cart.filter(function (l) { return l.productId === productId; })[0];
    return line ? line.qty : 0;
  }

  function cartTotal() {
    return Math.round(state.cart.reduce(function (a, l) { return a + l.price * l.qty; }, 0) * 100) / 100;
  }

  function cartProfit() {
    return Math.round(state.cart.reduce(function (a, l) { return a + (l.price - l.cost) * l.qty; }, 0) * 100) / 100;
  }

  function cartCount() {
    return state.cart.reduce(function (a, l) { return a + l.qty; }, 0);
  }

  function addToCart(product) {
    if (!product) return false;
    var line = state.cart.filter(function (l) { return l.productId === product.id; })[0];
    var inCart = line ? line.qty : 0;
    if (inCart + 1 > product.qty) {
      toast('«' + product.name + '»: المتوفر ' + fmtNum(product.qty) + ' فقط');
      return false;
    }
    if (line) {
      line.qty += 1;
    } else {
      state.cart.push({
        productId: product.id,
        code: product.code,
        name: product.name,
        photo: product.photo,
        price: product.price,
        cost: product.cost,
        qty: 1,
        stock: product.qty
      });
    }
    renderCart();
    return true;
  }

  function renderCart() {
    if (!el.cartLines) return;
    el.cartLines.textContent = '';
    state.cart.forEach(function (line, idx) {
      var li = node('li', 'cart-line');
      if (line.photo) {
        var img = document.createElement('img');
        img.className = 'cart-photo';
        img.src = line.photo;
        img.alt = '';
        li.appendChild(img);
      }
      var info = node('div', 'cart-info');
      info.appendChild(node('div', 'cart-name', line.name));
      info.appendChild(node('div', 'cart-sub', money(line.price) + ' · ' + money(line.price * line.qty)));
      li.appendChild(info);
      var stepper = node('div', 'cart-stepper');
      var minus = node('button', 'btn btn-step btn-step-sm', '−');
      minus.type = 'button';
      minus.setAttribute('aria-label', 'تقليل');
      minus.addEventListener('click', function () {
        line.qty -= 1;
        if (line.qty < 1) state.cart.splice(idx, 1);
        renderCart();
      });
      var qty = node('span', 'cart-qty', fmtNum(line.qty));
      var plus = node('button', 'btn btn-step btn-step-sm', '+');
      plus.type = 'button';
      plus.setAttribute('aria-label', 'زيادة');
      plus.addEventListener('click', function () {
        if (line.qty + 1 > line.stock) {
          toast('المتوفر ' + fmtNum(line.stock) + ' فقط');
          return;
        }
        line.qty += 1;
        renderCart();
      });
      stepper.appendChild(minus);
      stepper.appendChild(qty);
      stepper.appendChild(plus);
      li.appendChild(stepper);
      var del = node('button', 'cart-remove', '×');
      del.type = 'button';
      del.setAttribute('aria-label', 'حيد من البيعة');
      del.addEventListener('click', function () {
        state.cart.splice(idx, 1);
        renderCart();
      });
      li.appendChild(del);
      el.cartLines.appendChild(li);
    });
    el.cartEmpty.hidden = state.cart.length > 0;
    el.saleSubmit.disabled = state.cart.length === 0;
    el.saleSubmit.textContent = state.cart.length > 1 ? 'تأكيد (' + fmtNum(state.cart.length) + ' سلع)' : 'تأكيد البيع';
    updateSaleTotal();
  }

  function fillCartPicker() {
    if (!el.cartProduct) return;
    var current = el.cartProduct.value;
    el.cartProduct.textContent = '';
    var first = document.createElement('option');
    first.value = '';
    first.textContent = 'زيد سلعة…';
    el.cartProduct.appendChild(first);
    state.products.forEach(function (p) {
      if (p.qty <= 0) return;
      var opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name + ' · ' + money(p.price) + ' · ' + fmtNum(p.qty);
      el.cartProduct.appendChild(opt);
    });
    el.cartProduct.value = current || '';
  }

  function openSaleDialog(product, source) {
    state.sale = { source: source || 'manual' };
    if (product) addToCart(product);
    el.saleError.hidden = true;
    el.saleCustomer.value = '';
    el.saleCustomerPhone.value = '';
    el.saleCustomerHint.hidden = true;
    el.salePhoneWrap.hidden = true;
    el.saleUnpaid.checked = false;
    el.salePaidNow.value = '0';
    el.salePaidWrap.hidden = true;
    el.saleDue.hidden = true;
    el.saleCustomerSelect.value = '';
    fillCartPicker();
    refreshCustomerDatalist();
    renderCart();
    if (!state.cart.length) {
      el.saleError.textContent = 'هذه السلعة نفدت من المخزون.';
      el.saleError.hidden = false;
    }
    el.dlgSale.showModal();
  }

  function updateSaleTotal() {
    var total = cartTotal();
    el.saleTotal.textContent = money(total);
    if (canSeeMoney()) {
      el.saleProfit.textContent = 'الربح: ' + money(cartProfit());
      el.saleProfit.hidden = false;
    } else {
      el.saleProfit.textContent = '';
      el.saleProfit.hidden = true;
    }
    updateDueLine();
  }

  function submitSale(ev) {
    ev.preventDefault();
    if (!state.cart.length) {
      el.saleError.textContent = 'زيد سلعة وحدة على الأقل.';
      el.saleError.hidden = false;
      return;
    }
    var total = cartTotal();
    var name = normalizeName(el.saleCustomer.value);
    var phone = el.saleCustomerPhone.value.trim();
    var existing = matchedCustomer(name);
    var credit = el.saleUnpaid.checked;
    var paidNow = credit ? Math.max(0, Math.min(total, Number(el.salePaidNow.value) || 0)) : total;

    if (credit && !name) {
      el.saleError.textContent = 'بيع بالكريدي يحتاج اسم الزبون.';
      el.saleError.hidden = false;
      return;
    }
    if (credit && !phone && !(existing && existing.phone)) {
      el.saleError.textContent = 'بيع بالكريدي يحتاج رقم هاتف الزبون.';
      el.saleError.hidden = false;
      return;
    }
    for (var i = 0; i < state.cart.length; i++) {
      var line = state.cart[i];
      var fresh = state.products.filter(function (p) { return p.id === line.productId; })[0];
      if (!fresh || fresh.qty < line.qty) {
        el.saleError.textContent = '«' + line.name + '»: المتوفر ' + fmtNum(fresh ? fresh.qty : 0) + ' فقط.';
        el.saleError.hidden = false;
        return;
      }
    }

    el.saleSubmit.disabled = true;
    var lines = state.cart.map(function (l) { return { productId: l.productId, qty: l.qty }; });

    var customerStep;
    if (!name) {
      customerStep = Promise.resolve(null);
    } else if (existing) {
      if (phone && !existing.phone) {
        customerStep = db.updateCustomer(existing.id, { name: existing.name, phone: phone });
      } else {
        customerStep = Promise.resolve(existing);
      }
    } else {
      customerStep = db.addCustomer({ name: name, phone: phone });
    }

    customerStep.then(function (customer) {
      return db.addSale({
        lines: lines,
        source: state.sale ? state.sale.source : 'manual',
        paidAmount: paidNow,
        customerId: customer ? customer.id : null,
        customerName: customer ? customer.name : null,
        sellerId: state.member ? state.member.id : null,
        sellerName: state.member ? state.member.name : null
      });
    }).then(function (res) {
      el.dlgSale.close();
      state.cart = [];
      state.sale = null;
      return refresh().then(function () {
        var sale = res.sale;
        logAction('بيعة', saleTitle(sale) + ' · ' + fmtNum(sale.qty) + ' قطعة · ' + money(sale.total) + (sale.customerName ? ' · ' + sale.customerName : ''));
        var message = sale.lines.length > 1
          ? 'تم البيع: ' + fmtNum(sale.lines.length) + ' سلع · ' + money(sale.total)
          : 'تم البيع: ' + sale.name + ' × ' + fmtNum(sale.qty) + ' — المتبقي ' + fmtNum(res.product.qty);
        if (sale.customerName) message += ' · ' + sale.customerName;
        if (!sale.paid) message += ' · غير مدفوع';
        toast(message);
      });
    }).catch(function (err) {
      el.saleError.textContent = err && err.message ? err.message : 'تعذّر تسجيل البيع.';
      el.saleError.hidden = false;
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
    el.labelCopies.value = '1';
    el.dlgLabel.showModal();
  }

  function openPrint(code, copies) {
    var url = 'print.html' + (code ? '?code=' + encodeURIComponent(code) : '');
    if (copies && copies > 1) url += '&copies=' + copies;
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
      if (el.dlgSale.open) {
        if (addToCart(product)) toast('تزادت: ' + product.name);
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

    el.btnSettings.addEventListener('click', function () {
      db.listLog(40).then(function (rows) { state.log = rows; }).catch(function () {}).then(function () {
        renderSettings();
        el.dlgSettings.showModal();
      });
    });
    el.ownerUnlock.addEventListener('click', function () {
      var code = (el.ownerCodeInput.value || '').trim();
      if (code && code === state.ownerCode) {
        state.unlocked = true;
        el.ownerCodeError.hidden = true;
        el.ownerCodeInput.value = '';
        renderMoney();
        toast('مرحبا ' + (state.member ? state.member.name : ''));
      } else {
        el.ownerCodeError.hidden = false;
      }
    });
    Array.prototype.forEach.call(document.querySelectorAll('.period-btn'), function (btn) {
      btn.addEventListener('click', function () {
        state.period = btn.dataset.period;
        Array.prototype.forEach.call(document.querySelectorAll('.period-btn'), function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        renderMoney();
      });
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
      if (btn.dataset.act === 'restock') openRestockDialog(product);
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

    el.btnSuppliers.addEventListener('click', function () {
      renderSuppliers();
      setView('suppliers');
    });
    el.supBack.addEventListener('click', function () { setView('stock'); });
    el.archiveSearch.addEventListener('input', function () {
      state.archiveQuery = el.archiveSearch.value;
      renderArchive();
    });
    el.customersSearch.addEventListener('input', function () {
      state.customersQuery = el.customersSearch.value;
      renderCustomers();
    });
    el.formRestock.addEventListener('submit', submitRestock);
    el.purReceipt.addEventListener('click', function () {
      if (state.openSaleId) openReceipt(state.openSaleId);
    });
    el.purCancel.addEventListener('click', cancelPurchase);
    el.importFile.addEventListener('change', function () {
      var file = el.importFile.files && el.importFile.files[0];
      if (file) doImport(file);
      el.importFile.value = '';
    });
    el.formProduct.addEventListener('submit', submitProduct);
    el.formSale.addEventListener('submit', submitSale);
    el.cartAddBtn.addEventListener('click', function () {
      var id = el.cartProduct.value;
      if (!id) { el.cartProduct.focus(); return; }
      var product = state.products.filter(function (p) { return p.id === id; })[0];
      if (addToCart(product)) el.cartProduct.value = '';
    });
    el.cartProduct.addEventListener('change', function () {
      var id = el.cartProduct.value;
      if (!id) return;
      var product = state.products.filter(function (p) { return p.id === id; })[0];
      if (addToCart(product)) el.cartProduct.value = '';
    });
    el.fPhoto.addEventListener('change', function () {
      var file = el.fPhoto.files && el.fPhoto.files[0];
      if (!file) return;
      compressImage(file).then(function (data) {
        state.photoData = data;
        showPhotoPreview(data);
      }).catch(function (err) {
        showProductError(err && err.message ? err.message : 'تعذّر تحميل الصورة.');
      });
    });
    el.saleUnpaid.addEventListener('change', updateCreditFields);
    el.salePaidNow.addEventListener('input', updateDueLine);
    el.fCost.addEventListener('input', updatePriceWarn);
    el.fPrice.addEventListener('input', updatePriceWarn);
    el.saleCustomerSelect.addEventListener('change', function () {
      var id = el.saleCustomerSelect.value;
      var customer = state.customers.filter(function (c) { return c.id === id; })[0];
      if (customer) {
        el.saleCustomer.value = customer.name;
        el.saleCustomerPhone.value = customer.phone || '';
      } else {
        el.saleCustomer.value = '';
        el.saleCustomerPhone.value = '';
      }
      updateCustomerField();
    });
    el.saleCustomer.addEventListener('input', updateCustomerField);
    el.saleCustomer.addEventListener('change', updateCustomerField);
    el.labelPrintOne.addEventListener('click', function () {
      if (!state.labelProduct) return;
      var copies = Math.max(1, Math.min(30, Math.round(Number(el.labelCopies.value) || 1)));
      openPrint(state.labelProduct.code, copies);
    });

    el.custBack.addEventListener('click', function () {
      state.openCustomerId = null;
      setView('customers');
    });
    el.custEdit.addEventListener('click', openCustomerEdit);
    el.custCall.addEventListener('click', function (ev) {
      if (el.custCall.classList.contains('is-off')) {
        ev.preventDefault();
        toast('لا يوجد هاتف لهذا الزبون. أضفه من زر التعديل.');
      }
    });
    el.custWa.addEventListener('click', function (ev) {
      if (el.custWa.classList.contains('is-off')) {
        ev.preventDefault();
        toast('لا يوجد هاتف لهذا الزبون. أضفه من زر التعديل.');
      }
    });
    el.purToggle.addEventListener('click', togglePurchasePaid);
    el.formCustomerEdit.addEventListener('submit', submitCustomerEdit);

    Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function (btn) {
      btn.addEventListener('click', function () {
        var dlg = btn.closest('dialog');
        if (dlg) dlg.close();
      });
    });

    el.dlgProduct.addEventListener('close', function () { state.editingId = null; });
    el.dlgSale.addEventListener('close', function () { state.sale = null; });
    el.dlgPurchase.addEventListener('close', function () { state.openSaleId = null; });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && !el.scanner.hidden) closeScanner();
    });
  }

  function routeFromHash() {
    var hash = (location.hash || '').replace('#', '');
    if (hash === 'sell' || hash === 'archive' || hash === 'customers' || hash === 'stock' || hash === 'money' || hash === 'suppliers') {
      setView(hash);
    } else if (hash === 'customer') {
      setView('customers');
    } else {
      setView('money');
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
      views: {
        stock: $('view-stock'),
        sell: $('view-sell'),
        archive: $('view-archive'),
        money: $('view-money'),
        suppliers: $('view-suppliers'),
        customers: $('view-customers'),
        customer: $('view-customer')
      },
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
      customersStats: $('customers-stats'),
      customersList: $('customers-list'),
      customersEmpty: $('customers-empty'),
      custBack: $('cust-back'),
      custEdit: $('cust-edit'),
      custAvatar: $('cust-avatar'),
      custName: $('cust-name'),
      custSince: $('cust-since'),
      custCall: $('cust-call'),
      custWa: $('cust-wa'),
      custTiles: $('cust-tiles'),
      custInfo: $('cust-info'),
      custPurchases: $('cust-purchases'),
      custPurchasesEmpty: $('cust-purchases-empty'),
      btnAdd: $('btn-add'),
      btnPrintAll: $('btn-print-all'),
      btnSettings: $('btn-settings'),
      dlgSettings: $('dlg-settings'),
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
      fCost: $('f-cost'),
      fLow: $('f-low'),
      priceWarn: $('price-warn'),
      saleCustomerSelect: $('sale-customer-select'),
      salePaidWrap: $('sale-paid-wrap'),
      salePaidNow: $('sale-paid-now'),
      saleDue: $('sale-due'),
      labelCopies: $('label-copies'),
      moneyChartWrap: $('money-chart-wrap'),
      moneyChartTitle: $('money-chart-title'),
      moneyLock: $('money-lock'),
      moneyPeriod: $('money-period'),
      ownerCodeInput: $('owner-code'),
      ownerUnlock: $('owner-unlock'),
      ownerCodeError: $('owner-code-error'),
      settingsBody: $('settings-body'),
      fPhoto: $('f-photo'),
      photoPreview: $('photo-preview'),
      photoPickLabel: $('photo-pick-label'),
      cartLines: $('cart-lines'),
      cartEmpty: $('cart-empty'),
      cartProduct: $('cart-product'),
      cartAddBtn: $('cart-add-btn'),
      fSupplier: $('f-supplier'),
      supplierNames: $('supplier-names'),
      btnSuppliers: $('btn-suppliers'),
      supBack: $('sup-back'),
      suppliersList: $('suppliers-list'),
      suppliersEmpty: $('suppliers-empty'),
      restocksList: $('restocks-list'),
      restocksEmpty: $('restocks-empty'),
      dlgRestock: $('dlg-restock'),
      formRestock: $('form-restock'),
      restockTitle: $('restock-title'),
      rQty: $('r-qty'),
      rCost: $('r-cost'),
      rSupplier: $('r-supplier'),
      rDate: $('r-date'),
      restockError: $('restock-error'),
      archiveSearch: $('archive-search'),
      customersSearch: $('customers-search'),
      purReceipt: $('pur-receipt'),
      purCancel: $('pur-cancel'),
      importFile: $('import-file'),
      moneyTiles: $('money-tiles'),
      moneyItems: $('money-items'),
      moneyEmpty: $('money-empty'),
      moneySales: $('money-sales'),
      moneyChart: $('money-chart'),
      moneyAxis: $('money-axis'),
      moneyChartNote: $('money-chart-note'),
      saleProfit: $('sale-profit'),
      fQty: $('f-qty'),
      productError: $('product-error'),
      productSubmit: $('product-submit'),
      dlgSale: $('dlg-sale'),
      formSale: $('form-sale'),
      saleTotal: $('sale-total'),
      saleError: $('sale-error'),
      saleSubmit: $('sale-submit'),
      saleUnpaid: $('sale-unpaid'),
      saleCustomer: $('sale-customer'),
      saleCustomerPhone: $('sale-customer-phone'),
      salePhoneWrap: $('sale-phone-wrap'),
      saleCustomerHint: $('sale-customer-hint'),
      customerNames: $('customer-names'),
      dlgPurchase: $('dlg-purchase'),
      purName: $('pur-name'),
      purMeta: $('pur-meta'),
      purRows: $('pur-rows'),
      purToggle: $('pur-toggle'),
      purError: $('pur-error'),
      dlgCustomerEdit: $('dlg-customer-edit'),
      formCustomerEdit: $('form-customer-edit'),
      ceName: $('ce-name'),
      cePhone: $('ce-phone'),
      ceError: $('ce-error'),
      dlgLabel: $('dlg-label'),
      labelPreview: $('label-preview'),
      labelPrintOne: $('label-print-one'),
      toast: $('toast')
    };

    wire();
    routeFromHash();
    seedIfEmpty().then(function (didSeed) {
      return loadTeam().then(function () {
        return refresh().then(function () {
          if (didSeed) toast('ست سلع تجريبية جاهزة للتجربة');
        });
      });
    });
    registerServiceWorker();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

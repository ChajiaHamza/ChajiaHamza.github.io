/* طبقة التخزين — كل شيء يمر من هنا.
 *
 * اليوم: IndexedDB على هذا الجهاز فقط (بدون حساب، ويعمل بلا إنترنت).
 * لاحقاً (قاعدة بيانات مشتركة بين عدة هواتف): نفس الدوال الست تُكتب مرة أخرى
 * فوق REST، ويُبدَّل السطر الأخير فقط. الشكل المقترح للخادم:
 *   GET  /products            -> Product[]
 *   POST /products            -> Product
 *   PATCH /products/:id       -> Product
 *   GET  /sales               -> Sale[]
 *   POST /sales {productId, qty} -> {sale, product}   (الخادم ينقص المخزون)
 *   GET  /products?code=...   -> Product | 404
 * بذلك يبقى المخزون واحداً لكل الهواتف، ويمكن للتطبيق أن يحفظ البيع محلياً
 * ويصيفطه عند رجوع الاتصال.
 */
(function (global) {
  'use strict';

  var DB_NAME = 'tissa-stock';
  var DB_VERSION = 7;
  var dbPromise = null;

  var CODE_PREFIX = 'TSA-';
  var CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // بلا 0/O/1/I لتجنب الالتباس

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      var req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains('products')) {
          var products = db.createObjectStore('products', { keyPath: 'id' });
          products.createIndex('code', 'code', { unique: true });
          products.createIndex('createdAt', 'createdAt');
        }
        if (!db.objectStoreNames.contains('sales')) {
          var sales = db.createObjectStore('sales', { keyPath: 'id' });
          sales.createIndex('at', 'at');
          sales.createIndex('productId', 'productId');
          sales.createIndex('customerId', 'customerId');
        }
        if (!db.objectStoreNames.contains('customers')) {
          var customers = db.createObjectStore('customers', { keyPath: 'id' });
          customers.createIndex('name', 'name');
          customers.createIndex('createdAt', 'createdAt');
        }
        if (!db.objectStoreNames.contains('codes')) {
          db.createObjectStore('codes', { keyPath: 'code' });
        }
        if (!db.objectStoreNames.contains('restocks')) {
          var restocks = db.createObjectStore('restocks', { keyPath: 'id' });
          restocks.createIndex('at', 'at');
          restocks.createIndex('productId', 'productId');
        }
        if (!db.objectStoreNames.contains('team')) {
          var team = db.createObjectStore('team', { keyPath: 'id' });
          team.createIndex('createdAt', 'createdAt');
        }
        if (!db.objectStoreNames.contains('log')) {
          var log = db.createObjectStore('log', { keyPath: 'id' });
          log.createIndex('at', 'at');
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('payments')) {
          var payments = db.createObjectStore('payments', { keyPath: 'id' });
          payments.createIndex('customerId', 'customerId');
          payments.createIndex('at', 'at');
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
      req.onblocked = function () { reject(new Error('قاعدة البيانات مشغولة في نافذة أخرى.')); };
    });
    return dbPromise;
  }

  function run(storeName, mode, work) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(storeName, mode);
        var store = tx.objectStore(storeName);
        var out;
        try {
          out = work(store);
        } catch (err) {
          reject(err);
          return;
        }
        tx.oncomplete = function () { resolve(out && out.result !== undefined ? out.result : out); };
        tx.onerror = function () { reject(tx.error); };
        tx.onabort = function () { reject(tx.error || new Error('أُلغيت العملية.')); };
      });
    });
  }

  function getAll(storeName) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(storeName, 'readonly');
        var req = tx.objectStore(storeName).getAll();
        req.onsuccess = function () { resolve(req.result || []); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  var DEVICE_KEY = 'tissa-device';

  function deviceId() {
    var id = null;
    try { id = global.localStorage.getItem(DEVICE_KEY); } catch (e) {}
    if (!id) {
      var rnd = '';
      var chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
      for (var i = 0; i < 4; i++) rnd += chars[Math.floor(Math.random() * chars.length)];
      id = 'H-' + rnd;
      try { global.localStorage.setItem(DEVICE_KEY, id); } catch (e) {}
    }
    return id;
  }

  function markLabelsPrinted(items) {
    return listProducts().then(function (products) {
      var byId = {};
      products.forEach(function (p) { byId[p.id] = p; });
      var chain = Promise.resolve();
      (items || []).forEach(function (item) {
        chain = chain.then(function () {
          var p = byId[item.id];
          if (!p) return null;
          var next = normalizeProduct({
            id: p.id, code: p.code, name: p.name, price: p.price, cost: p.cost,
            photo: p.photo, lowAt: p.lowAt, qty: p.qty,
            labelPrice: p.price,
            createdAt: p.createdAt, updatedAt: new Date().toISOString()
          });
          return run('products', 'readwrite', function (store) { store.put(next); return next; });
        });
      });
      return chain;
    });
  }

  function uid() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') return global.crypto.randomUUID();
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function randomCode() {
    var bytes = new Uint8Array(6);
    if (global.crypto && global.crypto.getRandomValues) {
      global.crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    var code = '';
    for (var j = 0; j < bytes.length; j++) code += CODE_ALPHABET[bytes[j] % CODE_ALPHABET.length];
    return CODE_PREFIX + code;
  }

  function usedCodes() {
    return getAll('codes').then(function (rows) {
      var used = {};
      rows.forEach(function (r) { used[r.code] = true; });
      return used;
    });
  }

  function uniqueCode() {
    return Promise.all([listProducts(), usedCodes()]).then(function (res) {
      var used = res[1];
      res[0].forEach(function (p) { used[p.code] = true; });
      var code = randomCode();
      var guard = 0;
      while (used[code] && guard++ < 200) code = randomCode();
      return code;
    });
  }

  function normalizeProduct(row) {
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      price: Number(row.price) || 0,
      cost: Number(row.cost) || 0,
      photo: row.photo || null,
      lowAt: row.lowAt === undefined || row.lowAt === null ? 3 : Math.max(0, Math.round(Number(row.lowAt) || 0)),
      labelPrice: row.labelPrice === undefined ? null : row.labelPrice,
      supplier: row.supplier || '',
      qty: Math.max(0, Math.round(Number(row.qty) || 0)),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt
    };
  }

  /* ---------- المنتجات ---------- */

  function listProducts() {
    return getAll('products').then(function (rows) {
      return rows.map(normalizeProduct).sort(function (a, b) {
        return String(a.createdAt) < String(b.createdAt) ? 1 : -1;
      });
    });
  }

  function getProduct(id) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction('products', 'readonly');
        var req = tx.objectStore('products').get(id);
        req.onsuccess = function () { resolve(req.result ? normalizeProduct(req.result) : null); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function findByCode(code) {
    var wanted = String(code || '').trim().toUpperCase();
    if (!wanted) return Promise.resolve(null);
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction('products', 'readonly');
        var req = tx.objectStore('products').index('code').get(wanted);
        req.onsuccess = function () { resolve(req.result ? normalizeProduct(req.result) : null); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function addProduct(data) {
    var now = new Date().toISOString();
    return uniqueCode().then(function (code) {
      var product = normalizeProduct({
        id: uid(),
        code: code,
        name: String(data.name || '').trim(),
        price: data.price,
        cost: data.cost,
        photo: data.photo || null,
        lowAt: data.lowAt,
        supplier: data.supplier || '',
        labelPrice: null,
        qty: data.qty,
        createdAt: now,
        updatedAt: now
      });
      return openDb().then(function (db) {
        return new Promise(function (resolve, reject) {
          var tx = db.transaction(['products', 'codes'], 'readwrite');
          tx.objectStore('products').add(product);
          // الرمز يُسجَّل نهائياً هنا: لا يُعاد استعماله حتى لو حُذفت السلعة
          tx.objectStore('codes').put({ code: product.code, productId: product.id, at: new Date().toISOString() });
          tx.oncomplete = function () { resolve(product); };
          tx.onerror = function () { reject(tx.error); };
        });
      });
    });
  }

  function updateProduct(id, patch) {
    return getProduct(id).then(function (current) {
      if (!current) throw new Error('السلعة غير موجودة.');
      var next = normalizeProduct({
        id: current.id,
        code: current.code,
        name: patch.name !== undefined ? patch.name : current.name,
        price: patch.price !== undefined ? patch.price : current.price,
        cost: patch.cost !== undefined ? patch.cost : current.cost,
        photo: patch.photo !== undefined ? patch.photo : current.photo,
        lowAt: patch.lowAt !== undefined ? patch.lowAt : current.lowAt,
        supplier: patch.supplier !== undefined ? patch.supplier : current.supplier,
        labelPrice: patch.labelPrice !== undefined ? patch.labelPrice : current.labelPrice,
        qty: patch.qty !== undefined ? patch.qty : current.qty,
        createdAt: current.createdAt,
        updatedAt: new Date().toISOString()
      });
      return run('products', 'readwrite', function (store) {
        store.put(next);
        return next;
      });
    });
  }

  function deleteProduct(id) {
    return run('products', 'readwrite', function (store) {
      store.delete(id); // الرمز يبقى في مخزن codes ولا يُستعمل مرة أخرى
      return true;
    });
  }

  /* ---------- المبيعات ---------- */

  function normalizeSale(row) {
    var sale = {
      id: row.id,
      productId: row.productId,
      code: row.code,
      name: row.name,
      unitPrice: Number(row.unitPrice) || 0,
      unitCost: Number(row.unitCost) || 0,
      profit: Number(row.profit) || 0,
      qty: Number(row.qty) || 0,
      total: Number(row.total) || 0,
      title: row.title || null,
      itemCount: Number(row.itemCount) || (Array.isArray(row.lines) ? row.lines.length : 1),
      lines: Array.isArray(row.lines) ? row.lines.map(function (l) {
        return {
          productId: l.productId,
          code: l.code,
          name: l.name,
          unitPrice: Number(l.unitPrice) || 0,
          unitCost: Number(l.unitCost) || 0,
          qty: Number(l.qty) || 0,
          total: Number(l.total) || 0,
          profit: Number(l.profit) || 0
        };
      }) : [],
      at: row.at,
      source: row.source === 'scan' ? 'scan' : 'manual',
      customerId: row.customerId || null,
      customerName: row.customerName || null,
      sellerId: row.sellerId || null,
      sellerName: row.sellerName || null,
      cancelled: !!row.cancelled,
      cancelledAt: row.cancelledAt || null,
      cancelledBy: row.cancelledBy || null,
      paidAmount: row.paidAmount !== undefined && row.paidAmount !== null
        ? Number(row.paidAmount)
        : (row.paid === false ? 0 : Number(row.total) || 0),
      deviceId: row.deviceId || null
    };
    sale.paid = sale.paidAmount >= sale.total - 0.005;
    sale.remaining = Math.max(0, Math.round((sale.total - sale.paidAmount) * 100) / 100);
    sale.paidAt = row.paidAt || null;
    return sale;
  }

  function listSales() {
    return getAll('sales').then(function (rows) {
      return rows.map(normalizeSale).sort(function (a, b) {
        return String(a.at) < String(b.at) ? 1 : -1;
      });
    });
  }

  function setSalePaid(saleId, paid) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction('sales', 'readwrite');
        var store = tx.objectStore('sales');
        var req = store.get(saleId);
        req.onsuccess = function () {
          var sale = req.result;
          if (!sale) { reject(new Error('البيعة غير موجودة.')); return; }
          sale.paidAmount = paid ? sale.total : 0;
          sale.paidAt = paid ? new Date().toISOString() : null;
          store.put(sale);
        };
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  }

  function updateCustomer(id, patch) {
    return listCustomers().then(function (customers) {
      var current = customers.filter(function (c) { return c.id === id; })[0];
      if (!current) throw new Error('الزبون غير موجود.');
      var next = {
        id: current.id,
        name: normalizeName(patch.name !== undefined ? patch.name : current.name),
        phone: String(patch.phone !== undefined ? patch.phone : current.phone || '').trim(),
        createdAt: current.createdAt
      };
      return run('customers', 'readwrite', function (store) {
        store.put(next);
        return next;
      });
    });
  }

  function addSale(input) {
    var linesIn = Array.isArray(input.lines) && input.lines.length
      ? input.lines.map(function (l) {
          return { productId: l.productId, qty: Math.max(1, Math.round(Number(l.qty) || 1)) };
        })
      : [{ productId: input.productId, qty: Math.max(1, Math.round(Number(input.qty) || 1)) }];

    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(['products', 'sales'], 'readwrite');
        var products = tx.objectStore('products');
        var sales = tx.objectStore('sales');
        var got = [];
        var pending = linesIn.length;
        var aborted = false;

        function finish() {
          try {
            var at = new Date().toISOString();
            var lines = [];
            var updates = [];
            var total = 0;
            var profit = 0;
            var qtyTotal = 0;
            for (var i = 0; i < got.length; i++) {
              var product = got[i].product;
              var qty = got[i].qty;
              if (!product) throw new Error('السلعة غير موجودة.');
              if (product.qty < qty) {
                throw new Error('«' + product.name + '»: الكمية المتوفرة ' + product.qty + ' فقط.');
              }
              var lineTotal = Math.round(product.price * qty * 100) / 100;
              var lineProfit = Math.round((product.price - product.cost) * qty * 100) / 100;
              lines.push({
                productId: product.id,
                code: product.code,
                name: product.name,
                unitPrice: product.price,
                unitCost: product.cost,
                qty: qty,
                total: lineTotal,
                profit: lineProfit
              });
              total += lineTotal;
              profit += lineProfit;
              qtyTotal += qty;
              updates.push(normalizeProduct({
                id: product.id,
                code: product.code,
                name: product.name,
                price: product.price,
                cost: product.cost,
                photo: product.photo,
                lowAt: product.lowAt,
                supplier: product.supplier,
                labelPrice: product.labelPrice,
                qty: product.qty - qty,
                createdAt: product.createdAt,
                updatedAt: at
              }));
            }
            var first = lines[0];
            total = Math.round(total * 100) / 100;
            profit = Math.round(profit * 100) / 100;
            var title = lines.length === 1 ? first.name : first.name + ' +' + (lines.length - 1);
            var paid = input.paidAmount !== undefined ? Number(input.paidAmount) : total;
            var sale = {
              id: uid(),
              productId: first.productId,
              code: first.code,
              name: first.name,
              title: title,
              unitPrice: first.unitPrice,
              unitCost: first.unitCost,
              qty: qtyTotal,
              itemCount: lines.length,
              lines: lines,
              total: total,
              profit: profit,
              at: at,
              source: input.source === 'scan' ? 'scan' : 'manual',
              customerId: input.customerId || null,
              customerName: input.customerName || null,
              sellerId: input.sellerId || null,
              sellerName: input.sellerName || null,
              paidAmount: Math.max(0, Math.min(total, Number(paid) || 0)),
              deviceId: deviceId(),
              paidAt: null
            };
            sales.add(sale);
            updates.forEach(function (u) { products.put(u); });
            tx.oncomplete = function () { resolve({ sale: sale, products: updates, product: updates[0] }); };
          } catch (err) {
            aborted = true;
            try { tx.abort(); } catch (e) {}
            reject(err);
          }
        }

        linesIn.forEach(function (line, i) {
          var req = products.get(line.productId);
          req.onsuccess = function () {
            if (aborted) return;
            got[i] = { product: req.result, qty: line.qty };
            pending--;
            if (pending === 0) finish();
          };
          req.onerror = function () { reject(req.error); };
        });
        tx.onerror = function () { if (!aborted) reject(tx.error); };
        tx.onabort = function () { if (!aborted) reject(tx.error || new Error('أُلغيت العملية.')); };
      });
    });
  }


  /* ---------- إلغاء بيعة ---------- */

  function cancelSale(saleId, member) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(['sales', 'products'], 'readwrite');
        var sales = tx.objectStore('sales');
        var products = tx.objectStore('products');
        var getSale = sales.get(saleId);
        getSale.onsuccess = function () {
          var sale = getSale.result;
          if (!sale) { reject(new Error('البيعة غير موجودة.')); return; }
          if (sale.cancelled) { reject(new Error('هذه البيعة ملغاة.')); return; }
          sale.cancelled = true;
          sale.cancelledAt = new Date().toISOString();
          sale.cancelledBy = member ? member.name : null;
          sales.put(sale);
          var lines = Array.isArray(sale.lines) && sale.lines.length
            ? sale.lines
            : [{ productId: sale.productId, qty: sale.qty }];
          lines.forEach(function (line) {
            var getProduct = products.get(line.productId);
            getProduct.onsuccess = function () {
              var product = getProduct.result;
              if (product) {
                product.qty = (Number(product.qty) || 0) + (Number(line.qty) || 0);
                product.updatedAt = new Date().toISOString();
                products.put(product);
              }
            };
          });
        };
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error); };
        tx.onabort = function () { reject(tx.error || new Error('أُلغيت العملية.')); };
      });
    });
  }

  /* ---------- التوريد ---------- */

  function listRestocks() {
    return getAll('restocks').then(function (rows) {
      return rows.sort(function (a, b) { return String(a.at) < String(b.at) ? 1 : -1; });
    });
  }

  function addRestock(input) {
    var qty = Math.max(1, Math.round(Number(input.qty) || 0));
    var cost = Math.max(0, Number(input.cost) || 0);
    var at = input.at || new Date().toISOString();
    return getProduct(input.productId).then(function (product) {
      if (!product) throw new Error('السلعة غير موجودة.');
      var row = {
        id: uid(),
        productId: product.id,
        productName: product.name,
        qty: qty,
        cost: cost,
        supplier: String(input.supplier || product.supplier || '').trim(),
        at: at,
        memberName: input.memberName || ''
      };
      var updated = normalizeProduct({
        id: product.id, code: product.code, name: product.name,
        price: product.price, cost: cost > 0 ? cost : product.cost,
        photo: product.photo, lowAt: product.lowAt, supplier: row.supplier || product.supplier,
        labelPrice: product.labelPrice,
        qty: product.qty + qty,
        createdAt: product.createdAt, updatedAt: new Date().toISOString()
      });
      return openDb().then(function (db) {
        return new Promise(function (resolve, reject) {
          var tx = db.transaction(['products', 'restocks'], 'readwrite');
          tx.objectStore('products').put(updated);
          tx.objectStore('restocks').add(row);
          tx.oncomplete = function () { resolve({ restock: row, product: updated }); };
          tx.onerror = function () { reject(tx.error); };
        });
      });
    });
  }

  /* ---------- النسخ الاحتياطي ---------- */

  var BACKUP_STORES = ['products', 'sales', 'customers', 'payments', 'team', 'log', 'settings', 'restocks', 'codes'];

  function exportAll() {
    return openDb().then(function (db) {
      var out = { app: 'hanouti', version: DB_VERSION, exportedAt: new Date().toISOString(), data: {} };
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(BACKUP_STORES, 'readonly');
        BACKUP_STORES.forEach(function (name) {
          var req = tx.objectStore(name).getAll();
          req.onsuccess = function () { out.data[name] = req.result || []; };
        });
        tx.oncomplete = function () { resolve(out); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  }

  function importAll(payload) {
    if (!payload || !payload.data) return Promise.reject(new Error('الملف غير صالح.'));
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(BACKUP_STORES, 'readwrite');
        BACKUP_STORES.forEach(function (name) {
          var store = tx.objectStore(name);
          store.clear();
          var rows = payload.data[name];
          if (Array.isArray(rows)) {
            rows.forEach(function (row) {
              if (name === 'settings') {
                if (row && row.key !== undefined) store.put(row);
              } else {
                store.put(row);
              }
            });
          }
        });
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error); };
        tx.onabort = function () { reject(tx.error || new Error('تعذّر الاستيراد.')); };
      });
    });
  }

  /* ---------- الفريق والسجل ---------- */

  function listTeam() {
    return getAll('team').then(function (rows) {
      return rows.sort(function (a, b) { return String(a.createdAt) < String(b.createdAt) ? -1 : 1; });
    });
  }

  function addMember(data) {
    var member = {
      id: uid(),
      name: normalizeName(data.name),
      role: data.role === 'owner' ? 'owner' : 'seller',
      createdAt: new Date().toISOString()
    };
    return run('team', 'readwrite', function (store) { store.add(member); return member; });
  }

  function removeMember(id) {
    return run('team', 'readwrite', function (store) { store.delete(id); return true; });
  }

  function getSetting(key) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction('settings', 'readonly');
        var req = tx.objectStore('settings').get(key);
        req.onsuccess = function () { resolve(req.result ? req.result.value : null); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function setSetting(key, value) {
    return run('settings', 'readwrite', function (store) {
      store.put({ key: key, value: value });
      return value;
    });
  }

  function addLog(entry) {
    var row = {
      id: uid(),
      at: new Date().toISOString(),
      memberId: entry.memberId || null,
      memberName: entry.memberName || '',
      action: entry.action || '',
      detail: entry.detail || ''
    };
    return run('log', 'readwrite', function (store) { store.add(row); return row; });
  }

  function listLog(limit) {
    return getAll('log').then(function (rows) {
      rows.sort(function (a, b) { return String(a.at) < String(b.at) ? 1 : -1; });
      return limit ? rows.slice(0, limit) : rows;
    });
  }

  /* ---------- الزبناء ---------- */

  function normalizeName(value) {
    return String(value || '').trim().replace(/\s+/g, ' ');
  }

  function listCustomers() {
    return getAll('customers').then(function (rows) {
      return rows.map(function (c) {
        return { id: c.id, name: c.name, phone: c.phone || '', createdAt: c.createdAt };
      }).sort(function (a, b) {
        return String(a.createdAt) < String(b.createdAt) ? 1 : -1;
      });
    });
  }

  function findCustomerByName(name) {
    var wanted = normalizeName(name).toLowerCase();
    if (!wanted) return Promise.resolve(null);
    return listCustomers().then(function (customers) {
      for (var i = 0; i < customers.length; i++) {
        if (customers[i].name.toLowerCase() === wanted) return customers[i];
      }
      return null;
    });
  }

  function addCustomer(data) {
    var customer = {
      id: uid(),
      name: normalizeName(data.name),
      phone: String(data.phone || '').trim(),
      createdAt: new Date().toISOString()
    };
    return run('customers', 'readwrite', function (store) {
      store.add(customer);
      return customer;
    });
  }

  function listPayments() {
    return getAll('payments').then(function (rows) {
      return rows.sort(function (a, b) { return String(a.at) < String(b.at) ? 1 : -1; });
    });
  }

  function addPayment(input) {
    var amount = Math.round(Number(input.amount) * 100) / 100;
    if (!isFinite(amount) || amount <= 0) {
      return Promise.reject(new Error('اكتب المبلغ المدفوع.'));
    }
    var payment = {
      id: uid(),
      customerId: input.customerId,
      amount: amount,
      at: new Date().toISOString()
    };
    return run('payments', 'readwrite', function (store) {
      store.add(payment);
      return payment;
    });
  }

  global.TissaDb = {
    listProducts: listProducts,
    getProduct: getProduct,
    findByCode: findByCode,
    addProduct: addProduct,
    updateProduct: updateProduct,
    deleteProduct: deleteProduct,
    listSales: listSales,
    addSale: addSale,
    listCustomers: listCustomers,
    findCustomerByName: findCustomerByName,
    addCustomer: addCustomer,
    listPayments: listPayments,
    addPayment: addPayment,
    setSalePaid: setSalePaid,
    markLabelsPrinted: markLabelsPrinted,
    deviceId: deviceId,
    cancelSale: cancelSale,
    listRestocks: listRestocks,
    addRestock: addRestock,
    exportAll: exportAll,
    importAll: importAll,
    listTeam: listTeam,
    addMember: addMember,
    removeMember: removeMember,
    getSetting: getSetting,
    setSetting: setSetting,
    addLog: addLog,
    listLog: listLog,
    updateCustomer: updateCustomer
  };
})(window);

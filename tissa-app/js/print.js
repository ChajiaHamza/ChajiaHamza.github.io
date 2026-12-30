/* ورقة الملصقات */
(function () {
  'use strict';

  function qrSvg(text) {
    var qr = window.qrcode(0, 'M');
    qr.addData(String(text));
    qr.make();
    return qr.createSvgTag({ cellSize: 4, margin: 3, scalable: true });
  }

  function money(value) {
    var v = Math.round((Number(value) || 0) * 100) / 100;
    var whole = Math.floor(Math.abs(v));
    var frac = Math.round((Math.abs(v) - whole) * 100);
    var out = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    if (frac) out += '.' + (frac < 10 ? '0' + frac : String(frac));
    return (v < 0 ? '-' : '') + out + ' د.م.';
  }

  function label(product) {
    var wrap = document.createElement('div');
    wrap.className = 'label';

    var qr = document.createElement('div');
    qr.className = 'label-qr';
    qr.innerHTML = qrSvg(product.code);

    var body = document.createElement('div');
    body.className = 'label-body';

    var name = document.createElement('div');
    name.className = 'label-name';
    name.textContent = product.name;

    var price = document.createElement('div');
    price.className = 'label-price';
    price.textContent = money(product.price);

    var code = document.createElement('div');
    code.className = 'label-code';
    code.textContent = product.code;

    body.appendChild(name);
    body.appendChild(price);
    body.appendChild(code);
    wrap.appendChild(qr);
    wrap.appendChild(body);
    return wrap;
  }

  function init() {
    var params = new URLSearchParams(location.search);
    var only = params.get('code');
    var copies = Math.max(1, Math.min(30, Math.round(Number(params.get('copies')) || 1)));
    var sheet = document.getElementById('sheet');
    var count = document.getElementById('sheet-count');
    var empty = document.getElementById('empty');
    var printBtn = document.getElementById('btn-print');

    var rendered = [];
    printBtn.addEventListener('click', function () {
      var mark = window.TissaDb && window.TissaDb.markLabelsPrinted
        ? window.TissaDb.markLabelsPrinted(rendered)
        : Promise.resolve();
      mark.catch(function () {}).then(function () { window.print(); });
    });

    window.TissaDb.listProducts().then(function (products) {
      var items = products;
      if (only) {
        items = products.filter(function (p) { return p.code === only; });
        document.getElementById('sheet-title').textContent = items.length ? 'ملصق: ' + items[0].name : 'ملصق';
      }
      if (!items.length) {
        empty.hidden = false;
        count.textContent = '';
        printBtn.disabled = true;
        return;
      }
      items.forEach(function (p) {
        var times = only ? copies : 1;
        for (var i = 0; i < times; i++) sheet.appendChild(label(p));
        rendered.push({ id: p.id });
      });
      var totalLabels = only ? items.length * copies : items.length;
      var pages = Math.ceil(totalLabels / 8);
      count.textContent = totalLabels + ' ملصق · ' + pages + (pages === 1 ? ' صفحة' : ' صفحات');
    }).catch(function () {
      empty.hidden = false;
      empty.textContent = 'تعذّر قراءة المخزون على هذا الجهاز.';
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

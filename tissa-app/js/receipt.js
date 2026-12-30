/* وصل البيع */
(function () {
  'use strict';

  function fmtNum(value) {
    var v = Math.round((Number(value) || 0) * 100) / 100;
    var whole = Math.floor(Math.abs(v));
    var frac = Math.round((Math.abs(v) - whole) * 100);
    var out = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    if (frac) out += '.' + (frac < 10 ? '0' + frac : String(frac));
    return (v < 0 ? '-' : '') + out;
  }

  function money(v) { return fmtNum(v) + ' د.م.'; }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function stamp(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear() + ' · ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function row(label, value, cls) {
    var div = document.createElement('div');
    div.className = 'rrow' + (cls ? ' ' + cls : '');
    var l = document.createElement('span');
    l.className = 'rlabel';
    l.textContent = label;
    var v = document.createElement('span');
    v.className = 'rvalue';
    v.textContent = value;
    div.appendChild(l);
    div.appendChild(v);
    return div;
  }

  function init() {
    var params = new URLSearchParams(location.search);
    var id = params.get('id');
    var paper = document.getElementById('paper');
    var empty = document.getElementById('empty');
    var printBtn = document.getElementById('btn-print');

    printBtn.addEventListener('click', function () { window.print(); });

    if (!id) { empty.hidden = false; printBtn.disabled = true; return; }

    Promise.all([
      window.TissaDb.listSales(),
      window.TissaDb.getSetting('shopName')
    ]).then(function (res) {
      var sale = res[0].filter(function (s) { return s.id === id; })[0];
      var shop = res[1] || 'حانوتي';
      if (!sale) {
        empty.hidden = false;
        printBtn.disabled = true;
        return;
      }
      document.getElementById('receipt-sub').textContent = stamp(sale.at);

      var head = document.createElement('div');
      head.className = 'rhead';
      var name = document.createElement('h1');
      name.textContent = shop;
      head.appendChild(name);
      var sub = document.createElement('p');
      sub.textContent = 'وصل بيع';
      head.appendChild(sub);
      paper.appendChild(head);

      var lines = document.createElement('div');
      lines.className = 'rlines';
      var saleLines = Array.isArray(sale.lines) && sale.lines.length
        ? sale.lines
        : [{ name: sale.name, qty: sale.qty, unitPrice: sale.unitPrice, total: sale.total }];
      if (saleLines.length === 1) {
        lines.appendChild(row('السلعة', saleLines[0].name));
        lines.appendChild(row('الكمية', fmtNum(saleLines[0].qty)));
        lines.appendChild(row('ثمن الوحدة', money(saleLines[0].unitPrice)));
      } else {
        saleLines.forEach(function (l) {
          lines.appendChild(row(l.name + ' × ' + fmtNum(l.qty), money(l.total)));
        });
        lines.appendChild(row('عدد القطع', fmtNum(sale.qty)));
      }
      lines.appendChild(row('المجموع', money(sale.total), 'strong'));
      lines.appendChild(row('المدفوع', money(sale.paidAmount)));
      lines.appendChild(row('الباقي', money(sale.remaining || 0), sale.remaining > 0 ? 'due' : ''));
      if (sale.customerName) lines.appendChild(row('الزبون', sale.customerName));
      if (sale.sellerName) lines.appendChild(row('البائع', sale.sellerName));
      lines.appendChild(row('التاريخ', stamp(sale.at)));
      if (sale.cancelled) lines.appendChild(row('الحالة', 'ملغاة', 'due'));
      paper.appendChild(lines);

      var foot = document.createElement('p');
      foot.className = 'rfoot';
      foot.textContent = sale.cancelled ? 'هذه البيعة ملغاة.' : 'شكراً لزيارتكم.';
      paper.appendChild(foot);
    }).catch(function () {
      empty.hidden = false;
      printBtn.disabled = true;
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

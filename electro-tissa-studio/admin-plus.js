/* ============================================================
   ELECTRO TISSA — store #2 · admin, phase two
   Customers, discount codes, printable slip, CSV/XLSX import,
   bulk price change. Loaded after admin.js and shares its state.
   ============================================================ */

const CODES_KEY = "et3-codes";
const BULK_UNDO_KEY = "et3-bulk-undo";

/* ---------------- discount codes ---------------- */
function readCodes(){
  const raw = readLS(CODES_KEY, []);
  return (Array.isArray(raw) ? raw : []).filter(c => c && c.code).map(c => ({
    code: String(c.code).toUpperCase().trim(),
    type: c.type === "amount" ? "amount" : "percent",
    value: Math.max(0, Number(c.value) || 0),
    min: Math.max(0, Number(c.min) || 0),
    on: c.on !== false
  }));
}
function saveCodes(list){
  try { writeLS(CODES_KEY, list); return true; } catch { toast("تعذّر حفظ الرموز."); return false; }
}
function codeText(c){
  const v = c.type === "percent" ? `${c.value}%` : `${c.value} د.م`;
  return c.min ? `${v} · أدنى مجموع ${c.min} د.م` : `${v} · بدون حد أدنى`;
}
function renderCodes(){
  const box = $("#codeList");
  if (!box) return;
  const list = readCodes();
  if (!list.length){
    box.innerHTML = `<div class="adm-empty">${ico("copy")}<b>لا توجد رموز بعد</b><p>أضف رمزًا ليستعمله الزبون في سلة المتجر.</p></div>`;
    paintIcons(box);
    return;
  }
  box.innerHTML = list.map(c => `
  <article class="prow code-row" data-code="${esc(c.code)}">
    <div class="prow-main">
      <b class="prow-name ltr">${esc(c.code)}</b>
      <div class="prow-meta"><span>${esc(codeText(c))}</span></div>
    </div>
    <div class="prow-acts">
      <button type="button" class="mini ${c.on ? "is-on" : "is-off"}" data-toggle="${esc(c.code)}">${c.on ? "مُفعّل" : "موقوف"}</button>
      <button type="button" class="mini danger" data-delcode="${esc(c.code)}">${ico("trash")}<span>حذف</span></button>
    </div>
  </article>`).join("");
  paintIcons(box);
}

/* ---------------- customers ---------------- */
let custQ = "";
/* one key per person: the last nine digits of the phone, or the name when
   there is no usable number. Shared by the list and the customer page so a
   card always opens the records it was built from. */
function custKeyOf(name, phone){
  const d = String(phone || "").replace(/\D/g, "");
  if (d) return d.slice(-9);
  const n = String(name || "").trim().toLowerCase();
  return n ? "x" + n : "";
}
function customerRows(){
  const map = new Map();
  const add = (name, phone, city, ts, total, extra) => {
    const key = custKeyOf(name, phone);
    if (!key) return;
    let c = map.get(key);
    if (!c){ c = { key, phone: String(phone || ""), name: name || "", city: city || "", count: 0, spent: 0, due: 0, last: 0 }; map.set(key, c); }
    c.count += 1;
    c.spent += Number(total) || 0;
    if (extra && extra.due) c.due += extra.due;
    if (ts >= c.last){
      c.last = ts;
      c.name = name || c.name;
      c.phone = String(phone || c.phone);
      c.city = city || c.city;
    }
  };
  loadOrders().forEach(o => {
    if (stKey(o) === "cancel"){ add(o.name, o.phone, o.city, o.ts, 0); return; }
    add(o.name, o.phone, o.city, o.ts, Number(o.total) || 0);
  });
  if (typeof readSales === "function"){
    readSales().forEach(s => add(s.customer, s.phone, "", s.ts, Number(s.total) || 0));
  }
  if (typeof readInstallments === "function"){
    readInstallments().forEach(s => add(s.name, s.phone, "", s.date, Number(s.total) || 0, { due: dueOf(s) }));
  }
  return [...map.values()].sort((a, b) => b.last - a.last);
}

function renderCustomers(){
  const box = $("#custList");
  if (!box) return;
  const q = custQ.trim().toLowerCase();
  const all = customerRows();
  const list = q ? all.filter(c => c.name.toLowerCase().includes(q) || String(c.phone).includes(q)) : all;
  const cnt = $("#custCount");
  if (cnt) cnt.textContent = all.length === 0 ? "لا يوجد عملاء بعد" : countOf(all.length, "عميل واحد", "عميلان", "عملاء", "عميلًا");
  if (!list.length){
    box.innerHTML = `<div class="adm-empty">${ico("user")}<b>${all.length ? "لا يوجد عميل بهذا الوصف" : "لا يوجد عملاء بعد"}</b><p>${all.length ? "جرّب اسمًا أو رقمًا آخر." : "كل طلبية تُنشأ من المتجر، وكل بيع في المحل، وكل دين على هذا الجهاز يضيف عميلًا هنا."}</p></div>`;
    paintIcons(box);
    return;
  }
  box.innerHTML = list.map(c => {
    const wa = toWaPhone(c.phone);
    return `
    <article class="prow cust-row" data-cust="${esc(c.key)}" data-cust-name="${esc(c.name || "")}" data-cust-phone="${esc(c.phone || "")}" role="button" tabindex="0" aria-label="فتح ملف ${esc(c.name || "العميل")}">
      <div class="prow-main">
        <b class="prow-name">${esc(c.name || "بلا اسم")}</b>
        <div class="prow-meta"><span dir="ltr">${esc(c.phone || "—")}</span><span class="dot"></span><span>${esc(c.city || "")}</span>${c.due > 0 ? `<span class="dot"></span><span class="cust-debt">عليه ${money(c.due)}</span>` : ""}</div>
        <div class="prow-price"><span class="now">${money(c.spent)}</span><span class="was">${countOf(c.count, "طلبية واحدة", "طلبتان", "طلبات", "طلبًا")}</span></div>
      </div>
      <div class="prow-stock"><span class="lbl">آخر حركة ${esc(fmtDate(c.last))}</span></div>
      <div class="prow-acts">
        <span class="mini cust-open">${ico("chevron")}<span>الملف</span></span>
        ${wa ? `<a class="mini wa" href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener noreferrer">${ico("wa")}<span>واتساب</span></a>` : ""}
        <a class="mini" href="tel:${esc(c.phone)}">${ico("call")}<span>اتصال</span></a>
      </div>
    </article>`;
  }).join("");
  paintIcons(box);
}

/* ---------------- customer page (trial) ----------------
   One page per person, built only from what this device already holds:
   website orders, counter sales and installment debts with their payments. */
const REC_LABEL = { order: "طلب من الموقع", counter: "بيع في المحل", inst: "بيع بالتقسيط" };
let custOpenKey = "";

function customerRecords(key){
  const out = [];
  loadOrders().forEach(o => {
    if (custKeyOf(o.name, o.phone) !== key) return;
    out.push({
      kind: "order", code: String(o.code || ""), ts: Number(o.ts) || 0, status: stKey(o),
      items: (o.items || []).map(it => ({ name: String(it && it.name || ""), qty: Number(it && it.qty) || 0 })),
      total: Number(o.total) || 0
    });
  });
  if (typeof readSales === "function"){
    readSales().forEach(s => {
      if (custKeyOf(s.customer, s.phone) !== key) return;
      out.push({
        kind: "counter", code: String(s.code || "—"), ts: Number(s.ts) || 0, status: null,
        items: (s.items || []).map(it => ({ name: String(it && it.name || ""), qty: Number(it && it.qty) || 0 })),
        total: Number(s.total) || 0
      });
    });
  }
  if (typeof readInstallments === "function"){
    readInstallments().forEach(s => {
      if (custKeyOf(s.name, s.phone) !== key) return;
      out.push({
        kind: "inst", code: "T-" + String(s.id).slice(-4).toUpperCase(), ts: Number(s.date) || 0, status: null,
        items: (s.items || []).map(it => ({ name: String(it && it.name || ""), qty: Number(it && it.qty) || 0 })),
        total: Number(s.total) || 0,
        paid: paidOf(s), due: dueOf(s), payments: s.payments || []
      });
    });
  }
  return out.sort((a, b) => b.ts - a.ts);
}

function openCustomerPage(key, fallback){
  const page = $("#custPage");
  const box = $("#custBody");
  if (!page || !box) return;
  custOpenKey = key;
  /* the card that was tapped still knows the name if the records are gone */
  const fb = fallback || {};
  const row = customerRows().find(c => c.key === key) || { name: fb.name || "", phone: fb.phone || "", city: "" };
  const recs = customerRecords(key);
  const showMoney = (typeof can !== "function") || can("money");

  const spent = recs.reduce((a, r) => a + (r.kind === "order" && r.status === "cancel" ? 0 : r.total), 0);
  const paid = recs.reduce((a, r) => {
    if (r.kind === "order") return a + (r.status === "done" ? r.total : 0);
    if (r.kind === "counter") return a + r.total;
    return a + (r.paid || 0);
  }, 0);
  const due = recs.reduce((a, r) => a + (r.kind === "inst" ? (r.due || 0) : 0), 0);
  const pays = recs.filter(r => r.kind === "inst")
    .flatMap(r => (r.payments || []).map(p => ({ ts: p.ts, amount: p.amount, note: p.note, code: r.code })))
    .sort((a, b) => b.ts - a.ts);
  const hasInst = recs.some(r => r.kind === "inst");

  const wa = toWaPhone(row.phone);
  const hero = `
  <div class="cp-hero">
    <b class="cp-name">${esc(row.name || "بلا اسم")}</b>
    <div class="cp-meta">
      <span dir="ltr">${esc(row.phone || "—")}</span>
      ${row.city ? `<span class="dot"></span><span>${esc(row.city)}</span>` : ""}
    </div>
    ${row.phone ? `<div class="cp-acts">
      <a class="mini" href="tel:${esc(row.phone)}">${ico("call")}<span>اتصال</span></a>
      ${wa ? `<a class="mini wa" href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener noreferrer">${ico("wa")}<span>واتساب</span></a>` : ""}
    </div>` : ""}
  </div>`;

  const stats = showMoney ? `
  <div class="cp-stats">
    <div><span>إجمالي الشراء</span><b>${money(spent)}</b></div>
    <div><span>عدد الطلبات</span><b>${recs.length}</b></div>
    <div><span>المدفوع</span><b>${money(paid)}</b></div>
    <div${due > 0 ? ' class="is-due"' : ""}><span>الباقي عليه</span><b>${money(due)}</b></div>
  </div>
  <p class="cp-hint">المدفوع = الطلبات المستلمة + البيع في المحل + الدفعات المسجّلة على الديون.</p>` : "";

  if (!recs.length){
    box.innerHTML = hero + `<div class="adm-empty">${ico("user")}<b>لا يوجد سجل لهذا العميل</b><p>لم تُسجَّل له طلبية، ولا بيع في المحل، ولا دين على هذا الجهاز بعد.</p></div>`;
    paintIcons(box);
    page.hidden = false;
    document.body.style.overflow = "hidden";
    return;
  }

  const recHtml = recs.map(r => {
    const badge = r.kind === "order"
      ? `<span class="sb ${STATUS[r.status].cls}">${STATUS[r.status].label}</span>`
      : `<span class="cp-kind">${REC_LABEL[r.kind]}</span>`;
    const credit = r.kind === "inst" ? `
      <div class="cp-credit">
        <span>دُفع <b>${showMoney ? money(r.paid) : "—"}</b></span>
        <span>الباقي <b>${showMoney ? money(r.due) : "—"}</b></span>
        <span class="${r.due > 0 ? "cp-open" : "cp-done"}">${r.due > 0 ? "غير مسدّد" : "مسدّد بالكامل"}</span>
      </div>` : "";
    return `<article class="cp-rec">
      <div class="cp-rec-top">
        <div class="cp-rec-id"><b dir="ltr">${esc(r.code)}</b><span>${esc(fmtDate(r.ts))}</span></div>
        ${badge}
      </div>
      <ul class="cp-items">${r.items.length
        ? r.items.map(it => `<li><span>${esc(it.name)}</span><b dir="ltr">× ${it.qty}</b></li>`).join("")
        : `<li><span>بلا منتجات مسجّلة</span></li>`}</ul>
      <div class="cp-rec-foot"><span>${r.kind === "inst" ? "مبلغ التقسيط" : "المجموع"}</span><b>${showMoney ? money(r.total) : "—"}</b></div>
      ${credit}
    </article>`;
  }).join("");

  const paySec = hasInst ? (pays.length ? `
  <div class="cp-sec">
    <div class="cp-sec-h"><b>الدفعات</b><span>${countOf(pays.length, "دفعة واحدة", "دفعتان", "دفعات", "دفعة")}${showMoney ? " · " + money(pays.reduce((a, p) => a + p.amount, 0)) : ""}</span></div>
    <div class="cp-pays">
      ${pays.map(p => `<div class="pay-row">
        <span>${esc(fmtDate(p.ts))}</span>
        <b>${showMoney ? money(p.amount) : "—"}</b>
        <span class="pay-note">على ${esc(p.code)}${p.note ? " · " + esc(p.note) : ""}</span>
      </div>`).join("")}
    </div>
  </div>` : `
  <div class="cp-sec">
    <div class="cp-sec-h"><b>الدفعات</b></div>
    <p class="cp-hint">لا توجد دفعات مسجّلة على ديون هذا العميل بعد.</p>
  </div>`) : "";

  box.innerHTML = hero + stats + `
  <div class="cp-sec">
    <div class="cp-sec-h"><b>طلباته</b><span>${countOf(recs.length, "سجل واحد", "سجلان", "سجلات", "سجلًا")}</span></div>
    <div class="cp-recs">${recHtml}</div>
  </div>` + paySec;

  paintIcons(box);
  page.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeCustomerPage(){
  const page = $("#custPage");
  if (!page || page.hidden) return;
  page.hidden = true;
  document.body.style.overflow = "";
  custOpenKey = "";
}

/* ---------------- printable slip ---------------- */
function printOrder(code){
  const o = loadOrders().find(x => x.code === code);
  if (!o) return;
  if (typeof printDoc === "function"){
    printDoc({
      title: "فاتورة طلبية",
      code: o.code, ts: o.ts, customer: o.name, phone: o.phone,
      items: (o.items || []).map(it => ({ name: it.name, qty: Number(it.qty) || 0, unit: Number(it.unit) || 0 })),
      total: Number(o.total) || 0,
      note: o.note || ""
    });
    return;
  }
  const rows = o.items.map(it => `<tr><td>${esc(it.name)}</td><td>${it.qty}</td><td>${money(it.subtotal ?? (Number(it.unit) || 0) * (Number(it.qty) || 0))}</td></tr>`).join("");
  $("#printArea").innerHTML = `
  <div class="slip">
    <div class="slip-head"><b>ELECTRO TISSA</b><span>بني ملال · 0662 841 113</span></div>
    <div class="slip-meta"><span>${esc(o.code)}</span><span>${esc(fmtDate(o.ts))}</span></div>
    <div class="slip-cust">
      <b>${esc(o.name || "")}</b>
      <span dir="ltr">${esc(o.phone || "")}</span>
      <span>${esc(o.city || "")}${o.addr ? " — " + esc(o.addr) : ""}</span>
    </div>
    <table class="slip-table">
      <thead><tr><th>المنتج</th><th>الكمية</th><th>المجموع</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="slip-total"><span>المجموع</span><b>${money(o.total)}</b></div>
    ${o.note ? `<div class="slip-note">ملاحظة: ${esc(o.note)}</div>` : ""}
    <div class="slip-foot">نموذج تجريبي — الأسعار تجريبية. شكرًا لتعاملكم مع ELECTRO TISSA.</div>
  </div>`;
  document.body.classList.add("is-printing");
  setTimeout(() => { window.print(); document.body.classList.remove("is-printing"); }, 60);
}

/* ---------------- bulk price change ---------------- */
function bulkAffected(){
  const scope = $("#bScope").value;
  const mode = $("#bMode").value;
  const raw = Number($("#bVal").value);
  if (!Number.isFinite(raw) || raw === 0) return null;
  const list = products.filter(p => !scope || p.cat === scope);
  return list.map(p => {
    const next = mode === "percent" ? Math.round(p.price * (1 + raw / 100)) : Math.round(p.price + raw);
    const price = Math.max(1, next);
    return { id: p.id, name: p.name, cat: p.cat, from: p.price, to: price };
  }).filter(r => r.to !== r.from);
}
function bulkHint(){
  const mode = $("#bMode").value;
  const val = $("#bVal");
  const lbl = $("#bValLbl");
  const ex = $("#bValEx");
  if (mode === "amount"){
    if (lbl) lbl.textContent = "قيمة بالدرهم (د.م)";
    if (val) val.placeholder = "مثال: ‎-10 أو 20";
    if (ex) ex.textContent = "بالدرهم على كل منتج في النطاق: السالب يخفض، والموجب يرفع. مثال: ‎-10 يخفض 10 د.م، و20 يرفع 20 د.م.";
  } else {
    if (lbl) lbl.textContent = "نسبة مئوية %";
    if (val) val.placeholder = "مثال: ‎-10 أو 20";
    if (ex) ex.textContent = "بالنسبة المئوية على كل منتج في النطاق: السالب يخفض، والموجب يرفع. مثال: ‎-10 يخفض 10٪، و20 يرفع 20٪.";
  }
}
function renderBulkPreview(){
  bulkHint();
  const rows = bulkAffected();
  const box = $("#bulkPreview");
  const apply = $("#bulkApply");
  if (!rows || !rows.length){
    box.innerHTML = `<p class="hint">${rows === null ? "اكتب قيمة غير صفرية لعرض المعاينة." : "لا يوجد منتج يتغيّر بهذه القيمة."}</p>`;
    apply.disabled = true;
    return;
  }
  apply.disabled = false;
  box.innerHTML = `<div class="imp-table-wrap"><table class="imp-table">
    <thead><tr><th>المنتج</th><th>القسم</th><th>الآن</th><th>بعد</th></tr></thead>
    <tbody>${rows.map(r => `<tr><td>${esc(r.name)}</td><td>${esc(r.cat)}</td><td>${money(r.from)}</td><td class="is-new">${money(r.to)}</td></tr>`).join("")}</tbody>
  </table></div>
  <p class="hint">${countOf(rows.length, "منتج واحد", "منتجان", "منتجات", "منتجًا")} سيتغيّر سعره.</p>`;
}
function openBulk(){
  const cats = [...new Set(products.map(p => p.cat))];
  $("#bScope").innerHTML = `<option value="">كل المنتجات (${products.length})</option>` +
    cats.map(c => `<option value="${esc(c)}">${esc(c)} (${products.filter(p => p.cat === c).length})</option>`).join("");
  $("#bVal").value = "";
  $("#bulkModal").hidden = false;
  bulkHint();
  renderBulkPreview();
}
function applyBulk(){
  const rows = bulkAffected();
  if (!rows || !rows.length) return;
  try { writeLS(BULK_UNDO_KEY, products.map(p => Object.assign({}, p, { specs: (p.specs || []).slice() }))); } catch {}
  const byId = new Map(rows.map(r => [r.id, r.to]));
  products = products.map(p => {
    if (!byId.has(p.id)) return p;
    const price = byId.get(p.id);
    return Object.assign({}, p, { price, old: p.old && p.old > price ? p.old : null });
  });
  if (!persist()) return;
  renderAll();
  $("#bulkModal").hidden = true;
  toast(`حُدّثت أسعار ${countOf(rows.length, "منتج واحد", "منتجان", "منتجات", "منتجًا")}.`);
  if (typeof actLog === "function") actLog({ act: "غيّر أسعارًا بالجملة", label: countOf(rows.length, "منتج واحد", "منتجان", "منتجات", "منتجًا"), detail: `المعامل: ${$("#bMode").value === "pct" ? $("#bVal").value + "%" : $("#bVal").value + " د.م"}` });
  const undo = $("#bulkUndo");
  if (undo) undo.hidden = false;
}
function undoBulk(){
  const snap = readLS(BULK_UNDO_KEY, null);
  if (!Array.isArray(snap)){ toast("لا يوجد تغيير سابق للتراجع عنه."); return; }
  products = snap.map(normalizeProduct).filter(Boolean);
  if (!persist()) return;
  try { localStorage.removeItem(BULK_UNDO_KEY); } catch {}
  renderAll();
  const undo = $("#bulkUndo");
  if (undo) undo.hidden = true;
  toast("أُعيدت الأسعار السابقة.");
  if (typeof actLog === "function") actLog({ act: "تراجع عن تغيير الأسعار", label: "تغيير جماعي" });
}

/* ---------------- import: CSV + XLSX ---------------- */
const COLMAP = {
  name: ["name", "nom", "designation", "product", "الاسم", "اسم", "المنتج", "منتج"],
  price: ["price", "prix", "السعر", "سعر", "الثمن", "ثمن"],
  cat: ["category", "categorie", "cat", "القسم", "قسم", "الفئة", "rayon"],
  stock: ["stock", "qty", "quantite", "المخزون", "مخزون", "الكمية", "كمية"],
  min: ["min", "minimum", "minqty", "الحد الادنى", "الحد الأدنى", "حد أدنى"],
  old: ["old", "oldprice", "ancien", "السعر القديم", "قبل التخفيض", "promo"],
  img: ["img", "image", "photo", "صورة", "رابط الصورة", "url"]
};
const MAP_LABELS = { name: "الاسم", price: "السعر", cat: "القسم", stock: "المخزون", min: "الحد الأدنى", old: "السعر القديم", img: "الصورة" };
const MAP_ORDER = ["name", "price", "cat", "stock", "min", "old", "img"];

let imp = { rows: [], header: [], map: {}, ready: false };

function normHead(s){
  return String(s || "").toLowerCase().replace(/[\s_\-.]/g, "").replace(/[أإآ]/g, "ا").trim();
}
function autoMap(header){
  const map = {};
  MAP_ORDER.forEach(f => {
    const idx = header.findIndex(h => COLMAP[f].some(k => normHead(h) === normHead(k) || normHead(h).includes(normHead(k))));
    map[f] = idx;
  });
  return map;
}
function parseCsv(text){
  text = String(text).replace(/^\uFEFF/, "");
  const head = text.split(/\r?\n/)[0] || "";
  const delim = (head.match(/;/g) || []).length > (head.match(/,/g) || []).length ? ";" : ",";
  const rows = []; let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++){
    const ch = text[i];
    if (q){
      if (ch === '"' && text[i + 1] === '"'){ cur += '"'; i++; }
      else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === delim){ row.push(cur); cur = ""; }
    else if (ch === "\n"){ row.push(cur); rows.push(row); row = []; cur = ""; }
    else if (ch !== "\r") cur += ch;
  }
  if (cur !== "" || row.length){ row.push(cur); rows.push(row); }
  return rows.filter(r => r.some(c => String(c).trim() !== ""));
}
function colIdx(letters){
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}
async function unzip(buf){
  const dv = new DataView(buf), u8 = new Uint8Array(buf);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--){
    if (dv.getUint32(i, true) === 0x06054b50){ eocd = i; break; }
  }
  if (eocd < 0) throw new Error("zip");
  const count = dv.getUint16(eocd + 10, true);
  let off = dv.getUint32(eocd + 16, true);
  const files = {};
  for (let n = 0; n < count; n++){
    if (dv.getUint32(off, true) !== 0x02014b50) break;
    const method = dv.getUint16(off + 10, true);
    const compSize = dv.getUint32(off + 20, true);
    const nameLen = dv.getUint16(off + 28, true);
    const extraLen = dv.getUint16(off + 30, true);
    const cmtLen = dv.getUint16(off + 32, true);
    const localOff = dv.getUint32(off + 42, true);
    const name = new TextDecoder().decode(u8.subarray(off + 46, off + 46 + nameLen));
    const lnameLen = dv.getUint16(localOff + 26, true);
    const lextraLen = dv.getUint16(localOff + 28, true);
    const start = localOff + 30 + lnameLen + lextraLen;
    files[name] = { method, data: u8.subarray(start, start + compSize) };
    off += 46 + nameLen + extraLen + cmtLen;
  }
  return files;
}
async function zipText(files, name){
  const f = files[name];
  if (!f) return null;
  if (f.method === 0) return new TextDecoder().decode(f.data);
  if (typeof DecompressionStream !== "function") throw new Error("nodeflate");
  const stream = new Blob([f.data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return await new Response(stream).text();
}
function xmlRows(xml, shared){
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const out = [];
  doc.querySelectorAll("sheetData > row").forEach(r => {
    const cells = [];
    r.querySelectorAll("c").forEach(c => {
      const ref = c.getAttribute("r") || "";
      const idx = colIdx(ref.replace(/[0-9]/g, "") || "A");
      const t = c.getAttribute("t");
      const v = c.querySelector("v");
      const is = c.querySelector("is t");
      let val = "";
      if (t === "inlineStr" && is) val = is.textContent;
      else if (v) val = t === "s" ? (shared[Number(v.textContent)] || "") : v.textContent;
      cells[idx] = val;
    });
    out.push(cells.map(x => x == null ? "" : String(x)));
  });
  return out;
}
async function readSheet(file){
  const buf = await file.arrayBuffer();
  const name = file.name.toLowerCase();
  if (name.endsWith(".csv")) return parseCsv(new TextDecoder().decode(buf));
  const files = await unzip(buf);
  const sharedXml = await zipText(files, "xl/sharedStrings.xml");
  const shared = [];
  if (sharedXml){
    const doc = new DOMParser().parseFromString(sharedXml, "application/xml");
    doc.querySelectorAll("si").forEach(si => shared.push(si.textContent));
  }
  let sheet = await zipText(files, "xl/worksheets/sheet1.xml");
  if (!sheet){
    const first = Object.keys(files).find(n => /^xl\/worksheets\/.*\.xml$/.test(n));
    sheet = first ? await zipText(files, first) : null;
  }
  if (!sheet) throw new Error("sheet");
  return xmlRows(sheet, shared).filter(r => r.some(c => String(c).trim() !== ""));
}
function impCell(row, idx){
  if (idx === undefined || idx < 0) return "";
  return String(row[idx] == null ? "" : row[idx]).trim();
}
function impBuild(){
  const { rows, map } = imp;
  const good = [], skipped = [];
  for (let i = 1; i < rows.length; i++){
    const r = rows[i];
    const name = impCell(r, map.name);
    const priceRaw = impCell(r, map.price).replace(/[^\d.\-]/g, "");
    const price = Number(priceRaw);
    const line = i + 1;
    if (!name){ skipped.push({ line, why: "بلا اسم منتج" }); continue; }
    if (!Number.isFinite(price) || price <= 0){ skipped.push({ line, why: "سعر غير صحيح", name }); continue; }
    const stockRaw = impCell(r, map.stock).replace(/[^\d.\-]/g, "");
    const minRaw = impCell(r, map.min).replace(/[^\d.\-]/g, "");
    const oldRaw = impCell(r, map.old).replace(/[^\d.\-]/g, "");
    const oldN = Number(oldRaw);
    good.push({
      name,
      price: Math.round(price),
      cat: impCell(r, map.cat) || "الإكسسوارات",
      stock: Number.isFinite(Number(stockRaw)) && stockRaw !== "" ? Math.max(0, Math.round(Number(stockRaw))) : 60,
      min: Number.isFinite(Number(minRaw)) && Number(minRaw) > 0 ? Math.round(Number(minRaw)) : randomMin(),
      old: Number.isFinite(oldN) && oldN > price ? Math.round(oldN) : null,
      img: impCell(r, map.img),
      desc: "", specs: []
    });
  }
  return { good, skipped };
}
function renderImp(){
  const mapBox = $("#impMap");
  if (!imp.header.length){ mapBox.hidden = true; return; }
  mapBox.hidden = false;
  mapBox.innerHTML = MAP_ORDER.map(f => `
    <label class="map-row"><span>${MAP_LABELS[f]}${f === "name" || f === "price" ? " *" : ""}</span>
      <select data-map="${f}">
        <option value="-1">— بدون —</option>
        ${imp.header.map((h, i) => `<option value="${i}"${imp.map[f] === i ? " selected" : ""}>${esc(h || ("عمود " + (i + 1)))}</option>`).join("")}
      </select>
    </label>`).join("");
  const { good, skipped } = impBuild();
  imp.ready = good.length > 0;
  $("#impPreview").hidden = false;
  $("#impSummary").textContent = `${good.length} صالح · ${skipped.length} متجاهل`;
  $("#impTable").innerHTML = `<thead><tr><th>الاسم</th><th>السعر</th><th>القسم</th><th>المخزون</th><th>الحد الأدنى</th></tr></thead>
    <tbody>${good.slice(0, 8).map(g => `<tr><td>${esc(g.name)}</td><td>${g.price}</td><td>${esc(g.cat)}</td><td>${g.stock}</td><td>${g.min}</td></tr>`).join("") || `<tr><td colspan="5">لا يوجد صف صالح</td></tr>`}</tbody>`;
  $("#impSkipped").innerHTML = skipped.length
    ? `<p class="hint">صفوف متجاهلة:</p><ul class="skip-list">${skipped.slice(0, 8).map(s => `<li>سطر ${s.line}: ${esc(s.why)}${s.name ? " — " + esc(s.name) : ""}</li>`).join("")}</ul>${skipped.length > 8 ? `<p class="hint">و${skipped.length - 8} صفًا آخر.</p>` : ""}`
    : `<p class="hint">كل الصفوف صالحة.</p>`;
  $("#impSave").disabled = !imp.ready;
  $("#impSave").textContent = good.length ? `استيراد ${good.length} منتجًا` : "استيراد المنتجات";
}
function openImport(){
  imp = { rows: [], header: [], map: {}, ready: false };
  $("#impFile").value = "";
  $("#impFileLbl").textContent = "";
  $("#impMap").hidden = true;
  $("#impPreview").hidden = true;
  $("#impSave").disabled = true;
  $("#impModal").hidden = false;
}
async function impLoad(file){
  if (!file) return;
  $("#impFileLbl").textContent = file.name;
  try {
    const rows = await readSheet(file);
    if (!rows.length){ toast("الملف فارغ أو غير مقروء."); return; }
    imp.rows = rows;
    imp.header = rows[0].map(h => String(h || ""));
    imp.map = autoMap(imp.header);
    renderImp();
    toast(`قُرئ الملف: ${rows.length - 1} صفًا.`);
  } catch (err) {
    toast(err && err.message === "nodeflate" ? "هذا المتصفح لا يفكّ ملفات xlsx. صدّر الملف كـ CSV." : "تعذّرت قراءة الملف. استعمل CSV أو xlsx.");
  }
}
function impApply(){
  const { good } = impBuild();
  if (!good.length) return;
  const added = good.map(g => Object.assign({ id: newId() }, g));
  products = [...added, ...products];
  if (!persist()) return;
  pruneCart();
  renderAll();
  $("#impModal").hidden = true;
  toast(`أُضيف ${countOf(added.length, "منتج واحد", "منتجان", "منتجات", "منتجًا")} من الملف.`);
  if (typeof actLog === "function") actLog({ act: "استورد منتجات من ملف", label: countOf(added.length, "منتج واحد", "منتجان", "منتجات", "منتجًا") });
}

/* ---------------- wiring ---------------- */
function plusWire(){
  const on = (sel, ev, fn) => { const el = $(sel); if (el) el.addEventListener(ev, fn); };

  on("#codeForm", "submit", e => {
    e.preventDefault();
    const err = $("#codeErr");
    err.hidden = true;
    const code = $("#cCode").value.toUpperCase().trim().replace(/\s+/g, "");
    const type = $("#cType").value;
    const value = Number($("#cVal").value);
    const min = Number($("#cMin").value) || 0;
    if (!code){ err.textContent = "اكتب رمزًا."; err.hidden = false; return; }
    if (!Number.isFinite(value) || value <= 0){ err.textContent = "اكتب قيمة أكبر من صفر."; err.hidden = false; return; }
    if (type === "percent" && value > 90){ err.textContent = "النسبة يجب ألا تتجاوز 90%."; err.hidden = false; return; }
    const list = readCodes().filter(c => c.code !== code);
    list.unshift({ code, type, value: Math.round(value), min: Math.round(min), on: true });
    if (!saveCodes(list)) return;
    $("#cCode").value = ""; $("#cVal").value = ""; $("#cMin").value = "";
    renderCodes(); renderBadges();
    toast(`أُضيف الرمز ${code}.`);
    if (typeof actLog === "function") actLog({ act: "أضاف رمز تخفيض", label: code, detail: codeText({ type, value, min }) });
  });

  on("#codeList", "click", async e => {
    const tgl = e.target.closest("[data-toggle]");
    if (tgl){
      const code = tgl.getAttribute("data-toggle");
      const list = readCodes().map(c => c.code === code ? Object.assign({}, c, { on: !c.on }) : c);
      if (!saveCodes(list)) return;
      renderCodes(); renderBadges();
      return;
    }
    const del = e.target.closest("[data-delcode]");
    if (del){
      const code = del.getAttribute("data-delcode");
      const ok = await askConfirm("حذف رمز", `سيُحذف الرمز ${code} من هذا الجهاز.`, "حذف الرمز");
      if (!ok) return;
      if (!saveCodes(readCodes().filter(c => c.code !== code))) return;
      renderCodes(); renderBadges();
      toast("حُذف الرمز.");
      if (typeof actLog === "function") actLog({ act: "حذف رمز تخفيض", label: code });
    }
  });

  on("#custQ", "input", e => { custQ = e.target.value; renderCustomers(); });

  /* customer page */
  on("#custList", "click", e => {
    if (e.target.closest("a,button")) return;     /* let call and WhatsApp through */
    const card = e.target.closest("[data-cust]");
    if (!card) return;
    openCustomerPage(card.getAttribute("data-cust"), { name: card.getAttribute("data-cust-name"), phone: card.getAttribute("data-cust-phone") });
  });
  on("#custList", "keydown", e => {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest("a,button")) return;
    const card = e.target.closest("[data-cust]");
    if (!card) return;
    e.preventDefault();
    openCustomerPage(card.getAttribute("data-cust"), { name: card.getAttribute("data-cust-name"), phone: card.getAttribute("data-cust-phone") });
  });
  $$("[data-close-cust]").forEach(el => el.addEventListener("click", closeCustomerPage));
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeCustomerPage();
  });

  on("#importBtn", "click", openImport);
  on("#bulkBtn", "click", openBulk);
  on("#bulkUndo", "click", undoBulk);
  on("#impPick", "click", () => $("#impFile").click());
  on("#impFile", "change", e => { impLoad(e.target.files && e.target.files[0]); e.target.value = ""; });
  on("#impMap", "change", e => {
    const sel = e.target.closest("[data-map]");
    if (!sel) return;
    imp.map[sel.getAttribute("data-map")] = Number(sel.value);
    renderImp();
  });
  on("#impSave", "click", impApply);
  $$("[data-close-imp]").forEach(el => el.addEventListener("click", () => { $("#impModal").hidden = true; }));
  $$("[data-close-bulk]").forEach(el => el.addEventListener("click", () => { $("#bulkModal").hidden = true; }));
  on("#bScope", "change", renderBulkPreview);
  on("#bMode", "change", renderBulkPreview);
  on("#bVal", "input", renderBulkPreview);
  on("#bulkApply", "click", applyBulk);
  on("#bMode", "change", () => { bulkHint(); renderBulkPreview(); });
  on("#bVal", "input", renderBulkPreview);
  on("#bScope", "change", renderBulkPreview);

  if (readLS(BULK_UNDO_KEY, null)){
    const undo = $("#bulkUndo");
    if (undo) undo.hidden = false;
  }
  renderCodes();
  renderCustomers();
}
plusWire();

/* ---------------- weekly report (CSV) ---------------- */
function reportRows(){
  const from = periodFrom();
  const inPeriod = liveOrders().filter(o => o.ts >= from);
  const revenue = inPeriod.reduce((a, o) => a + o.total, 0);
  const counts = new Map();
  inPeriod.forEach(o => o.items.forEach(it => {
    const n = String(it && it.name || "").trim();
    if (n) counts.set(n, (counts.get(n) || 0) + (Number(it.qty) || 0));
  }));
  const best = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  const rows = [];
  rows.push(["تقرير ELECTRO TISSA"]);
  rows.push(["المدة", periodLabel()]);
  rows.push(["من", fmtDate(from)]);
  rows.push(["إلى", fmtDate(Date.now())]);
  rows.push(["عدد الطلبات", inPeriod.length]);
  rows.push(["قيمة الطلبات (د.م)", revenue]);
  rows.push(["متوسط الطلب (د.م)", inPeriod.length ? Math.round(revenue / inPeriod.length) : 0]);
  rows.push([]);
  rows.push(["الأكثر مبيعًا", "الكمية"]);
  best.forEach(([n, q]) => rows.push([n, q]));
  rows.push([]);
  rows.push(["الطلبات", "التاريخ", "الحالة", "الزبون", "الهاتف", "المدينة", "المجموع"]);
  inPeriod.forEach(o => rows.push([o.code, fmtDate(o.ts), STATUS[stKey(o)].label, o.name || "", o.phone || "", o.city || "", o.total]));
  rows.push([]);
  rows.push(["المخزون", "القسم", "السعر", "المخزون", "الحد الأدنى", "الحالة"]);
  products.forEach(p => rows.push([p.name, p.cat, p.price, p.stock, p.min,
    soldOut(p) ? "نفد" : (p.stock <= 5 ? "منخفض" : "متوفر")]));
  return rows;
}
function exportReport(){
  const esc2 = v => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
  const csv = "\uFEFF" + reportRows().map(r => r.map(esc2).join(",")).join("\r\n");
  const pad = n => String(n).padStart(2, "0");
  const d = new Date();
  try {
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `electro-tissa-report-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast("صُدّر التقرير كملف CSV.");
  } catch (err) { toast("تعذّر إنشاء التقرير."); }
}
document.addEventListener("click", e => {
  if (e.target.closest("#reportBtn")) exportReport();
});

/* ---------------- bundle offers ---------------- */
const BUNDLES_KEY = "et3-bundles";
function readBundles(){
  const raw = readLS(BUNDLES_KEY, []);
  return (Array.isArray(raw) ? raw : []).filter(b => b && b.a && b.b && b.a !== b.b && Number(b.price) > 0)
    .map(b => ({ id: String(b.id || newId()), a: String(b.a), b: String(b.b), price: Math.round(Number(b.price)) }));
}
function saveBundles(list){
  try { writeLS(BUNDLES_KEY, list); return true; } catch { toast("تعذّر حفظ الحزم."); return false; }
}
function bundleName(id){ const p = products.find(x => x.id === id); return p ? p.name : id; }
function renderBundles(){
  const box = $("#bundleList");
  if (!box) return;
  const list = readBundles();
  if (!list.length){
    box.innerHTML = `<div class="adm-empty">${ico("box")}<b>لا توجد حزم بعد</b><p>اجمع منتجين بسعر أقل وستظهر الحزمة في صفحة كل واحد منهما.</p></div>`;
    paintIcons(box);
    return;
  }
  box.innerHTML = list.map(b => {
    const pa = products.find(x => x.id === b.a), pb = products.find(x => x.id === b.b);
    const sum = (pa ? pa.price : 0) + (pb ? pb.price : 0);
    return `<article class="prow bundle-row">
      <div class="prow-main">
        <b class="prow-name">${esc(bundleName(b.a))} + ${esc(bundleName(b.b))}</b>
        <div class="prow-meta"><span>سعر الحزمة ${money(b.price)}</span><span class="dot"></span><span>بدل ${money(sum)}</span></div>
      </div>
      <div class="prow-acts">
        <button type="button" class="mini danger" data-delbundle="${esc(b.id)}">${ico("trash")}<span>حذف</span></button>
      </div>
    </article>`;
  }).join("");
  paintIcons(box);
}
function openBundle(){
  const opts = products.map(p => `<option value="${esc(p.id)}">${esc(p.name)} — ${money(p.price)}</option>`).join("");
  $("#bnA").innerHTML = opts;
  $("#bnB").innerHTML = opts;
  if (products.length > 1) $("#bnB").selectedIndex = 1;
  $("#bnPrice").value = "";
  $("#bundleModal").hidden = false;
}
function addBundle(){
  const a = $("#bnA").value, b = $("#bnB").value;
  const price = Number($("#bnPrice").value);
  const pa = products.find(x => x.id === a), pb = products.find(x => x.id === b);
  if (!pa || !pb || a === b){ toast("اختر منتجين مختلفين."); return; }
  if (!Number.isFinite(price) || price <= 0){ toast("اكتب سعر حزمة صحيحًا."); return; }
  if (price >= pa.price + pb.price){ toast("سعر الحزمة يجب أن يكون أقل من مجموع المنتجين."); return; }
  const list = readBundles();
  list.unshift({ id: newId(), a, b, price: Math.round(price) });
  if (!saveBundles(list)) return;
  renderBundles();
  $("#bundleModal").hidden = true;
  toast("أُضيفت الحزمة.");
  if (typeof actLog === "function"){
    const pick = sel => { const el = $(sel); return el && el.selectedOptions[0] ? el.selectedOptions[0].textContent.trim() : ""; };
    actLog({ act: "أضاف حزمة عرض", label: `${pick("#bnA")} + ${pick("#bnB")}`, detail: money(Number($("#bnPrice").value) || 0) });
  }
}
document.addEventListener("click", e => {
  if (e.target.closest("#bundleBtn")) openBundle();
  if (e.target.closest("#bnSave")) addBundle();
  if (e.target.closest("[data-close-bundle]")) $("#bundleModal").hidden = true;
  const del = e.target.closest("[data-delbundle]");
  if (del){
    const id = del.getAttribute("data-delbundle");
    saveBundles(readBundles().filter(b => b.id !== id));
    renderBundles();
    toast("حُذفت الحزمة.");
  }
});
setTimeout(renderBundles, 0);

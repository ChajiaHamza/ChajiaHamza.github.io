/* ============================================================
   ELECTRO TISSA — store #2 · admin, sales
   One place that answers "what did the shop sell, and what did it
   earn": every delivered order, every installment sale and every
   over-the-counter sale, with the cost of the pieces that left.

   Plus installment sales themselves: who owes what, since when,
   and the receipt the customer takes away.

   Loaded after admin-inventory.js; shares its state and helpers.
   ============================================================ */

const SALES_KEY = "et3-sales";        /* over-the-counter sales recorded here */
const INST_KEY = "et3-installments";  /* installment sales */

/* ---------------- installment records ---------------- */
function readInstallments(){
  const raw = readLS(INST_KEY, []);
  return (Array.isArray(raw) ? raw : [])
    .filter(s => s && s.id)
    .map(s => ({
      id: String(s.id),
      name: String(s.name || "").trim(),
      phone: String(s.phone || "").trim(),
      total: Math.max(0, Math.round(Number(s.total) || 0)),
      date: Number(s.date) || Date.now(),
      note: String(s.note || ""),
      items: (Array.isArray(s.items) ? s.items : []).map(it => ({
        productId: String(it.productId || ""),
        name: String(it.name || ""),
        qty: Math.max(0, Math.round(Number(it.qty) || 0)),
        unit: Math.max(0, Math.round(Number(it.unit) || 0)),
        cost: Math.max(0, Math.round(Number(it.cost) || 0))
      })),
      serials: Array.isArray(s.serials) ? s.serials.map(String) : [],
      payments: (Array.isArray(s.payments) ? s.payments : [])
        .filter(p => p && Number(p.amount) > 0)
        .map(p => ({ ts: Number(p.ts) || Date.now(), amount: Math.round(Number(p.amount) || 0), note: String(p.note || "") }))
        .sort((a, b) => a.ts - b.ts)
    }))
    .sort((a, b) => b.date - a.date);
}
function saveInstallments(list){
  try { writeLS(INST_KEY, list); return true; }
  catch { toast("تعذّر حفظ الديون في هذا المتصفح."); return false; }
}
const paidOf = s => s.payments.reduce((a, p) => a + p.amount, 0);
const dueOf = s => Math.max(0, s.total - paidOf(s));
const instCost = s => s.items.reduce((a, it) => a + it.qty * it.cost, 0);

/* ---------------- counter sales ---------------- */
function readSales(){
  const raw = readLS(SALES_KEY, []);
  return (Array.isArray(raw) ? raw : [])
    .filter(s => s && s.id)
    .map(s => ({
      id: String(s.id),
      ts: Number(s.ts) || 0,
      code: String(s.code || ""),
      customer: String(s.customer || ""),
      phone: String(s.phone || ""),
      note: String(s.note || ""),
      items: (Array.isArray(s.items) ? s.items : []).map(it => ({
        productId: String(it.productId || ""),
        name: String(it.name || ""),
        qty: Math.max(0, Math.round(Number(it.qty) || 0)),
        unit: Math.max(0, Math.round(Number(it.unit) || 0)),
        cost: Math.max(0, Math.round(Number(it.cost) || 0))
      })),
      total: Math.max(0, Math.round(Number(s.total) || 0))
    }))
    .sort((a, b) => b.ts - a.ts);
}
function saveSales(list){
  try { writeLS(SALES_KEY, list); return true; }
  catch { toast("تعذّر حفظ المبيعات في هذا المتصفح."); return false; }
}
function nextSaleCode(){
  const n = readSales().length + 1;
  const d = new Date();
  return `S-${String(d.getFullYear()).slice(2)}${pad2(d.getMonth() + 1)}-${String(n).padStart(3, "0")}`;
}

/* ---------------- one list of everything sold ---------------- */
function orderSales(){
  return loadOrders()
    .filter(o => stKey(o) === "done")
    .map(o => {
      const items = (o.items || []).map((it, i) => {
        const p = products.find(x => x.id === it.id) || products.find(x => x.name === it.name);
        const cost = o.costs && o.costs[i] != null ? Number(o.costs[i]) : (p ? costOf(p) : 0);
        return {
          productId: p ? p.id : "",
          name: String(it.name || ""),
          qty: Math.max(0, Math.round(Number(it.qty) || 0)),
          unit: Math.max(0, Math.round(Number(it.unit) || 0)),
          cost: Math.max(0, Math.round(cost || 0))
        };
      });
      return {
        kind: "order", id: o.code, code: o.code,
        ts: Number(o.statusAt) || Number(o.ts) || 0,
        customer: o.name || "", phone: o.phone || "",
        items, total: Math.round(Number(o.total) || 0),
        costTotal: items.reduce((a, i) => a + i.qty * i.cost, 0)
      };
    });
}
function installmentSales(){
  return readInstallments().map(s => ({
    kind: "installment", id: s.id,
    code: "T-" + s.id.slice(-4).toUpperCase(),
    ts: s.date, customer: s.name, phone: s.phone,
    items: s.items, total: s.total, costTotal: instCost(s),
    paid: paidOf(s), due: dueOf(s)
  }));
}
function counterSales(){
  return readSales().map(s => ({
    kind: "counter", id: s.id, code: s.code,
    ts: s.ts, customer: s.customer, phone: s.phone,
    items: s.items, total: s.total,
    costTotal: s.items.reduce((a, i) => a + i.qty * i.cost, 0)
  }));
}
function allSales(){
  return [...orderSales(), ...installmentSales(), ...counterSales()].sort((a, b) => b.ts - a.ts);
}
const KIND_LABEL = { order: "طلب من الموقع", installment: "تقسيط", counter: "بيع في المحل" };

/* ---------------- period ---------------- */
let salesPeriod = "week";
let salesFrom = "";
let salesTo = "";
let salesKind = "all";

function salesRange(){
  if (salesPeriod === "today") return { from: dayStart(0), to: Infinity, label: "اليوم" };
  if (salesPeriod === "month") return { from: monthStart(), to: Infinity, label: "هذا الشهر" };
  if (salesPeriod === "custom"){
    const from = salesFrom ? dateFromISOInput(salesFrom) - 43200000 : 0;
    const to = salesTo ? dateFromISOInput(salesTo) + 43200000 : Infinity;
    return { from, to, label: `${salesFrom ? fmtISO(salesFrom) : "البداية"} ← ${salesTo ? fmtISO(salesTo) : "اليوم"}` };
  }
  return { from: dayStart(6), to: Infinity, label: "آخر 7 أيام" };
}

function renderSales(){
  const box = $("#salesList");
  if (!box) return;
  const { from, to, label } = salesRange();
  const inRange = allSales().filter(s => s.ts >= from && s.ts <= to);
  const list = salesKind === "all" ? inRange : inRange.filter(s => s.kind === salesKind);

  const revenue = inRange.reduce((a, s) => a + s.total, 0);
  const cost = inRange.reduce((a, s) => a + s.costTotal, 0);
  const profit = revenue - cost;
  const missing = inRange.reduce((a, s) => a + s.items.filter(i => !i.cost).length, 0);
  const money2 = (typeof can !== "function") || can("money");

  $("#salesPer").textContent = label;
  $("#salesRevenue").innerHTML = `${revenue} <i>د.م</i>`;
  $("#salesCount").textContent = String(inRange.length);
  $("#salesAvg").textContent = String(inRange.length ? Math.round(revenue / inRange.length) : 0);
  const profCard = $("#salesProfitCard");
  if (profCard) profCard.hidden = !money2;
  $("#salesProfit").innerHTML = `${profit} <i>د.م</i>`;
  $("#salesCost").textContent = money(cost);
  const note = $("#salesNote");
  if (note){
    note.hidden = !(money2 && missing > 0);
    note.innerHTML = `<span data-icon="alert" aria-hidden="true"></span><span>تكلفة ${countOf(missing, "سطر واحد", "سطرين", "أسطر", "سطرًا")} غير معروفة (بلا ثمن شراء)، فالربح أعلى من الحقيقة بهذا المقدار. سجّل ثمن الشراء في بطاقة المنتج.</span>`;
    paintIcons(note);
  }

  $$("#salesPeriod .period-btn").forEach(b => b.classList.toggle("is-on", b.dataset.sp === salesPeriod));
  const custom = $("#salesCustom");
  if (custom) custom.hidden = salesPeriod !== "custom";
  if (salesFrom && $("#salesFrom") && !$("#salesFrom").value) $("#salesFrom").value = salesFrom;
  if (salesTo && $("#salesTo") && !$("#salesTo").value) $("#salesTo").value = salesTo;

  const chips = $("#salesFilters");
  if (chips){
    chips.innerHTML = [["all", "الكل"], ["order", "طلبات الموقع"], ["installment", "تقسيط"], ["counter", "بيع في المحل"]]
      .map(([k, t]) => {
        const n = k === "all" ? inRange.length : inRange.filter(s => s.kind === k).length;
        return `<button type="button" class="chip-f${salesKind === k ? " is-on" : ""}" data-sk="${k}">${t} <i>${n}</i></button>`;
      }).join("");
  }

  const cnt = $("#salesCount2");
  if (cnt) cnt.textContent = inRange.length
    ? `${list.length} من ${countOf(inRange.length, "عملية بيع واحدة", "عمليتا بيع", "عمليات بيع", "عملية بيع")}`
    : "لا توجد مبيعات في هذه المدة";

  if (!list.length){
    box.innerHTML = `<div class="adm-empty">${ico("chart")}<b>لا توجد مبيعات في هذه المدة</b><p>تُسجَّل هنا كل طلبية تصل حالتها إلى «تم الاستلام»، وكل بيع بالتقسيط، وكل بيع تسجّله أنت من «بيع سريع».</p></div>`;
    paintIcons(box);
    return;
  }
  box.innerHTML = list.map(s => {
    const p = s.total - s.costTotal;
    const itemsN = s.items.reduce((a, i) => a + i.qty, 0);
    return `<article class="sale-row" data-sale="${esc(s.id)}" data-kind="${s.kind}">
      <div class="sale-head">
        <div class="sale-who">
          <b>${esc(s.customer || "زبون")}</b>
          <span>${esc(s.code)} · ${esc(fmtDate(s.ts))}</span>
        </div>
        <div class="sale-amt">
          <b>${money(s.total)}</b>
          ${money2 ? `<span class="sale-profit">${p >= 0 ? "+" : ""}${money(p)}</span>` : ""}
        </div>
      </div>
      <div class="sale-meta">
        <span class="sale-kind k-${s.kind}">${KIND_LABEL[s.kind]}</span>
        <span>${countOf(itemsN, "قطعة واحدة", "قطعتان", "قطع", "قطعة")}</span>
        ${s.kind === "installment" ? `<span class="sale-due">الباقي ${money(s.due || 0)}</span>` : ""}
      </div>
      <div class="sale-acts">
        <button type="button" class="mini" data-invoice="${esc(s.id)}">${ico("copy")}<span>فاتورة</span></button>
        ${s.kind === "installment" ? `<button type="button" class="mini" data-goto-inst>${ico("wallet")}<span>الديون</span></button>` : ""}
      </div>
    </article>`;
  }).join("");
  paintIcons(box);
}

/* ---------------- printable invoice ---------------- */
function slipItems(items){
  return items.map(it => `<tr><td>${esc(it.name)}</td><td>${it.qty}</td><td>${money(it.unit)}</td><td>${money(it.qty * it.unit)}</td></tr>`).join("");
}
function printDoc(doc){
  const rows = doc.items && doc.items.length
    ? `<table class="slip-table">
        <thead><tr><th>المنتج</th><th>الكمية</th><th>الثمن</th><th>المجموع</th></tr></thead>
        <tbody>${slipItems(doc.items)}</tbody>
      </table>`
    : "";
  const balance = (doc.paid != null && doc.due != null)
    ? `<div class="slip-balance">
        <div><span>المجموع</span><b>${money(doc.total)}</b></div>
        <div><span>المدفوع</span><b>${money(doc.paid)}</b></div>
        <div class="${doc.due > 0 ? "is-due" : ""}"><span>الباقي</span><b>${money(doc.due)}</b></div>
      </div>`
    : `<div class="slip-total"><span>المجموع</span><b>${money(doc.total)}</b></div>`;
  $("#printArea").innerHTML = `
  <div class="slip">
    <div class="slip-head">
      <div class="slip-brand">
        <svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#000"/><path d="M37 8 21 36h10l-3 20 19-30H33z" fill="#fff"/></svg>
        <b>ELECTRO TISSA</b>
      </div>
      <span>بني ملال · <bdi dir="ltr">0662 841 113</bdi></span>
    </div>
    <div class="slip-kind">${esc(doc.title || "فاتورة بيع")}</div>
    <div class="slip-meta">
      <span>رقم: <b class="ltr">${esc(doc.code || "")}</b></span>
      <span><bdi dir="ltr">${esc(fmtDate(doc.ts || Date.now()))}</bdi></span>
    </div>
    <div class="slip-cust">
      <b>${esc(doc.customer || "زبون")}</b>
      ${doc.phone ? `<span dir="ltr">${esc(doc.phone)}</span>` : ""}
      ${doc.serials && doc.serials.length ? `<span>الأرقام التسلسلية: <bdi dir="ltr">${esc(doc.serials.join(" · "))}</bdi></span>` : ""}
    </div>
    ${rows}
    ${balance}
    ${doc.note ? `<div class="slip-note">${esc(doc.note)}</div>` : ""}
    <div class="slip-foot">نموذج تجريبي — الأسعار تجريبية. شكرًا لتعاملكم مع <bdi>ELECTRO TISSA</bdi>.</div>
  </div>`;
  document.body.classList.add("is-printing");
  setTimeout(() => { window.print(); document.body.classList.remove("is-printing"); }, 60);
}

function printSale(kind, id){
  if (kind === "order"){
    const o = loadOrders().find(x => x.code === id);
    if (!o) return;
    printDoc({
      title: "فاتورة طلبية",
      code: o.code, ts: o.ts, customer: o.name, phone: o.phone,
      items: (o.items || []).map(it => ({ name: it.name, qty: Number(it.qty) || 0, unit: Number(it.unit) || 0 })),
      total: Number(o.total) || 0,
      note: o.note || ""
    });
    return;
  }
  if (kind === "installment"){
    const s = readInstallments().find(x => x.id === id);
    if (!s) return;
    printDoc({
      title: "فاتورة بيع بالتقسيط",
      code: "T-" + s.id.slice(-4).toUpperCase(),
      ts: s.date, customer: s.name, phone: s.phone,
      items: s.items, total: s.total,
      paid: paidOf(s), due: dueOf(s),
      serials: s.serials,
      note: s.note
    });
    return;
  }
  const s = readSales().find(x => x.id === id);
  if (!s) return;
  printDoc({
    title: "وصل بيع",
    code: s.code, ts: s.ts, customer: s.customer, phone: s.phone,
    items: s.items, total: s.total, note: s.note
  });
}

/* ---------------- quick sale at the counter ---------------- */
let saleDraft = [];

function openQuickSale(){
  saleDraft = [];
  $("#saleCustomer").value = "";
  $("#salePhone").value = "";
  $("#saleNote").value = "";
  $("#saleErr").hidden = true;
  $("#salePrint").checked = false;
  const opts = products.map(p => `<option value="${esc(p.id)}">${esc(p.name)} — ${money(p.price)} · ${stockOf(p)} في المخزون</option>`).join("");
  $("#saleProduct").innerHTML = opts || `<option value="">لا توجد منتجات</option>`;
  $("#saleQty").value = "1";
  $("#saleUnit").value = products.length ? String(products[0].price) : "";
  renderSaleDraft();
  $("#saleModal").hidden = false;
  document.body.style.overflow = "hidden";
  setTimeout(() => { if (products.length) $("#saleQty").focus(); }, 60);
}
function closeQuickSale(){
  $("#saleModal").hidden = true;
  document.body.style.overflow = "";
}
function renderSaleDraft(){
  const box = $("#saleDraft");
  const total = saleDraft.reduce((a, l) => a + l.qty * l.unit, 0);
  if (!saleDraft.length){
    box.innerHTML = `<p class="hint">لم تُضف أي سطر بعد. اختر منتجًا والكمية والثمن، ثم «إضافة السطر».</p>`;
    $("#saleTotal").textContent = money(0);
    $("#saleSave").disabled = true;
    return;
  }
  box.innerHTML = saleDraft.map((l, i) => `<div class="line-row">
    <span class="line-name">${esc(l.name)}</span>
    <span class="line-qty">${l.qty} × ${money(l.unit)}</span>
    <b>${money(l.qty * l.unit)}</b>
    <button type="button" class="mini tiny danger" data-saledel="${i}">حذف</button>
  </div>`).join("");
  $("#saleTotal").textContent = money(total);
  $("#saleSave").disabled = false;
}
function addSaleLine(){
  const pid = $("#saleProduct").value;
  const p = products.find(x => x.id === pid);
  if (!p){ toast("اختر منتجًا."); return; }
  const qty = Math.round(Number($("#saleQty").value));
  const unit = Math.round(Number($("#saleUnit").value));
  if (!Number.isFinite(qty) || qty <= 0){ toast("اكتب كمية صحيحة."); return; }
  if (!Number.isFinite(unit) || unit <= 0){ toast("اكتب ثمن البيع."); return; }
  const inDraft = saleDraft.filter(l => l.productId === pid).reduce((a, l) => a + l.qty, 0);
  if (qty + inDraft > stockOf(p)){ toast(`المخزون لا يكفي: ${p.name} فيه ${stockOf(p)} فقط.`); return; }
  const found = saleDraft.find(l => l.productId === pid && l.unit === unit);
  if (found) found.qty += qty;
  else saleDraft.push({ productId: pid, name: p.name, qty, unit, cost: costOf(p) });
  renderSaleDraft();
  $("#saleQty").value = "1";
}
function submitQuickSale(e){
  e.preventDefault();
  const err = $("#saleErr");
  err.hidden = true;
  if (!saleDraft.length){
    err.textContent = "أضف سطرًا واحدًا على الأقل.";
    err.hidden = false;
    return;
  }
  for (const l of saleDraft){
    const p = products.find(x => x.id === l.productId);
    if (!p || stockOf(p) < l.qty){
      err.textContent = `المخزون لا يكفي في «${l.name}».`;
      err.hidden = false;
      return;
    }
  }
  const code = nextSaleCode();
  saleDraft.forEach(l => {
    const p = products.find(x => x.id === l.productId);
    if (!p) return;
    p.stock = Math.max(0, stockOf(p) - l.qty);
    sellUnits(p, l.qty, code);
  });
  const total = saleDraft.reduce((a, l) => a + l.qty * l.unit, 0);
  const rec = {
    id: "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    ts: Date.now(),
    code,
    customer: $("#saleCustomer").value.trim(),
    phone: $("#salePhone").value.trim(),
    note: $("#saleNote").value.trim(),
    items: saleDraft.map(l => Object.assign({}, l)),
    total
  };
  const list = readSales();
  list.unshift(rec);
  if (!saveSales(list)) return;
  const wantPrint = $("#salePrint").checked;
  if (!persist()) return;
  pruneCart();
  saleDraft = [];
  renderAll();
  closeQuickSale();
  toast(`سُجّل بيع ${money(total)}.`);
  if (typeof actLog === "function") actLog({ act: "سجّل بيعًا في المحل", label: (rec.items || []).map(l => `${l.name} × ${l.qty}`).join(" · ") || "بيع", detail: money(total) });
  if (wantPrint) printSale("counter", rec.id);
}

/* ---------------- installments screen ---------------- */
let instFilter = "open";
let instQ = "";
let instPayOpen = null;
const instOpenPanels = new Set();

function instList(){
  const q = instQ.trim().toLowerCase();
  return readInstallments().filter(s => {
    const due = dueOf(s);
    if (instFilter === "open" && due <= 0) return false;
    if (instFilter === "done" && due > 0) return false;
    if (!q) return true;
    return s.name.toLowerCase().includes(q) || String(s.phone).includes(q) || String(s.note || "").toLowerCase().includes(q);
  }).sort((a, b) => {
    const da = dueOf(a), db = dueOf(b);
    if ((da > 0) !== (db > 0)) return da > 0 ? -1 : 1;
    if (da > 0) return a.date - b.date;      /* the oldest debt comes first */
    return b.date - a.date;
  });
}

function instRow(s){
  const paid = paidOf(s), due = dueOf(s), total = Math.max(1, s.total);
  const pct = Math.min(100, Math.round((paid / total) * 100));
  const open = due > 0;
  const wa = toWaPhone(s.phone);
  const panel = instOpenPanels.has(s.id);
  const payMsg = encodeURIComponent(`السلام عليكم${s.name ? " " + s.name : ""}، تذكير بخصوص الباقي ${money(due)} عند ELECTRO TISSA.`);
  const itemTxt = s.items.map(i => `${i.name} × ${i.qty}`).join(" · ");
  return `<article class="debt-row${open ? " is-open" : " is-done"}" data-inst="${esc(s.id)}">
    <div class="debt-head">
      <div class="debt-who">
        <b>${esc(s.name || "بلا اسم")}</b>
        <span dir="ltr">${esc(s.phone || "—")}</span>
      </div>
      <div class="debt-due">
        <b>${open ? money(due) : "خالص"}</b>
        <span>${open ? `متبقٍ من ${money(s.total)}` : `دُفع ${money(s.total)}`}</span>
      </div>
    </div>
    <div class="debt-meta">
      <span>${ico("calendar")}${esc(fmtISO(isoDate(new Date(s.date))))} · ${esc(agoText(s.date))}</span>
      <span>${ico("wallet")}دُفع ${money(paid)} (${pct}%) · ${countOf(s.payments.length, "دفعة واحدة", "دفعتان", "دفعات", "دفعة")}</span>
      ${itemTxt ? `<span>${ico("box")}${esc(itemTxt)}</span>` : ""}
      ${s.serials.length ? `<span dir="ltr">${ico("hash")}${esc(s.serials.join(" · "))}</span>` : ""}
    </div>
    <div class="debt-bar"><i style="width:${pct}%"></i></div>
    ${s.note ? `<p class="debt-note">${esc(s.note)}</p>` : ""}
    <div class="debt-acts">
      ${open ? `<button type="button" class="mini" data-payopen>${ico("wallet")}<span>تسجيل دفعة</span></button>` : `<span class="mini is-on">مسدّد بالكامل</span>`}
      <button type="button" class="mini" data-invoice="${esc(s.id)}">${ico("copy")}<span>فاتورة</span></button>
      <button type="button" class="mini${panel ? " is-on" : ""}" data-histopen>${ico("chart")}<span>الدفعات (${s.payments.length})</span></button>
      ${wa ? `<a class="mini wa" href="https://wa.me/${esc(wa)}?text=${payMsg}" target="_blank" rel="noopener noreferrer">${ico("wa")}<span>واتساب</span></a>` : ""}
      <button type="button" class="mini danger" data-instdel>${ico("trash")}<span>حذف</span></button>
    </div>
    ${open ? `<div class="debt-pay"${instPayOpen === s.id ? "" : " hidden"}>
      <div class="fld">
        <label>المبلغ المدفوع الآن (د.م)</label>
        <input data-payamt type="number" inputmode="numeric" min="1" max="${due}" step="1" placeholder="مثال: 200" dir="ltr">
      </div>
      <div class="debt-pay-acts">
        <button type="button" class="btn btn-primary" data-paydo>تسجيل الدفعة</button>
        <button type="button" class="mini" data-payall>الباقي كامل (${money(due)})</button>
      </div>
    </div>` : ""}
    <div class="debt-hist"${panel ? "" : " hidden"}>
      ${s.payments.length ? s.payments.map((p, i) => `<div class="pay-row">
        <span>${esc(fmtISO(isoDate(new Date(p.ts))))}</span>
        <b>${money(p.amount)}</b>
        ${p.note ? `<span class="pay-note">${esc(p.note)}</span>` : ""}
        <button type="button" class="mini tiny danger" data-paydel="${i}">حذف</button>
      </div>`).join("") : `<p class="hint">لا توجد دفعات مسجّلة بعد.</p>`}
    </div>
  </article>`;
}

function renderInstallments(){
  const box = $("#instList");
  if (!box) return;
  const all = readInstallments();
  const openList = all.filter(s => dueOf(s) > 0);
  const dueTotal = openList.reduce((a, s) => a + dueOf(s), 0);
  const people = new Set(openList.map(s => String(s.phone || "").replace(/\D/g, "").slice(-9) || s.name));

  const dEl = $("#instDue"), nEl = $("#instOpen"), cEl = $("#instCust"), sub = $("#instDueSub");
  if (dEl) dEl.innerHTML = `${dueTotal} <i>د.م</i>`;
  if (nEl) nEl.textContent = String(openList.length);
  if (cEl) cEl.textContent = String(people.size);
  if (sub) sub.textContent = openList.length
    ? `على ${countOf(people.size, "عميل واحد", "عميلين", "عملاء", "عميلًا")} · أقدم دين ${agoText(Math.min(...openList.map(s => s.date)))}`
    : "لا يوجد أي دين مسجّل";

  const bd = $("#badgeInst");
  if (bd){ bd.hidden = openList.length === 0; bd.textContent = openList.length > 9 ? "9+" : String(openList.length); }
  const st = $("#statDebt");
  if (st) st.innerHTML = `${dueTotal} <i>د.م</i>`;
  const stn = $("#statDebtN");
  if (stn) stn.textContent = openList.length
    ? `${countOf(openList.length, "بيع واحد", "بيعان", "مبيعات", "بيعًا")} على ${countOf(people.size, "عميل واحد", "عميلين", "عملاء", "عميلًا")}`
    : "لا توجد ديون بعد";

  const chips = $("#instFilters");
  if (chips){
    chips.innerHTML = [["open", "عليهم دين"], ["done", "مسدّدة"], ["all", "الكل"]]
      .map(([k, t]) => {
        const n = k === "open" ? openList.length : k === "done" ? all.length - openList.length : all.length;
        return `<button type="button" class="chip-f${instFilter === k ? " is-on" : ""}" data-instf="${k}">${t} <i>${n}</i></button>`;
      }).join("");
  }

  const list = instList();
  const cnt = $("#instCount");
  if (cnt) cnt.textContent = all.length === 0
    ? "لا توجد ديون بعد"
    : `${list.length} من ${countOf(all.length, "بيع واحد", "بيعين", "مبيعات", "بيعًا")}`;

  if (!list.length){
    box.innerHTML = all.length
      ? `<div class="adm-empty">${ico("wallet")}<b>لا يوجد بيع بهذا الوصف</b><p>جرّب اسمًا أو رقمًا آخر، أو غيّر التصفية.</p></div>`
      : `<div class="adm-empty">${ico("wallet")}<b>لا توجد ديون بعد</b><p>سجّل دَينًا: الزبون، الهاتف، المبلغ، وما دفعه الآن. يبقى الباقي ظاهرًا هنا حتى يُسدَّد.</p></div>`;
    paintIcons(box);
    return;
  }
  box.innerHTML = list.map(instRow).join("");
  paintIcons(box);
}

function openInstModal(){
  $("#iName").value = "";
  $("#iPhone").value = "";
  $("#iTotal").value = "";
  $("#iPaid").value = "0";
  $("#iDate").value = isoToday();
  $("#iQty").value = "1";
  $("#iNote").value = "";
  const opts = [`<option value="">بدون منتج (مبلغ يدوي)</option>`]
    .concat(products.map(p => `<option value="${esc(p.id)}">${esc(p.name)} — ${money(p.price)} · ${stockOf(p)} في المخزون</option>`));
  $("#iProduct").innerHTML = opts.join("");
  $("#iStockOn").checked = true;
  $("#iStockRow").hidden = true;
  $("#instErr").hidden = true;
  $("#instModal").hidden = false;
  document.body.style.overflow = "hidden";
  setTimeout(() => $("#iName").focus(), 60);
}
function closeInstModal(){
  $("#instModal").hidden = true;
  document.body.style.overflow = "";
}

function submitInst(e){
  e.preventDefault();
  const err = $("#instErr");
  err.hidden = true;
  const name = $("#iName").value.trim();
  const phone = $("#iPhone").value.trim();
  const total = Math.round(Number($("#iTotal").value));
  const paidRaw = $("#iPaid").value.trim();
  const paid = paidRaw === "" ? 0 : Math.round(Number(paidRaw));
  const dateISO = $("#iDate").value;
  const pid = $("#iProduct").value;
  const qty = Math.max(1, Math.round(Number($("#iQty").value) || 1));
  const note = $("#iNote").value.trim();
  const stockOn = $("#iStockOn").checked && !!pid;

  const fail = (msg, sel) => { err.textContent = msg; err.hidden = false; if (sel) $(sel).focus(); };

  if (!name) return fail("اكتب اسم الزبون.", "#iName");
  if (String(phone).replace(/\D/g, "").length < 6) return fail("اكتب رقم هاتف صحيح.", "#iPhone");
  if (!Number.isFinite(total) || total <= 0) return fail("اكتب مجموع البيع بالدرهم.", "#iTotal");
  if (!Number.isFinite(paid) || paid < 0) return fail("المبلغ المدفوع يجب أن يكون 0 أو أكثر.", "#iPaid");
  if (paid > total) return fail("المبلغ المدفوع أكبر من مجموع البيع.", "#iPaid");

  const p = pid ? products.find(x => x.id === pid) : null;
  if (stockOn && p && stockOf(p) < qty) return fail(`المخزون لا يكفي: ${p.name} فيه ${stockOf(p)} فقط.`, "#iQty");

  let serials = [];
  const items = [];
  if (p){
    const unit = Math.max(1, Math.round(total / qty));
    items.push({ productId: p.id, name: p.name, qty, unit, cost: costOf(p) });
  }
  if (stockOn && p){
    p.stock = Math.max(0, stockOf(p) - qty);
    serials = sellUnits(p, qty, "inst");
    if (!persist()) return;
    pruneCart();
  }

  const ts = dateFromISOInput(dateISO);
  const sale = {
    id: "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name, phone, total,
    date: ts,
    note,
    items,
    serials,
    payments: paid > 0 ? [{ ts, amount: paid, note: "دفعة أولى" }] : []
  };
  const list = readInstallments();
  list.unshift(sale);
  if (!saveInstallments(list)) return;
  renderAll();
  closeInstModal();
  toast(paid > 0 ? `سُجّل البيع. الباقي ${money(total - paid)}.` : `سُجّل البيع. الباقي ${money(total)}.`);
  if (typeof actLog === "function") actLog({ act: "سجّل بيعًا بالتقسيط", label: (typeof instDraftName === "function" ? instDraftName() : "بيع بالتقسيط"), detail: `المجموع ${money(total)} · دُفع ${money(paid)}` });
}

function addPayment(id, amount, note){
  const list = readInstallments();
  const s = list.find(x => x.id === id);
  if (!s) return;
  const due = dueOf(s);
  const amt = Math.round(Number(amount));
  if (!Number.isFinite(amt) || amt <= 0){ toast("اكتب مبلغًا أكبر من صفر."); return; }
  if (amt > due){ toast(`الباقي ${money(due)} فقط.`); return; }
  s.payments.push({ ts: Date.now(), amount: amt, note: note || "" });
  if (!saveInstallments(list)) return;
  renderAll();
  const left = due - amt;
  toast(left > 0 ? `سُجّلت دفعة ${money(amt)}. الباقي ${money(left)}.` : "تم تسديد المبلغ كاملًا.");
  if (typeof actLog === "function") actLog({ act: "سجّل دفعة على دين", label: s.name || "بلا اسم", detail: `${money(amt)} · الباقي ${money(left)}` });
}

function deletePayment(id, index){
  const list = readInstallments();
  const s = list.find(x => x.id === id);
  if (!s || !s.payments[index]) return;
  const amt = s.payments[index].amount;
  s.payments.splice(index, 1);
  if (!saveInstallments(list)) return;
  renderAll();
  toast(`حُذفت دفعة ${money(amt)}.`);
  if (typeof actLog === "function") actLog({ act: "حذف دفعة من دين", label: s.name || "بلا اسم", detail: money(amt) });
}

async function deleteInstallment(id){
  const list = readInstallments();
  const s = list.find(x => x.id === id);
  if (!s) return;
  const ok = await askConfirm("حذف بيع بالتقسيط", `سيُحذف بيع «${s.name}» بمبلغ ${money(s.total)} من هذا الجهاز. لا يمكن التراجع.`, "حذف البيع");
  if (!ok) return;
  if (!saveInstallments(readInstallments().filter(x => x.id !== id))) return;
  renderAll();
  toast("حُذف البيع.");
  if (typeof actLog === "function") actLog({ act: "حذف بيعًا بالتقسيط", label: s.name || "بلا اسم", detail: money(s.total) });
}

/* ---------------- wiring ---------------- */
function salesWire(){
  const on = (sel, ev, fn) => { const el = $(sel); if (el) el.addEventListener(ev, fn); };

  on("#salesPeriod", "click", e => {
    const b = e.target.closest(".period-btn");
    if (!b) return;
    salesPeriod = b.dataset.sp;
    if (salesPeriod === "custom"){
      if (!$("#salesFrom").value) $("#salesFrom").value = isoDate(new Date(dayStart(29)));
      if (!$("#salesTo").value) $("#salesTo").value = isoToday();
      salesFrom = $("#salesFrom").value;
      salesTo = $("#salesTo").value;
    }
    renderSales();
  });
  on("#salesFrom", "change", e => { salesFrom = e.target.value; renderSales(); });
  on("#salesTo", "change", e => { salesTo = e.target.value; renderSales(); });
  on("#salesFilters", "click", e => {
    const b = e.target.closest("[data-sk]");
    if (!b) return;
    salesKind = b.getAttribute("data-sk");
    renderSales();
  });
  on("#salesList", "click", e => {
    if (e.target.closest("[data-goto-inst]")){ switchTab("installments"); return; }
    const inv = e.target.closest("[data-invoice]");
    if (!inv) return;
    const row = inv.closest("[data-sale]");
    if (!row) return;
    printSale(row.getAttribute("data-kind"), row.getAttribute("data-sale"));
  });

  /* quick sale */
  on("#saleBtn", "click", openQuickSale);
  on("#saleAdd", "click", addSaleLine);
  on("#saleForm", "submit", submitQuickSale);
  $$("[data-close-sale]").forEach(el => el.addEventListener("click", closeQuickSale));
  on("#saleDraft", "click", e => {
    const d = e.target.closest("[data-saledel]");
    if (!d) return;
    saleDraft.splice(Number(d.getAttribute("data-saledel")), 1);
    renderSaleDraft();
  });
  on("#saleProduct", "change", () => {
    const p = products.find(x => x.id === $("#saleProduct").value);
    if (p) $("#saleUnit").value = String(p.price);
  });

  /* installments */
  on("#instBtn", "click", openInstModal);
  on("#instQ", "input", e => { instQ = e.target.value; renderInstallments(); });
  on("#instFilters", "click", e => {
    const b = e.target.closest("[data-instf]");
    if (!b) return;
    instFilter = b.getAttribute("data-instf");
    renderInstallments();
  });
  on("#instForm", "submit", submitInst);
  on("#iProduct", "change", () => {
    const on2 = $("#iProduct").value !== "";
    $("#iStockRow").hidden = !on2;
  });
  $$("[data-close-inst]").forEach(el => el.addEventListener("click", closeInstModal));
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if ($("#saleModal") && !$("#saleModal").hidden) closeQuickSale();
    if ($("#instModal") && !$("#instModal").hidden) closeInstModal();
  });

  on("#instList", "click", async e => {
    const row = e.target.closest(".debt-row");
    if (!row) return;
    const id = row.getAttribute("data-inst");

    const inv = e.target.closest("[data-invoice]");
    if (inv){ printSale("installment", id); return; }

    if (e.target.closest("[data-payopen]")){
      instPayOpen = instPayOpen === id ? null : id;
      renderInstallments();
      const input = $(`.debt-row[data-inst="${id}"] [data-payamt]`);
      if (input) input.focus();
      return;
    }
    if (e.target.closest("[data-histopen]")){
      if (instOpenPanels.has(id)) instOpenPanels.delete(id); else instOpenPanels.add(id);
      renderInstallments();
      return;
    }
    if (e.target.closest("[data-instdel]")){
      if (typeof can === "function" && !can("delete")){ toast("لا تملك صلاحية حذف السجلات."); return; }
      deleteInstallment(id);
      return;
    }
    if (e.target.closest("[data-paydo]")){
      const input = row.querySelector("[data-payamt]");
      addPayment(id, input ? input.value : 0);
      instPayOpen = null;
      return;
    }
    if (e.target.closest("[data-payall]")){
      const s = readInstallments().find(x => x.id === id);
      if (!s) return;
      addPayment(id, dueOf(s));
      instPayOpen = null;
      return;
    }
    const pdel = e.target.closest("[data-paydel]");
    if (pdel){ deletePayment(id, Number(pdel.getAttribute("data-paydel"))); return; }
  });

  on("#instList", "keydown", e => {
    if (e.key !== "Enter") return;
    const input = e.target.closest("[data-payamt]");
    if (!input) return;
    e.preventDefault();
    const row = input.closest(".debt-row");
    addPayment(row.getAttribute("data-inst"), input.value);
    instPayOpen = null;
  });

  renderSales();
  renderInstallments();
  renderDashProfit();
  paintIcons();
}
salesWire();

/* the dashboard's profit card follows the stats period, which admin.js owns */
function renderDashProfit(){
  const el = $("#statProfit");
  if (!el) return;
  const from = (typeof periodFrom === "function") ? periodFrom() : dayStart(6);
  const list = allSales().filter(s => s.ts >= from);
  const revenue = list.reduce((a, s) => a + s.total, 0);
  const cost = list.reduce((a, s) => a + s.costTotal, 0);
  el.innerHTML = `${revenue - cost} <i>د.م</i>`;
  const lbl = $("#statProfitLbl");
  if (lbl) lbl.textContent = `صافي الربح · ${typeof periodLabel === "function" ? periodLabel() : ""}`;
}
document.addEventListener("click", e => {
  if (e.target.closest("#periodRow .period-btn")) setTimeout(renderDashProfit, 0);
});

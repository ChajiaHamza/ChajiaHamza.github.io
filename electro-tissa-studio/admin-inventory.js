/* ============================================================
   ELECTRO TISSA — store #2 · admin, stock
   Quantity, purchase price, serials, warranty, and the purchases
   that put pieces on the shelf.

   A product keeps its quantity (p.stock, the number the store
   reads) and, under p.units, one record per physical piece:
   serial, warranty end, in or out. Adding a piece, selling one,
   delivering an order or booking a purchase moves the quantity —
   the ledger and the number move together, and any drift between
   them is shown, never hidden.

   Loaded after admin.js and admin-plus.js; shares their state.
   ============================================================ */

const PUR_KEY = "et3-purchases";
const WARRANTY_MONTHS = 12;     /* pre-filled warranty length for a new piece */
const WARRANTY_SOON = 60;       /* days before the end that count as "soon" */
const LOW_STOCK = 5;

/* icons this phase adds, in the panel's own line style */
Object.assign(ICONS, {
  shield: '<path d="M12 3 5 6v5.6c0 4.5 3 7.9 7 9.4 4-1.5 7-4.9 7-9.4V6l-7-3Z"/><path d="m9 11.8 2.2 2.2L15.2 10"/>',
  wallet: '<rect x="3.5" y="6.5" width="17" height="12" rx="2.5"/><path d="M3.5 10.5h17"/><circle cx="16.8" cy="14.2" r="1.2"/>',
  hash: '<path d="M9.5 4 8 20M16 4l-1.5 16M4.5 9h15M4 15h15"/>',
  calendar: '<rect x="3.5" y="5.5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3.5v4M16 3.5v4"/>',
  truck: '<path d="M3 7h9v9H3z"/><path d="M12 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="16.5" cy="18" r="1.6"/>',
  users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M16 5.6a3 3 0 0 1 0 5.8"/><path d="M17.5 19a5 5 0 0 0-2-4"/>'
});

/* ---------------- dates ---------------- */
const pad2 = n => String(n).padStart(2, "0");
const isoDate = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const isoToday = () => isoDate(new Date());
function isoInMonths(months){
  const d = new Date();
  const day = d.getDate();
  d.setMonth(d.getMonth() + months);
  if (d.getDate() < day) d.setDate(0);   /* 31 Jan + a month must not roll into March */
  return isoDate(d);
}
function parseISO(s){
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ""));
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}
function fmtISO(s){
  const d = parseISO(s);
  return d ? `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}` : "";
}
function daysFromToday(iso){
  const d = parseISO(iso);
  if (!d) return null;
  const n = new Date();
  const today = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  return Math.round((d - today) / 86400000);
}
function agoText(ts){
  const days = Math.floor((Date.now() - Number(ts || 0)) / 86400000);
  if (!Number.isFinite(days) || days < 0 || days === 0) return "اليوم";
  if (days === 1) return "أمس";
  return `منذ ${countOf(days, "يوم", "يومين", "أيام", "يومًا")}`;
}
function dateFromISOInput(v){
  const d = parseISO(v);
  if (!d) return Date.now();
  d.setHours(12, 0, 0, 0);   /* noon keeps the day stable in every timezone */
  return d.getTime();
}

/* ---------------- quantity, cost, units ---------------- */
const unitsOf = p => (p && Array.isArray(p.units)) ? p.units : [];
const stockOf = p => Math.max(0, Math.round(Number(p && p.stock) || 0));
const costOf = p => Math.max(0, Math.round(Number(p && p.cost) || 0));
const unitsIn = p => unitsOf(p).filter(u => u.state !== "out");
const unitId = () => "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* the products list searches serials too (admin.js calls this) */
function serialMatch(p, q){
  if (!q) return false;
  return unitsOf(p).some(u => String(u.serial || "").toLowerCase().includes(q));
}

function warrantyInfo(u){
  const d = daysFromToday(u.warranty);
  if (d === null) return { k: "none", t: "بلا ضمان مسجّل" };
  if (d < 0) return { k: "ended", t: "انتهى الضمان" };
  if (d === 0) return { k: "soon", t: "ينتهي الضمان اليوم" };
  if (d <= WARRANTY_SOON) return { k: "soon", t: `ينتهي بعد ${countOf(d, "يوم", "يومين", "أيام", "يومًا")}` };
  return { k: "ok", t: `حتى ${fmtISO(u.warranty)}` };
}
function warrantySoon(u){
  if (u.state === "out" || !u.warranty) return false;
  const d = daysFromToday(u.warranty);
  return d !== null && d <= WARRANTY_SOON;
}

/* every stock write goes through here: save, refresh the store's cart,
   repaint, and say what happened. */
function afterStockChange(msg){
  if (!persist()) return false;
  pruneCart();
  renderAll();
  if (msg) toast(msg);
  return true;
}

function addUnit(pid, serial, warranty){
  const p = products.find(x => x.id === pid);
  if (!p) return false;
  if (!Array.isArray(p.units)) p.units = [];
  const s = String(serial || "").trim();
  if (s && p.units.some(u => String(u.serial || "").toLowerCase() === s.toLowerCase())){
    toast("هذا الرقم التسلسلي مسجّل في هذا المنتج من قبل.");
    return false;
  }
  const w = /^\d{4}-\d{2}-\d{2}$/.test(String(warranty || "")) ? warranty : "";
  p.units.push({ id: unitId(), serial: s, warranty: w, state: "in", addedAt: Date.now(), outAt: 0, orderCode: "", note: "" });
  p.stock = stockOf(p) + 1;
  return afterStockChange(`${p.name}: أُضيفت قطعة${s ? " برقم " + s : ""} · المخزون ${p.stock}`);
}

function removeUnit(pid, uid){
  const p = products.find(x => x.id === pid);
  if (!p) return;
  const i = unitsOf(p).findIndex(u => u.id === uid);
  if (i < 0) return;
  const u = p.units[i];
  if (u.state !== "out") p.stock = Math.max(0, stockOf(p) - 1);
  p.units.splice(i, 1);
  afterStockChange(`${p.name}: حُذفت القطعة${u.serial ? " " + u.serial : ""} · المخزون ${p.stock}`);
}

function toggleUnitState(pid, uid){
  const p = products.find(x => x.id === pid);
  if (!p) return;
  const u = unitsOf(p).find(x => x.id === uid);
  if (!u) return;
  if (u.state === "out"){
    u.state = "in"; u.outAt = 0; u.orderCode = "";
    p.stock = stockOf(p) + 1;
    afterStockChange(`${p.name}: رجعت القطعة إلى المخزون · ${p.stock}`);
  } else {
    u.state = "out"; u.outAt = Date.now();
    p.stock = Math.max(0, stockOf(p) - 1);
    afterStockChange(`${p.name}: بيعت القطعة · المخزون ${p.stock}`);
  }
}

/* a sale takes the oldest pieces out of the ledger */
function sellUnits(p, qty, code){
  if (!p || !qty) return [];
  const list = unitsOf(p).filter(u => u.state !== "out").sort((a, b) => (a.addedAt || 0) - (b.addedAt || 0));
  const taken = list.slice(0, qty);
  taken.forEach(u => { u.state = "out"; u.outAt = Date.now(); u.orderCode = String(code || ""); });
  return taken.map(u => u.serial).filter(Boolean);
}
function returnUnits(p, qty, code){
  if (!p || !qty) return;
  const list = unitsOf(p)
    .filter(u => u.state === "out" && (!code || u.orderCode === code))
    .sort((a, b) => (b.outAt || 0) - (a.outAt || 0));
  list.slice(0, qty).forEach(u => { u.state = "in"; u.outAt = 0; u.orderCode = ""; });
}

/* the ledger and the quantity drifted apart: one tap to match them */
function syncStockToUnits(pid){
  const p = products.find(x => x.id === pid);
  if (!p) return;
  const n = unitsIn(p).length;
  p.stock = n;
  afterStockChange(`${p.name}: المخزون الآن ${n}، مطابق للأرقام المسجّلة.`);
}

/* delivering an order takes its pieces out of stock and remembers what
   they cost; undoing the delivery puts them back. admin.js calls this. */
function moveOrderStock(before, after){
  if (!after) return;
  const wasDone = !!before && stKey(before) === "done";
  const nowDone = stKey(after) === "done";
  if (wasDone === nowDone) return;

  if (nowDone){
    if (after.stockMoved) return;
    const moved = {};
    after.costs = (after.items || []).map(it => {
      const p = products.find(x => x.id === it.id) || products.find(x => x.name === it.name);
      return p ? costOf(p) : 0;
    });
    (after.items || []).forEach(it => {
      const p = products.find(x => x.id === it.id) || products.find(x => x.name === it.name);
      if (!p) return;
      const q = Math.max(0, Math.round(Number(it.qty) || 0));
      if (!q) return;
      p.stock = Math.max(0, stockOf(p) - q);
      sellUnits(p, q, after.code);
      moved[p.id] = (moved[p.id] || 0) + q;
    });
    after.stockMoved = moved;
    persist(); pruneCart(); renderAll();
    const n = Object.values(moved).reduce((a, b) => a + b, 0);
    if (n) toast(`خُصمت ${countOf(n, "قطعة", "قطعتان", "قطع", "قطعة")} من المخزون لهذه الطلبية.`);
    return;
  }

  if (before.stockMoved){
    Object.keys(before.stockMoved).forEach(pid => {
      const p = products.find(x => x.id === pid);
      if (!p) return;
      const q = Number(before.stockMoved[pid]) || 0;
      p.stock = stockOf(p) + q;
      returnUnits(p, q, after.code);
    });
    after.stockMoved = null;
    persist(); pruneCart(); renderAll();
    toast("أُعيدت كمية الطلبية إلى المخزون.");
  }
}

/* ---------------- inventory screen ---------------- */
let invQ = "";
let invFilter = "all";
const invOpen = new Set();

const INV_FILTERS = [
  { k: "all", t: "كل المنتجات" },
  { k: "out", t: "ناقص" },
  { k: "low", t: "منخفض" },
  { k: "noserial", t: "بلا أرقام" },
  { k: "warranty", t: "ضمان قريب" }
];

function invList(){
  const q = invQ.trim().toLowerCase();
  return products.filter(p => {
    const inStock = unitsIn(p);
    if (invFilter === "out" && !soldOut(p)) return false;
    if (invFilter === "low" && !(stockOf(p) > 0 && stockOf(p) <= LOW_STOCK)) return false;
    if (invFilter === "noserial" && inStock.length) return false;
    if (invFilter === "warranty" && !inStock.some(warrantySoon)) return false;
    if (!q) return true;
    return p.name.toLowerCase().includes(q)
      || p.cat.toLowerCase().includes(q)
      || String(p.brand || "").toLowerCase().includes(q)
      || serialMatch(p, q);
  });
}

function invTags(p){
  const inStock = unitsIn(p);
  const tags = [];
  const soon = inStock.filter(warrantySoon).length;
  const money2 = (typeof can !== "function") || can("money");
  if (inStock.length) tags.push(`<span class="inv-tag ok">${ico("hash")}${countOf(inStock.length, "رقم مسجّل", "رقمان مسجّلان", "أرقام مسجّلة", "رقمًا مسجّلًا")}</span>`);
  else tags.push(`<span class="inv-tag none">${ico("hash")}بلا أرقام تسلسلية</span>`);
  if (soon) tags.push(`<span class="inv-tag warn">${ico("shield")}${countOf(soon, "ضمان ينتهي قريبًا", "ضمانان ينتهيان قريبًا", "ضمانات تنتهي قريبًا", "ضمانًا ينتهي قريبًا")}</span>`);
  if (inStock.length && inStock.length !== stockOf(p)) tags.push(`<span class="inv-tag bad">${ico("alert")}العدد لا يطابق الأرقام</span>`);
  if (soldOut(p)) tags.push(`<span class="inv-tag bad">${ico("alert")}ناقص في المتجر</span>`);
  else if (stockOf(p) > 0 && stockOf(p) <= LOW_STOCK) tags.push(`<span class="inv-tag warn">${ico("alert")}${countOf(stockOf(p), "قطعة واحدة", "قطعتان", "قطع", "قطعة")} فقط`);
  if (money2 && costOf(p) > 0) tags.push(`<span class="inv-tag cost">${ico("wallet")}الشراء ${money(costOf(p))} · الربح ${money(p.price - costOf(p))}</span>`);
  else if (money2) tags.push(`<span class="inv-tag none">${ico("wallet")}بلا ثمن شراء</span>`);
  return tags.join("");
}

function unitRow(p, u){
  const w = warrantyInfo(u);
  const out = u.state === "out";
  return `<div class="unit-row${out ? " is-out" : ""}" data-unit="${esc(u.id)}">
    <span class="u-serial" dir="ltr">${u.serial ? esc(u.serial) : "بلا رقم"}</span>
    <span class="u-state">${out ? "بيعت" : "في المخزون"}</span>
    <span class="u-warranty is-${w.k}">${ico("shield")}<span>${esc(w.t)}</span></span>
    <span class="u-acts">
      <button type="button" class="mini tiny" data-unitsell="${esc(u.id)}">${out ? "إرجاع" : "بيع"}</button>
      <button type="button" class="mini tiny danger" data-unitdel="${esc(u.id)}">حذف</button>
    </span>
  </div>`;
}

function invRow(p){
  const open = invOpen.has(p.id);
  const list = unitsOf(p).slice().sort((a, b) => {
    if ((a.state === "out") !== (b.state === "out")) return a.state === "out" ? 1 : -1;
    return (b.addedAt || 0) - (a.addedAt || 0);
  });
  const n = unitsOf(p).length;
  return `<article class="inv-row${soldOut(p) ? " is-out" : ""}" data-id="${esc(p.id)}">
    <div class="inv-head">
      <img class="prow-thumb" src="${esc(imgSrc(p.img))}" alt="" width="56" height="56" loading="lazy">
      <div class="inv-main">
        <b class="prow-name">${esc(p.name)}</b>
        <div class="prow-meta"><span>${esc(p.cat)}</span><span class="dot"></span><span>${money(p.price)}</span><span class="dot"></span><span>الحد الأدنى ${p.min}</span></div>
        <div class="inv-tags">${invTags(p)}</div>
      </div>
      <div class="inv-qty${stockOf(p) === 0 ? " zero" : ""}">
        <b>${stockOf(p)}</b>
        <span>قطعة</span>
      </div>
    </div>
    <div class="inv-acts">
      <button type="button" class="mini${open ? " is-on" : ""}" data-invopen>${ico("hash")}<span>الأرقام (${n})</span></button>
      <button type="button" class="mini" data-invadd>${ico("plus")}<span>قطعة جديدة</span></button>
      <button type="button" class="mini" data-edit>${ico("edit")}<span>تعديل</span></button>
    </div>
    <div class="inv-panel"${open ? "" : " hidden"}>
      <form class="inv-add" data-addform novalidate>
        <div class="fld">
          <label>الرقم التسلسلي</label>
          <input data-serial placeholder="امسح أو اكتب الرقم" dir="ltr" autocomplete="off">
        </div>
        <div class="fld">
          <label>نهاية الضمان</label>
          <input data-warranty type="date" value="${isoInMonths(WARRANTY_MONTHS)}" dir="ltr">
        </div>
        <button class="btn btn-primary" type="submit">${ico("plus")}<span>إضافة</span></button>
      </form>
      <div class="unit-list">
        ${list.length ? list.map(u => unitRow(p, u)).join("") : `<p class="hint">لا توجد قطع مسجّلة لهذا المنتج بعد. أضف قطعة برقمها التسلسلي وتاريخ نهاية الضمان، ويزيد المخزون معها.</p>`}
      </div>
      ${n && n !== stockOf(p) ? `<div class="inv-fix">${ico("alert")}<span>${stockOf(p)} قطعة في المخزون و${n} رقمًا مسجّلًا. إن كانت كل القطع مسجّلة، طابق العدد مع الأرقام.</span><button type="button" class="mini" data-invsync>مطابقة</button></div>` : ""}
    </div>
  </article>`;
}

function renderInventory(){
  const box = $("#invList");
  if (!box) return;
  const all = products;
  const totalUnits = all.reduce((a, p) => a + stockOf(p), 0);
  const serials = all.reduce((a, p) => a + unitsIn(p).length, 0);
  const soon = all.reduce((a, p) => a + unitsIn(p).filter(warrantySoon).length, 0);
  const tU = $("#invUnitsTotal"), tS = $("#invSerials"), tW = $("#invWarranty");
  if (tU) tU.textContent = String(totalUnits);
  if (tS) tS.textContent = String(serials);
  if (tW){ tW.textContent = String(soon); tW.classList.toggle("is-bad", soon > 0); }

  const chips = $("#invFilters");
  if (chips){
    chips.innerHTML = INV_FILTERS.map(f => {
      const n = f.k === "all" ? all.length
        : f.k === "out" ? all.filter(soldOut).length
        : f.k === "low" ? all.filter(p => stockOf(p) > 0 && stockOf(p) <= LOW_STOCK).length
        : f.k === "noserial" ? all.filter(p => !unitsIn(p).length).length
        : all.filter(p => unitsIn(p).some(warrantySoon)).length;
      return `<button type="button" class="chip-f${invFilter === f.k ? " is-on" : ""}" data-invf="${f.k}">${f.t} <i>${n}</i></button>`;
    }).join("");
  }

  const list = invList();
  const cnt = $("#invCount");
  if (cnt) cnt.textContent = all.length === 0
    ? "لا توجد منتجات في المتجر"
    : (invQ || invFilter !== "all")
      ? `${list.length} من ${countOf(all.length, "منتج واحد", "منتجين", "منتجات", "منتجًا")}`
      : `${countOf(all.length, "منتج واحد", "منتجين", "منتجات", "منتجًا")} في المخزون`;

  if (!all.length){
    box.innerHTML = `<div class="adm-empty">${ico("box")}<b>لا توجد منتجات في المتجر</b><p>أضف منتجًا من قسم «المنتجات»، ثم سجّل قطعه وأرقامها هنا.</p></div>`;
    paintIcons(box);
    return;
  }
  if (!list.length){
    box.innerHTML = `<div class="adm-empty">${ico("search")}<b>لا يوجد منتج بهذا الوصف</b><p>جرّب اسمًا آخر أو رقمًا تسلسليًا، أو غيّر التصفية.</p></div>`;
    paintIcons(box);
    return;
  }
  box.innerHTML = list.map(invRow).join("");
  paintIcons(box);
}

/* ---------------- purchases: stock coming in, with its cost ---------------- */
function readPurchases(){
  const raw = readLS(PUR_KEY, []);
  return (Array.isArray(raw) ? raw : [])
    .filter(x => x && x.id)
    .map(x => ({
      id: String(x.id),
      ts: Number(x.ts) || 0,
      supplier: String(x.supplier || ""),
      note: String(x.note || ""),
      lines: (Array.isArray(x.lines) ? x.lines : []).map(l => ({
        productId: String(l.productId || ""),
        name: String(l.name || ""),
        qty: Math.max(0, Math.round(Number(l.qty) || 0)),
        unitCost: Math.max(0, Math.round(Number(l.unitCost) || 0))
      })),
      total: Math.max(0, Math.round(Number(x.total) || 0))
    }))
    .sort((a, b) => b.ts - a.ts);
}
function savePurchases(list){
  try { writeLS(PUR_KEY, list); return true; }
  catch { toast("تعذّر حفظ المشتريات في هذا المتصفح."); return false; }
}

let purDraft = [];

function openPurchase(){
  purDraft = [];
  $("#purSupplier").value = "";
  $("#purDate").value = isoToday();
  $("#purNote").value = "";
  $("#purErr").hidden = true;
  const opts = products.map(p => `<option value="${esc(p.id)}">${esc(p.name)} — ${stockOf(p)} في المخزون</option>`).join("");
  $("#purProduct").innerHTML = opts || `<option value="">لا توجد منتجات</option>`;
  $("#purQty").value = "1";
  $("#purCost").value = products.length ? String(costOf(products[0]) || "") : "";
  renderPurDraft();
  $("#purModal").hidden = false;
  document.body.style.overflow = "hidden";
  setTimeout(() => { if (products.length) $("#purCost").focus(); }, 60);
}
function closePurchase(){
  $("#purModal").hidden = true;
  document.body.style.overflow = "";
}
function renderPurDraft(){
  const box = $("#purDraft");
  const total = purDraft.reduce((a, l) => a + l.qty * l.unitCost, 0);
  if (!purDraft.length){
    box.innerHTML = `<p class="hint">لم تُضف أي سطر بعد. اختر منتجًا والكمية وثمن الشراء، ثم «إضافة السطر».</p>`;
    $("#purTotal").textContent = money(0);
    $("#purSave").disabled = true;
    return;
  }
  box.innerHTML = purDraft.map((l, i) => `<div class="line-row">
    <span class="line-name">${esc(l.name)}</span>
    <span class="line-qty">${l.qty} × ${money(l.unitCost)}</span>
    <b>${money(l.qty * l.unitCost)}</b>
    <button type="button" class="mini tiny danger" data-purdel="${i}">حذف</button>
  </div>`).join("");
  $("#purTotal").textContent = money(total);
  $("#purSave").disabled = false;
}
function addPurLine(){
  const pid = $("#purProduct").value;
  const p = products.find(x => x.id === pid);
  if (!p){ toast("اختر منتجًا."); return; }
  const qty = Math.round(Number($("#purQty").value));
  const unitCost = Math.round(Number($("#purCost").value));
  if (!Number.isFinite(qty) || qty <= 0){ toast("اكتب كمية صحيحة."); return; }
  if (!Number.isFinite(unitCost) || unitCost <= 0){ toast("اكتب ثمن الشراء للقطعة."); return; }
  const found = purDraft.find(l => l.productId === pid);
  if (found){ found.qty += qty; found.unitCost = unitCost; }
  else purDraft.push({ productId: pid, name: p.name, qty, unitCost });
  renderPurDraft();
  $("#purQty").value = "1";
}
function submitPurchase(e){
  e.preventDefault();
  const err = $("#purErr");
  err.hidden = true;
  if (!purDraft.length){
    err.textContent = "أضف سطرًا واحدًا على الأقل.";
    err.hidden = false;
    return;
  }
  const ts = dateFromISOInput($("#purDate").value);
  purDraft.forEach(l => {
    const p = products.find(x => x.id === l.productId);
    if (!p) return;
    const before = stockOf(p);
    const oldCost = costOf(p);
    p.stock = before + l.qty;
    p.cost = before > 0 && oldCost > 0
      ? Math.round((before * oldCost + l.qty * l.unitCost) / (before + l.qty))
      : l.unitCost;
  });
  const list = readPurchases();
  list.unshift({
    id: "pur" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    ts,
    supplier: $("#purSupplier").value.trim(),
    note: $("#purNote").value.trim(),
    lines: purDraft.map(l => Object.assign({}, l)),
    total: purDraft.reduce((a, l) => a + l.qty * l.unitCost, 0)
  });
  if (!savePurchases(list)) return;
  const total = purDraft.reduce((a, l) => a + l.qty * l.unitCost, 0);
  purDraft = [];
  if (!persist()) return;
  pruneCart();
  renderAll();
  closePurchase();
  toast(`سُجّل الشراء: ${money(total)} أُضيفت إلى المخزون.`);
}

function renderPurchases(){
  const box = $("#purList");
  if (!box) return;
  const list = readPurchases();
  const month = Date.now() - 30 * 86400000;
  const recent = list.filter(x => x.ts >= month);
  const sub = $("#purSub");
  if (sub){
    const money2 = (typeof can !== "function") || can("money");
    sub.textContent = money2
      ? `${countOf(recent.length, "عملية شراء واحدة", "عمليتان", "عمليات شراء", "عملية شراء")} في 30 يومًا · ${money(recent.reduce((a, x) => a + x.total, 0))}`
      : `${countOf(recent.length, "عملية شراء واحدة", "عمليتان", "عمليات شراء", "عملية شراء")} في 30 يومًا`;
  }
  if (!list.length){
    box.innerHTML = `<div class="adm-empty">${ico("truck")}<b>لا توجد مشتريات مسجّلة</b><p>سجّل ما اشتريته من الموزّع: الكمية وثمن الشراء. يدخل المخزون، ويُحسب الربح من ثمن الشراء هذا.</p></div>`;
    paintIcons(box);
    return;
  }
  const money2 = (typeof can !== "function") || can("money");
  box.innerHTML = list.slice(0, 20).map(x => `
    <div class="pur-row" data-pur="${esc(x.id)}">
      <div class="pur-head">
        <b>${esc(x.supplier || "بدون موزّع")}</b>
        <span>${esc(fmtISO(isoDate(new Date(x.ts))))}</span>
        ${money2 ? `<b class="pur-total">${money(x.total)}</b>` : ""}
      </div>
      <div class="pur-lines">${x.lines.map(l => `<span>${esc(l.name)} × ${l.qty}${money2 ? ` · ${money(l.unitCost)}` : ""}</span>`).join("")}</div>
      ${x.note ? `<p class="hint">${esc(x.note)}</p>` : ""}
      <button type="button" class="mini tiny danger" data-purdrop="${esc(x.id)}">حذف السجل</button>
    </div>`).join("");
  paintIcons(box);
}

function dropPurchase(id){
  savePurchases(readPurchases().filter(x => x.id !== id));
  renderPurchases();
  toast("حُذف سجل الشراء. الكميات التي دخلت المخزون لا تُخصم تلقائيًا.");
}

/* ---------------- wiring ---------------- */
function inventoryWire(){
  const on = (sel, ev, fn) => { const el = $(sel); if (el) el.addEventListener(ev, fn); };

  on("#invQ", "input", e => { invQ = e.target.value; renderInventory(); });
  on("#invFilters", "click", e => {
    const b = e.target.closest("[data-invf]");
    if (!b) return;
    invFilter = b.getAttribute("data-invf");
    renderInventory();
  });

  on("#invList", "click", async e => {
    const row = e.target.closest(".inv-row");
    if (!row) return;
    const id = row.getAttribute("data-id");
    const p = products.find(x => x.id === id);
    if (!p) return;

    if (e.target.closest("[data-invopen]")){
      if (invOpen.has(id)) invOpen.delete(id); else invOpen.add(id);
      renderInventory();
      return;
    }
    if (e.target.closest("[data-invadd]")){
      if (typeof can === "function" && !can("editStock")){ toast("لا تملك صلاحية تعديل المخزون."); return; }
      invOpen.add(id);
      renderInventory();
      const fresh = $(`.inv-row[data-id="${id}"] [data-serial]`);
      if (fresh) fresh.focus();
      return;
    }
    if (e.target.closest("[data-edit]")){ openModal(p); return; }
    if (e.target.closest("[data-invsync]")){ syncStockToUnits(id); return; }

    const sell = e.target.closest("[data-unitsell]");
    if (sell){
      if (typeof can === "function" && !can("editStock")){ toast("لا تملك صلاحية تعديل المخزون."); return; }
      toggleUnitState(id, sell.getAttribute("data-unitsell"));
      return;
    }

    const del = e.target.closest("[data-unitdel]");
    if (del){
      if (typeof can === "function" && !can("editStock")){ toast("لا تملك صلاحية تعديل المخزون."); return; }
      const uid = del.getAttribute("data-unitdel");
      const u = unitsOf(p).find(x => x.id === uid);
      const ok = await askConfirm("حذف قطعة", `ستُحذف القطعة${u && u.serial ? " " + u.serial : ""} من سجل «${p.name}»، وينقص المخزون بواحد إن كانت في المخزون.`, "حذف القطعة");
      if (ok) removeUnit(id, uid);
      return;
    }
  });

  on("#invList", "submit", e => {
    const form = e.target.closest("[data-addform]");
    if (!form) return;
    e.preventDefault();
    if (typeof can === "function" && !can("editStock")){ toast("لا تملك صلاحية تعديل المخزون."); return; }
    const row = form.closest(".inv-row");
    const id = row && row.getAttribute("data-id");
    if (!id) return;
    const serial = form.querySelector("[data-serial]").value;
    const warranty = form.querySelector("[data-warranty]").value;
    if (!addUnit(id, serial, warranty)) return;
    invOpen.add(id);
    renderInventory();
    const fresh = $(`.inv-row[data-id="${id}"] [data-serial]`);
    if (fresh) fresh.focus();
  });

  /* purchases */
  on("#purBtn", "click", openPurchase);
  on("#purAdd", "click", addPurLine);
  on("#purForm", "submit", submitPurchase);
  $$("[data-close-pur]").forEach(el => el.addEventListener("click", closePurchase));
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && $("#purModal") && !$("#purModal").hidden) closePurchase();
  });
  on("#purDraft", "click", e => {
    const d = e.target.closest("[data-purdel]");
    if (!d) return;
    purDraft.splice(Number(d.getAttribute("data-purdel")), 1);
    renderPurDraft();
  });
  on("#purProduct", "change", () => {
    const p = products.find(x => x.id === $("#purProduct").value);
    if (p && costOf(p)) $("#purCost").value = String(costOf(p));
  });
  on("#purList", "click", e => {
    const d = e.target.closest("[data-purdrop]");
    if (!d) return;
    if (typeof can === "function" && !can("delete")){ toast("لا تملك صلاحية حذف السجلات."); return; }
    dropPurchase(d.getAttribute("data-purdrop"));
  });

  renderInventory();
  renderPurchases();
  paintIcons();
}
inventoryWire();

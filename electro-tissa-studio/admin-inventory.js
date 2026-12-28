/* ============================================================
   ELECTRO TISSA — store #2 · admin, stock
   Quantity, purchase price, and the warranty written on the product.

   A product keeps one plain quantity (p.stock, the number the store
   reads). Adding a piece, selling one or delivering an order moves it.

   Loaded after admin.js and admin-plus.js; shares their state.
   ============================================================ */

const LOW_STOCK = 5;

/* icons this phase adds, in the panel's own line style */
Object.assign(ICONS, {
  shield: '<path d="M12 3 5 6v5.6c0 4.5 3 7.9 7 9.4 4-1.5 7-4.9 7-9.4V6l-7-3Z"/><path d="m9 11.8 2.2 2.2L15.2 10"/>',
  wallet: '<rect x="3.5" y="6.5" width="17" height="12" rx="2.5"/><path d="M3.5 10.5h17"/><circle cx="16.8" cy="14.2" r="1.2"/>',
  hash: '<path d="M9.5 4 8 20M16 4l-1.5 16M4.5 9h15M4 15h15"/>',
  calendar: '<rect x="3.5" y="5.5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3.5v4M16 3.5v4"/>',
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

/* every stock write goes through here: save, refresh the store's cart,
   repaint, and say what happened. */
function afterStockChange(msg){
  if (!persist()) return false;
  pruneCart();
  renderAll();
  if (msg) toast(msg);
  return true;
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

/* ---------------- stock, inside the products screen ----------------
   One section, not two. The quantity sits on the product row, the filters
   that used to have a screen of their own sit above the same list, and the
   product's own card carries the warranty and the purchase price. */
let prodStock = "all";                 /* all | out | low */
const STOCK_FILTERS = [
  { k: "all", t: "الكل" },
  { k: "out", t: "ناقص" },
  { k: "low", t: "منخفض" }
];
/* low means a few pieces left but still on sale: a product already under
   its own minimum is counted as ناقص, so the two filters never double-count */
const isLow = p => { const s = stockOf(p); return s > 0 && s <= LOW_STOCK && !soldOut(p); };

function stockFilterHolds(p){
  if (prodStock === "out") return soldOut(p);
  if (prodStock === "low") return isLow(p);
  return true;
}
function setStockFilter(k){
  prodStock = k || "all";
  if (typeof renderProducts === "function") renderProducts();
}

/* the small print on a product row: the warranty written on the product,
   a warning when its quantity is low or gone, and the purchase price when
   the person looking may see money */
function stockTags(p){
  const tags = [];
  const moneyOk = (typeof can !== "function") || can("money");
  if (p.warranty) tags.push(`<span class="inv-tag war">${ico("shield")}ضمان ${esc(p.warranty)}</span>`);
  if (soldOut(p)) tags.push(`<span class="inv-tag bad">${ico("alert")}ناقص في المتجر</span>`);
  else if (isLow(p)) tags.push(`<span class="inv-tag warn">${ico("alert")}${countOf(stockOf(p), "قطعة واحدة", "قطعتان", "قطع", "قطعة")} فقط`);
  if (moneyOk && costOf(p) > 0) tags.push(`<span class="inv-tag cost">${ico("wallet")}الشراء ${money(costOf(p))} · الربح ${money(p.price - costOf(p))}</span>`);
  return tags.join("");
}

function renderInventory(){
  const chips = $("#prodStockChips");
  if (!chips) return;
  const all = products;
  const u = $("#prodUnits");
  if (u) u.textContent = String(all.reduce((a, p) => a + stockOf(p), 0));
  chips.innerHTML = STOCK_FILTERS.map(f => {
    const n = f.k === "all" ? all.length
      : f.k === "out" ? all.filter(soldOut).length
      : all.filter(isLow).length;
    return `<button type="button" class="chip-f${prodStock === f.k ? " is-on" : ""}" data-prodstock="${f.k}">${f.t} <i>${n}</i></button>`;
  }).join("");
}

function inventoryWire(){
  const chips = $("#prodStockChips");
  if (chips) chips.addEventListener("click", e => {
    const b = e.target.closest("[data-prodstock]");
    if (!b) return;
    setStockFilter(b.getAttribute("data-prodstock"));
  });
  renderInventory();
}
inventoryWire();

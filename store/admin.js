/* ============================================================
   تكنو ستور — store #2 · admin
   Statistics, orders, products and out-of-stock for the demo
   store. Everything lives in this browser: products under
   ADMIN_KEY, orders under ORDERS_KEY (written by the store).
   The store reads both, so a change here is visible there.
   ============================================================ */

const ADMIN_KEY = "ts-products";
const ORDERS_KEY = "ts-orders";
/* الدخول صار ببريد إلكتروني وكلمة مرور — انظر admin-users.js */
const SESSION_KEY = "ts-admin-open";
const TAB_KEY = "ts-admin-tab";
const SOUND_KEY = "ts-admin-sound";
const PERIOD_KEY = "ts-admin-period";
const IMG_BASE = "../electro-tissa/images/";   /* the photos live in this repo, under electro-tissa/images */
const NEW_MIN_RANGE = [30, 50];      /* min order qty for a new product */
const NEW_STOCK = 60;
const PHOTO_MAX = 720;               /* px, longest side after resize */

const ICONS = {
  bolt: '<path d="M13.5 3 6.8 13.2h4.4L10 21l6.9-10.4h-4.5L13.5 3Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  arrow: '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><path d="M12 14.5v2"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><path d="M12 8.2v.1"/>',
  box: '<path d="M12 4 5 7.5v9L12 20l7-3.5v-9L12 4Z"/><path d="M5 7.5 12 11l7-3.5M12 11v9"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5"/>',
  edit: '<path d="M4 20h4l10-10-4-4L4 16v4Z"/><path d="m14.5 5.5 4 4"/>',
  trash: '<path d="M4 7h16M9 7V5h6v2M6.5 7l.9 12.1a2 2 0 0 0 2 1.9h5.2a2 2 0 0 0 2-1.9L17.5 7"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/>',
  chart: '<path d="M4 20V13M10 20V6M16 20v-5M22 20H2"/>',
  bag: '<path d="M5.5 8h13l1 12h-15l1-12Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  alert: '<path d="M12 4 3 20h18L12 4Z"/><path d="M12 10v4"/><path d="M12 17.2v.1"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M15 9V6.5A2.5 2.5 0 0 0 12.5 4H6.5A2.5 2.5 0 0 0 4 6.5v6A2.5 2.5 0 0 0 6.5 15H9"/>',
  bell: '<path d="M18 16v-5a6 6 0 1 0-12 0v5l-2 2h16l-2-2Z"/><path d="M10 21h4"/>',
  bellOff: '<path d="M18 16v-5a6 6 0 0 0-9.3-5"/><path d="M6 10v6l-2 2h13"/><path d="m4 4 16 16"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  check: '<path d="m5 13 4.5 4.5L19 7"/>',
  user: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
  call: '<path d="M7 4h3l1.5 4-2 1.5a11 11 0 0 0 5 5L16 12.5 20 14v3a2 2 0 0 1-2.2 2A15 15 0 0 1 5 6.2 2 2 0 0 1 7 4Z"/>',
  sliders: '<path d="M4 7h9M19 7h1M4 17h3M13 17h7"/><circle cx="16" cy="7" r="2.4"/><circle cx="10" cy="17" r="2.4"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  download: '<path d="M12 4v10.5"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M5 20h14"/>',
  users: '<circle cx="9" cy="8" r="3.4"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.2a3.4 3.4 0 0 1 0 6.6"/><path d="M18 14.4a6.5 6.5 0 0 1 3.5 5.6"/>',
  wa: '<path d="M20 11.7a8 8 0 0 1-11.9 7L4 20l1.3-4A8 8 0 1 1 20 11.7Z"/><path d="M9.2 8.6c-.5.6-.4 1.7.4 2.8.8 1.1 2 1.9 2.8 1.9.8 0 1.2-.6 1.3-1l-1.6-.8-.7.6c-.5-.3-1.2-1-1.5-1.5l.6-.7-.7-1.6c-.4 0-.5 0-.6.3Z"/>'
};

const PLACEHOLDER_IMG = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 560"><rect width="560" height="560" fill="#1F242A"/><g fill="none" stroke="#8E959D" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"><path d="M305 150 205 322h82l-22 118 120-192h-88z"/></g></svg>');

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
const ico = (name, cls = "") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
const money = n => `${Number(n) || 0} د.م`;
/* Arabic counting: 1 → one, 2 → two, 3-10 → plural, 11+ → singular accusative. */
function countOf(n, one, two, few, many){
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}
/* A product is on sale only while its stock covers its own minimum. */
const soldOut = p => Number(p.stock) < Number(p.min);

const STATUS = {
  new:    { label: "جديد",       cls: "sb-new" },
  way:    { label: "في الطريق",  cls: "sb-way" },
  done:   { label: "تم الاستلام", cls: "sb-done" },
  cancel: { label: "ملغاة",      cls: "sb-cancel" }
};
const STATUS_ORDER = ["new", "way", "done", "cancel"];
const AR2KEY = { "جديد": "new", "في الطريق": "way", "تم الاستلام": "done", "ملغاة": "cancel" };

function paintIcons(root = document){
  $$("[data-icon]", root).forEach(el => {
    const n = el.getAttribute("data-icon");
    if (ICONS[n] && !el.firstElementChild) el.innerHTML = ico(n);
  });
}

function readLS(k, fb){ try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fb; } catch { return fb; } }
function writeLS(k, v){ localStorage.setItem(k, JSON.stringify(v)); }

let toastT = null;
/* The message shows inside the sticky bar at the top of the panel, in its
   own row: the bar grows, the view moves down, and no price or button of a
   row can ever be sitting behind it. */
function toast(msg){
  const el = $("#admFlash") || $("#toast");
  if (!el) return;
  el.textContent = msg;
  if ("hidden" in el) el.hidden = false; else el.classList.add("is-on");
  clearTimeout(toastT);
  toastT = setTimeout(function () {
    if ("hidden" in el) el.hidden = true; else el.classList.remove("is-on");
  }, 2400);
}

/* The panel's own confirmation dialog, instead of the browser's. */
let confirmResolve = null;
function askConfirm(title, msg, okLabel){
  $("#cTitle").textContent = title;
  $("#cMsg").textContent = msg;
  $("#cYes").textContent = okLabel || "تأكيد";
  $("#confirm").hidden = false;
  return new Promise(resolve => { confirmResolve = resolve; });
}
function answerConfirm(value){
  $("#confirm").hidden = true;
  const resolve = confirmResolve;
  confirmResolve = null;
  if (resolve) resolve(value);
}

/* ---------------- product data ---------------- */
/* Serialised pieces: one record per unit, with its warranty end. Kept in
   the product so the quantity and the ledger travel together. */
function normalizeUnits(list){
  if (!Array.isArray(list)) return [];
  return list.map(u => {
    if (!u || typeof u !== "object") return null;
    return {
      id: String(u.id || "u" + Math.random().toString(36).slice(2, 9)),
      serial: String(u.serial || "").trim(),
      warranty: /^\d{4}-\d{2}-\d{2}$/.test(String(u.warranty || "")) ? String(u.warranty) : "",
      state: u.state === "out" ? "out" : "in",
      addedAt: Number(u.addedAt) || 0,
      outAt: Number(u.outAt) || 0,
      orderCode: String(u.orderCode || ""),
      note: String(u.note || "")
    };
  }).filter(Boolean);
}

function normalizeProduct(p){
  if (!p || typeof p !== "object") return null;
  const name = String(p.name || "").trim();
  const price = Number(p.price);
  if (!name || !Number.isFinite(price) || price < 0) return null;
  const old = Number(p.old), stock = Number(p.stock), min = Number(p.min);
  return {
    id: String(p.id || newId()),
    name: name,
    cat: String(p.cat || "الإكسسوارات"),
    price: Math.round(price),
    old: Number.isFinite(old) && old > price ? Math.round(old) : null,
    stock: Number.isFinite(stock) ? Math.max(0, Math.round(stock)) : NEW_STOCK,
    min: Number.isFinite(min) && min > 0 ? Math.round(min) : NEW_MIN_RANGE[0],
    cost: Number.isFinite(Number(p.cost)) && Number(p.cost) > 0 ? Math.round(Number(p.cost)) : 0,
    units: normalizeUnits(p.units),
    img: String(p.img || ""),
    desc: String(p.desc || ""),
    brand: String(p.brand || ""),
    warranty: String(p.warranty || "").slice(0, 40),
    published: p.published !== false,
    imgs: Array.isArray(p.imgs) ? p.imgs.map(String).filter(Boolean) : [],
    specs: Array.isArray(p.specs) ? p.specs.map(String) : []
  };
}

function defaults(){
  const list = Array.isArray(window.ET_DEFAULT_PRODUCTS) ? window.ET_DEFAULT_PRODUCTS : [];
  return list.map(p => Object.assign({}, p, { specs: (p.specs || []).slice() }));
}

function currentProducts(){
  const saved = readLS(ADMIN_KEY, null);
  /* the demo list is a fallback for a missing key only: an empty saved
     list is an empty shop, and clearing the catalogue stays cleared. */
  if (saved === null) return defaults();
  if (!Array.isArray(saved)) return defaults();
  return saved.map(normalizeProduct).filter(Boolean);
}

function persist(){
  try {
    writeLS(ADMIN_KEY, products);
    return true;
  } catch (err) {
    toast("لم يُحفظ: امتلأت مساحة هذا المتصفح. جرّب صورة أصغر.");
    return false;
  }
}

function newId(){ return "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function randomMin(){ return NEW_MIN_RANGE[0] + Math.floor(Math.random() * (NEW_MIN_RANGE[1] - NEW_MIN_RANGE[0] + 1)); }

/* the letter a product shows when it has no photo */
function phChar(p){
  const n = String((p && p.name) || "").trim();
  return n ? n[0] : "؟";
}
function phSpan(p){ return `<span class="prow-ph" aria-hidden="true">${esc(phChar(p))}</span>`; }

function imgSrc(img){
  if (!img) return PLACEHOLDER_IMG;
  return /^(https?:|data:|blob:)/i.test(img) ? img : IMG_BASE + img;
}

/* Drop cart lines that point at a product that no longer exists. */
function pruneCart(){
  const ids = new Set(products.map(p => p.id));
  const cart = readLS("ts-cart", null);
  if (!cart || typeof cart !== "object") return;
  let changed = false;
  Object.keys(cart).forEach(id => { if (!ids.has(id)){ delete cart[id]; changed = true; } });
  if (changed){ try { writeLS("ts-cart", cart); } catch {} }
}

/* ---------------- orders (written by app.js on the store) ---------------- */
function stKey(o){
  const s = o && o.status;
  if (STATUS[s]) return s;
  if (AR2KEY[s]) return AR2KEY[s];
  return "new";
}

function loadOrders(){
  const raw = readLS(ORDERS_KEY, []);
  const arr = Array.isArray(raw) ? raw : [];
  return arr
    .filter(o => o && o.code)
    .map(o => Object.assign({}, o, {
      ts: Number(o.ts) || 0,
      total: Number(o.total) || 0,
      items: Array.isArray(o.items) ? o.items : []
    }))
    .sort((a, b) => b.ts - a.ts);
}

function saveOrders(list){
  try { writeLS(ORDERS_KEY, list); return true; }
  catch { toast("تعذّر حفظ التغيير في هذا المتصفح"); return false; }
}

/* ---------------- state ---------------- */
let products = [];
let orders = [];
let tab = "stats";
let orderFilter = "all";
let orderQ = "";
let prodQ = "";
let prodCat = "";
let prodSort = "featured";
let period = "week";
let soundOn = true;
let seenCodes = null;

/* new orders the owner has not looked at yet: they survive a reload */
const SEEN_KEY = "ts-orders-seen";
const BASE_TITLE = document.title;
function readSeen(){
  const raw = readLS(SEEN_KEY, []);
  return new Set(Array.isArray(raw) ? raw.map(String) : []);
}
function saveSeen(set){
  try { writeLS(SEEN_KEY, [...set].slice(-400)); } catch {}
}
function unseenOrders(){
  const seen = readSeen();
  return orders.filter(o => stKey(o) === "new" && !seen.has(String(o.code)));
}
function markOrdersSeen(){
  const seen = readSeen();
  orders.filter(o => stKey(o) === "new").forEach(o => seen.add(String(o.code)));
  saveSeen(seen);
}
function paintTitleBadge(n){
  document.title = n > 0 ? `(${n > 9 ? "9+" : n}) ${BASE_TITLE}` : BASE_TITLE;
}
let pollT = null;
let audioCtx = null;

/* ---------------- dates ---------------- */
const WEEKDAYS = ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];

function dayStart(daysAgo = 0){
  const n = new Date();
  const d = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  d.setDate(d.getDate() - daysAgo);
  return d.getTime();
}
function monthStart(){
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), 1).getTime();
}
function fmtDate(ts){
  if (!ts) return "";
  const d = new Date(ts);
  const p = n => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} · ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function periodFrom(){
  if (period === "week") return dayStart(6);
  if (period === "month") return monthStart();
  return dayStart(0);
}
function periodLabel(){
  if (period === "week") return "آخر 7 أيام";
  if (period === "month") return "هذا الشهر";
  return "اليوم";
}
const liveOrders = () => orders.filter(o => stKey(o) !== "cancel");

/* ---------------- badges ---------------- */
function renderBadges(){
  const nw = unseenOrders().length;
  paintTitleBadge(nw);
  const oos = products.filter(soldOut).length;
  const bo = $("#badgeOrders"), bs = $("#badgeStock");
  if (bo){ bo.hidden = nw === 0; bo.textContent = nw > 9 ? "9+" : String(nw); }
  if (bs){ bs.hidden = oos === 0; bs.textContent = String(oos); }
  $("#countProducts").textContent = String(products.length);
  const cust = $("#countCustomers");
  if (cust && typeof customerRows === "function") cust.textContent = String(customerRows().length);
  const lowN = products.filter(p => p.stock <= 5).length;
  const bl = $("#badgeLow");
  if (bl){ bl.hidden = lowN === 0; bl.textContent = String(lowN); }
  const bc = $("#badgeCodes");
  if (bc && typeof readCodes === "function"){
    const codesN = readCodes().filter(c => c.on).length;
    bc.hidden = codesN === 0; bc.textContent = String(codesN);
  }
}

/* ---------------- statistics ---------------- */
function renderStats(){
  const from = periodFrom();
  const inPeriod = liveOrders().filter(o => o.ts >= from);
  const value = inPeriod.reduce((a, o) => a + o.total, 0);
  const count = inPeriod.length;

  $("#heroPeriod").textContent = periodLabel();
  $("#statValue").innerHTML = `${value} <i>د.م</i>`;
  $("#statValueSub").textContent = count === 0
    ? "لا توجد طلبات في هذه المدة"
    : countOf(count, "طلبية واحدة في هذه المدة", "طلبتان في هذه المدة", "طلبات في هذه المدة", "طلبًا في هذه المدة");

  $("#statToday").textContent = String(liveOrders().filter(o => o.ts >= dayStart(0)).length);
  $("#statWeek").textContent = String(liveOrders().filter(o => o.ts >= dayStart(6)).length);
  $("#statAvg").textContent = String(count ? Math.round(value / count) : 0);
  $("#statAll").textContent = String(orders.length);

  $("#statProducts").textContent = String(products.length);
  $("#statOos").textContent = String(products.filter(soldOut).length);

  $$("#periodRow .period-btn").forEach(b => b.classList.toggle("is-on", b.dataset.period === period));
  renderChart();
  renderTop(inPeriod);
}

function renderChart(){
  const days = [];
  for (let i = 6; i >= 0; i--){
    const from = dayStart(i);
    const to = from + 86400000;
    const n = orders.filter(o => o.ts >= from && o.ts < to).length;
    days.push({ from, n });
  }
  const max = Math.max(1, ...days.map(d => d.n));
  $("#chart").innerHTML = days.map((d, i) => {
    const date = new Date(d.from);
    const h = d.n === 0 ? 3 : Math.max(8, Math.round((d.n / max) * 100));
    return `<div class="cbar${i === days.length - 1 ? " is-today" : ""}">
      <span class="cval">${d.n}</span>
      <span class="ctrk"><span class="cfill${d.n === 0 ? " zero" : ""}" style="height:${h}%"></span></span>
      <span class="clab">${WEEKDAYS[date.getDay()]}</span>
    </div>`;
  }).join("");
  const week = days.reduce((a, d) => a + d.n, 0);
  $("#chartSub").textContent = week === 0
    ? "لا توجد طلبات في آخر 7 أيام"
    : countOf(week, "طلب واحد في آخر 7 أيام", "طلبان في آخر 7 أيام", "طلبات في آخر 7 أيام", "طلبًا في آخر 7 أيام");
}

function renderTop(list){
  const counts = new Map();
  list.forEach(o => o.items.forEach(it => {
    const name = String(it && it.name || "").trim();
    if (!name) return;
    counts.set(name, (counts.get(name) || 0) + (Number(it.qty) || 0));
  }));
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  $("#topSub").textContent = periodLabel();
  if (!top.length){
    $("#topList").innerHTML = `<p class="empty-mini">لا توجد مبيعات في هذه المدة.</p>`;
    return;
  }
  const max = top[0][1] || 1;
  $("#topList").innerHTML = top.map(([name, qty], i) => `
    <div class="top-row">
      <div class="top-row-top"><span class="n">${i + 1}. ${esc(name)}</span><span class="q">× ${qty}</span></div>
      <div class="top-bar"><i style="width:${Math.max(6, Math.round((qty / max) * 100))}%"></i></div>
    </div>`).join("");
}

/* ---------------- orders ---------------- */
function copyText(text, cb){
  const done = () => { if (cb) cb(); };
  if (navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
  } else {
    fallbackCopy(text, done);
  }
}
function fallbackCopy(text, cb){
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand("copy"); } catch {}
  document.body.removeChild(ta);
  if (cb) cb();
}

function orderText(o){
  const lines = [
    `طلبية: ${o.code}`,
    `التاريخ: ${fmtDate(o.ts)}`,
    `الحالة: ${STATUS[stKey(o)].label}`,
    `الزبون: ${o.name || ""}`,
    `الهاتف: ${o.phone || ""}`,
    o.city ? `المدينة: ${o.city}` : null,
    o.addr ? `العنوان: ${o.addr}` : null,
    null,
    ...o.items.map(it => `- ${it.name} × ${it.qty} = ${money(it.subtotal ?? (Number(it.unit) || 0) * (Number(it.qty) || 0))}`),
    null,
    `المجموع: ${money(o.total)}`,
    o.note ? `ملاحظة: ${o.note}` : null
  ].filter(l => l !== null);
  return lines.join("\n");
}

function toWaPhone(p){
  let d = String(p || "").replace(/\D/g, "");
  if (d.startsWith("0")) d = "212" + d.slice(1);
  return d;
}

function orderCard(o){
  const key = stKey(o);
  const phone = String(o.phone || "");
  const wa = toWaPhone(phone);
  const waMsg = encodeURIComponent(`السلام عليكم${o.name ? " " + o.name : ""}، بخصوص طلبيتك ${o.code} من تكنو ستور`);
  return `
  <article class="ocard${key === "new" ? " is-new" : ""}" data-code="${esc(o.code)}">
    <div class="ocard-top">
      <div class="ocard-id">
        <b dir="ltr">${esc(o.code)}</b>
        <span>${esc(fmtDate(o.ts))}</span>
      </div>
      <span class="sb ${STATUS[key].cls}">${STATUS[key].label}</span>
    </div>
    <div class="ocard-cust">
      <div>${ico("user")}<span><b>${esc(o.name || "بلا اسم")}</b></span></div>
      <div>${ico("call")}<span dir="ltr">${esc(phone || "—")}</span></div>
      ${o.city ? `<div>${ico("pin")}<span>${esc(o.city)}${o.addr ? " — " + esc(o.addr) : ""}</span></div>` : ""}
    </div>
    ${o.note ? `<div class="ocard-note">${ico("info")}<div><b>ملاحظة العميل</b><span>${esc(o.note)}</span></div></div>` : ""}
    <ul class="ocard-items">
      ${o.items.map(it => `<li><span>${esc(it.name)} × ${it.qty}</span>${o.items.length > 1 ? `<b>${money(it.subtotal ?? (Number(it.unit) || 0) * (Number(it.qty) || 0))}</b>` : ""}</li>`).join("") || `<li><span>بلا منتجات</span></li>`}
    </ul>
    <div class="ocard-total"><span>المجموع</span><b>${money(o.total)}</b></div>
    <div class="ocard-acts" data-lens data-lens-active="button.is-on" data-lens-mag="1.08">
      <button type="button" data-set="new" class="${key === "new" ? "is-on" : ""}">جديد</button>
      <button type="button" data-set="way" class="${key === "way" ? "is-on" : ""}">في الطريق</button>
      <button type="button" data-set="done" class="${key === "done" ? "is-on" : ""}">تم الاستلام</button>
      <button type="button" data-set="cancel" class="${key === "cancel" ? "is-on" : ""}">ملغاة</button>
    </div>
    <div class="ocard-tools">
      <button type="button" class="tool-btn" data-copy>${ico("copy")}<span>نسخ</span></button>
      ${wa ? `<a class="tool-btn wa" href="https://wa.me/${esc(wa)}?text=${waMsg}" target="_blank" rel="noopener noreferrer">${ico("wa")}<span>واتساب</span></a>
      <a class="tool-btn" href="tel:${esc(phone)}">${ico("call")}<span>اتصال</span></a>` : ""}
      <button type="button" class="tool-btn" data-print>${ico("box")}<span>طباعة</span></button>
      <button type="button" class="tool-btn danger" data-del>${ico("trash")}<span>حذف</span></button>
    </div>
  </article>`;
}

function renderOrders(){
  const counts = { all: orders.length, new: 0, way: 0, done: 0, cancel: 0 };
  orders.forEach(o => { counts[stKey(o)] += 1; });
  $("#cAll").textContent = counts.all;
  $("#cNew").textContent = counts.new;
  $("#cWay").textContent = counts.way;
  $("#cDone").textContent = counts.done;
  $("#cCancel").textContent = counts.cancel;
  $$("#orderFilters .chip-f").forEach(b => b.classList.toggle("is-on", b.dataset.f === orderFilter));

  const q = orderQ.trim().toLowerCase();
  const list = orders.filter(o => {
    if (orderFilter !== "all" && stKey(o) !== orderFilter) return false;
    if (!q) return true;
    return String(o.name || "").toLowerCase().includes(q)
      || String(o.phone || "").includes(q)
      || String(o.code || "").toLowerCase().includes(q)
      || String(o.city || "").toLowerCase().includes(q)
      || String(o.addr || "").toLowerCase().includes(q)
      || String(o.note || "").toLowerCase().includes(q)
      || o.items.some(it => String(it && it.name || "").toLowerCase().includes(q));
  });

  const box = $("#ordersList");
  if (!list.length){
    box.innerHTML = orders.length
      ? `<div class="adm-empty">${ico("search")}<b>لا توجد طلبية بهذا الوصف</b><p>جرّب كلمة أخرى، أو غيّر التصفية.</p></div>`
      : `<div class="adm-empty">${ico("bag")}<b>لا توجد طلبات بعد</b><p>كل طلبية تُنشأ من المتجر على هذا الجهاز تظهر هنا تلقائيًا، مع تنبيه.</p></div>`;
    paintIcons(box);
    return;
  }
  box.innerHTML = list.map(orderCard).join("");
  paintIcons(box);
}

/* ---------------- products ---------------- */
function sortedProducts(){
  const q = prodQ.trim().toLowerCase();
  let list = products.filter(p => {
    if (prodCat && p.cat !== prodCat) return false;
    if (typeof stockFilterHolds === "function" && !stockFilterHolds(p)) return false;
    if (!q) return true;
    return p.name.toLowerCase().includes(q)
      || p.cat.toLowerCase().includes(q)
      ;
  });
  if (prodSort === "name") list = list.slice().sort((a, b) => a.name.localeCompare(b.name, "ar"));
  if (prodSort === "price-asc") list = list.slice().sort((a, b) => a.price - b.price);
  if (prodSort === "price-desc") list = list.slice().sort((a, b) => b.price - a.price);
  if (prodSort === "stock-asc") list = list.slice().sort((a, b) => a.stock - b.stock);
  return list;
}

/* Quick restock steps. A step that would leave the product on sale under
   its own minimum is hidden, so the shop never reopens below the minimum. */
function restockRow(p){
  const adds = [10, 25, 50].filter(add => p.stock + add >= p.min);
  if (!adds.length) return "";
  return `<div class="restock">${adds.map(a => `<button type="button" data-restock="${esc(p.id)}" data-add="${a}">+${a}</button>`).join("")}</div>`;
}

function stockCtl(p){
  return `<div class="stock-box">
    <div class="stp" role="group" aria-label="المخزون">
      <button type="button" data-stock="${esc(p.id)}" data-step="-1" aria-label="إنقاص المخزون">${ico("minus")}</button>
      <button type="button" class="q${p.stock <= 0 ? " zero" : ""}" data-type-stock="${esc(p.id)}" aria-label="المخزون ${p.stock}، اكتب قيمة جديدة" title="اكتب قيمة المخزون">${p.stock}</button>
      <button type="button" class="plus" data-stock="${esc(p.id)}" data-step="1" aria-label="زيادة المخزون">${ico("plus")}</button>
    </div>
    ${restockRow(p)}
  </div>`;
}

function productRow(p){
  const off = p.old && p.old > p.price;
  return `
  <article class="prow${soldOut(p) ? " is-out" : ""}" data-id="${esc(p.id)}">
    ${phSpan(p)}
    <img class="prow-thumb" src="${esc(imgSrc(p.img))}" alt="" width="56" height="56" loading="lazy" data-ph>
    <div class="prow-main">
      <b class="prow-name">${esc(p.name)}</b>
      <div class="prow-meta"><span>${esc(p.cat)}</span><span class="dot"></span><span>الحد الأدنى ${p.min}</span>${p.tiersOff === true ? "" : `<span class="dot"></span><span class="chip-tier">جملة ${Array.isArray(p.tiers) && p.tiers.length ? p.tiers.length : 3}</span>`}${soldOut(p) ? `<span class="dot"></span><span style="color:var(--bad)">نفد المخزون</span>` : ""}${p.specs && p.specs.length ? `<span class="dot"></span><span>${p.specs.length} مواصفات</span>` : ""}
        <button type="button" class="mini tiny${p.published === false ? " is-off" : " is-on"}" data-pub="${esc(p.id)}">${p.published === false ? "مسودة · انشر" : "منشور"}</button></div>
      <div class="prow-price"><span class="now">${money(p.price)}</span>${off ? `<span class="was">${money(p.old)}</span><span class="chip">عرض</span>` : ""}</div>
      ${typeof stockTags === "function" ? `<div class="inv-tags">${stockTags(p)}</div>` : ""}
    </div>
    <div class="prow-stock"><span class="lbl">المخزون</span>${stockCtl(p)}</div>
    <div class="prow-acts">
      <button type="button" class="mini" data-edit="${esc(p.id)}">${ico("edit")}<span>تعديل</span></button>
      <button type="button" class="mini" data-dup="${esc(p.id)}">${ico("copy")}<span>نسخ</span></button>
      <button type="button" class="mini danger" data-del="${esc(p.id)}">${ico("trash")}<span>حذف</span></button>
    </div>
  </article>`;
}

function renderProducts(){
  const cats = [...new Set(products.map(p => p.cat))];
  const sel = $("#prodCat");
  sel.innerHTML = `<option value="">كل الأقسام</option>` + cats.map(c => `<option value="${esc(c)}"${c === prodCat ? " selected" : ""}>${esc(c)}</option>`).join("");
  $("#prodSort").value = prodSort;

  const list = sortedProducts();
  const total = products.length;
  const totalTxt = countOf(total, "منتج واحد", "منتجان", "منتجات", "منتجًا");
  $("#prodCount").textContent = total === 0
    ? "لا توجد منتجات في المتجر"
    : (prodQ || prodCat || (typeof prodStock === "string" && prodStock !== "all"))
      ? (total <= 2 ? `${list.length} من ${total}` : `${list.length} من ${totalTxt}`)
      : `${totalTxt} في المتجر`;

  const box = $("#prodList");
  if (!products.length){
    box.innerHTML = `<div class="adm-empty">${ico("box")}<b>لا توجد منتجات في المتجر</b><p>أضف منتجك الأول من زر «منتج جديد» أعلاه.</p></div>`;
    paintIcons(box);
    return;
  }
  if (!list.length){
    box.innerHTML = `<div class="adm-empty">${ico("search")}<b>لا يوجد منتج بهذا الوصف</b><p>جرّب بحثًا آخر، أو أضف منتجًا جديدًا.</p></div>`;
    paintIcons(box);
    return;
  }
  box.innerHTML = list.map(productRow).join("");
  paintIcons(box);
  if (typeof renderInventory === "function") renderInventory();
}

/* ---------------- out of stock ---------------- */
function stockRow(p){
  return `
  <article class="prow${soldOut(p) ? " is-out" : ""}" data-id="${esc(p.id)}">
    ${phSpan(p)}
    <img class="prow-thumb" src="${esc(imgSrc(p.img))}" alt="" width="56" height="56" loading="lazy" data-ph>
    <div class="prow-main">
      <b class="prow-name">${esc(p.name)}</b>
      <div class="prow-meta"><span>${esc(p.cat)}</span><span class="dot"></span><span>${money(p.price)}</span><span class="dot"></span><span>الحد الأدنى ${p.min}</span></div>
    </div>
    <div class="prow-stock"><span class="lbl">المخزون</span>${stockCtl(p)}</div>
    <div class="prow-acts">
      <button type="button" class="mini" data-edit="${esc(p.id)}">${ico("edit")}<span>تعديل</span></button>
    </div>
  </article>`;
}

function renderStock(){
  if (!$("#oosList")) return;          /* the shortages screen now lives inside المخزون */
  const oos = products.filter(soldOut);
  const low = products.filter(p => p.stock <= 5);
  $("#oosBig").textContent = String(oos.length);
  $("#oosLbl").textContent = oos.length === 0
    ? "لا توجد منتجات ناقصة"
    : countOf(oos.length, "منتج نفد من المخزون", "منتجان نفدا من المخزون", "منتجات نفدت من المخزون", "منتجًا نفد من المخزون");

  const box = $("#oosList");
  if (!oos.length){
    box.innerHTML = `<div class="adm-empty">${ico("check")}<b>كل المنتجات متوفرة</b><p>لا يوجد أي منتج ناقص من المخزون الآن.</p></div>`;
  } else {
    box.innerHTML = oos.map(stockRow).join("");
  }
  paintIcons(box);

  const lowTitle = $("#lowTitle");
  lowTitle.hidden = low.length === 0;
  lowTitle.textContent = low.length
    ? `تنبيه المخزون · خمس قطع أو أقل (${low.length})`
    : "تنبيه المخزون";
  $("#lowList").innerHTML = low.length ? low.map(stockRow).join("") : "";
  paintIcons($("#lowList"));
}

/* ---------------- all ---------------- */
function renderAll(){
  renderBadges();
  renderStats();
  renderOrders();
  renderProducts();
  renderStock();
  if (typeof renderCustomers === "function") renderCustomers();
  if (typeof renderCodes === "function") renderCodes();
  if (typeof renderSettings === "function") renderSettings();
  if (typeof renderInventory === "function") renderInventory();
  if (typeof renderSales === "function") renderSales();
  if (typeof renderInstallments === "function") renderInstallments();
  if (typeof renderTeam === "function") renderTeam();
  if (typeof renderDesign === "function") renderDesign();
  if (typeof renderDashProfit === "function") renderDashProfit();
}

/* ---------------- tabs ---------------- */
function switchTab(name){
  if (typeof canOpen === "function" && !canOpen(name)) name = (typeof firstAllowed === "function") ? firstAllowed() : "stats";
  if (!["stats", "orders", "sales", "installments", "products", "customers", "codes", "team", "design", "fonts", "settings"].includes(name)) name = "stats";
  tab = name;
  const id = "view" + name.charAt(0).toUpperCase() + name.slice(1);
  $$("#panel .adm-view").forEach(v => { v.hidden = v.id !== id; });
  $$(".adm-tab").forEach(b => {
    const on = b.dataset.tab === name;
    b.classList.toggle("is-on", on);
    b.setAttribute("aria-selected", on ? "true" : "false");
    if (on && b.scrollIntoView) b.scrollIntoView({ inline: "center", block: "nearest" });
  });
  try { sessionStorage.setItem(TAB_KEY, name); } catch {}
  if (name === "orders"){ orders = loadOrders(); renderOrders(); markOrdersSeen(); renderBadges(); }
  if (name === "stats"){ renderStats(); if (typeof renderDashProfit === "function") renderDashProfit(); }
  if (name === "products"){ products = currentProducts(); renderProducts(); renderBadges(); }
  if (name === "sales"){
    orders = loadOrders();
    products = currentProducts();
    if (typeof renderSales === "function") renderSales();
    if (typeof renderDashProfit === "function") renderDashProfit();
  }
  if (name === "installments" && typeof renderInstallments === "function") renderInstallments();
  if (name === "team" && typeof renderTeam === "function") renderTeam();
  if (name === "customers"){ orders = loadOrders(); renderCustomers(); renderBadges(); }
  if (name === "codes") renderCodes();
  if (name === "design" && typeof renderDesign === "function") renderDesign();
  if (name === "fonts" && typeof renderFonts === "function") renderFonts();
  if (name === "settings") renderSettings();
  window.scrollTo(0, 0);
}

/* ---------------- sound + new order alert ---------------- */
/* a photo that will not load leaves the letter behind it showing instead of
   the browser's broken-image marker */
document.addEventListener("error", function (e) {
  const t = e.target;
  if (t && t.tagName === "IMG" && t.hasAttribute("data-ph")) t.style.visibility = "hidden";
}, true);

document.addEventListener("pointerdown", function armAudio(){
  unlockAudio();
  document.removeEventListener("pointerdown", armAudio);
}, { passive: true });

function unlockAudio(){
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
  } catch {}
}

function playChime(){
  if (!soundOn) return;
  try {
    unlockAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    [880, 1174.66].forEach((freq, i) => {
      const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.15);
      gain.gain.setValueAtTime(0.0001, now + i * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.28, now + i * 0.15 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.15 + 0.34);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(now + i * 0.15); osc.stop(now + i * 0.15 + 0.36);
    });
  } catch {}
}

function renderSoundBtn(){
  const b = $("#soundToggle");
  if (!b) return;
  b.setAttribute("aria-checked", soundOn ? "true" : "false");
  b.classList.toggle("is-on", soundOn);
  const lbl = $("#soundStateLbl");
  if (lbl) lbl.textContent = soundOn ? "مُفعّل" : "موقوف";
}

let alertT = null;
function alertNew(count){
  const bar = $("#alertBar");
  $("#alertTxt").textContent = count === 1
    ? "وصلت طلبية جديدة"
    : (count === 2 ? "وصلت طلبتان جديدتان"
      : (count <= 10 ? `وصلت ${count} طلبات جديدة` : `وصلت ${count} طلبًا جديدًا`));
  bar.hidden = false;
  playChime();
  try { if (navigator.vibrate) navigator.vibrate([220, 90, 220]); } catch {}
  clearTimeout(alertT);
  alertT = setTimeout(() => { bar.hidden = true; }, 8000);
}

function pollOrders(){
  const list = loadOrders();
  const codes = list.map(o => o.code);
  if (seenCodes === null){ seenCodes = new Set(codes); orders = list; return; }
  const fresh = codes.filter(c => !seenCodes.has(c));
  if (!fresh.length){
    if (list.length !== orders.length) orders = list;
    return;
  }
  codes.forEach(c => seenCodes.add(c));
  orders = list;
  renderAll();
  alertNew(fresh.length);
}

/* ---------------- gate ---------------- */
function unlock(){
  $("#gate").hidden = true;
  $("#panel").hidden = false;

  products = currentProducts();
  orders = loadOrders();
  seenCodes = new Set(orders.map(o => o.code));
  renderSoundBtn();
  renderBadges();
  let savedTab = "stats";
  try { savedTab = sessionStorage.getItem(TAB_KEY) || "stats"; } catch {}
  renderAll();
  switchTab(savedTab);
  if (typeof applyPermissions === "function") applyPermissions();
  if (pollT) clearInterval(pollT);
  pollT = setInterval(pollOrders, 8000);
}

function lock(){
  if (pollT){ clearInterval(pollT); pollT = null; }
  try { sessionStorage.removeItem(SESSION_KEY); } catch {}
  if (typeof logSignOut === "function") logSignOut();
  if (typeof forgetUser === "function") forgetUser();
  $("#panel").hidden = true;
  $("#gate").hidden = false;

  $("#alertBar").hidden = true;
  if ($("#authPass")) $("#authPass").value = "";
  if ($("#authPass2")) $("#authPass2").value = "";
  if ($("#gateErr")) $("#gateErr").hidden = true;
  if (typeof renderGate === "function") renderGate();
  window.scrollTo(0, 0);
}

/* ---------------- product form ---------------- */
let editingId = null;
let draftImg = "";
let draftImgs = [];
let libMode = "main";

function setPreview(img){
  draftImg = img || "";
  $("#photoImg").src = imgSrc(draftImg);
  $$("#photoLib .lib-item").forEach(b => b.setAttribute("aria-pressed", String(b.getAttribute("data-img") === draftImg)));
}
/* Every photo of the product lives here: the cover first, then the rest in
   the order the customer will flip through them. */
const MAX_PHOTOS = 8;
function photoCount(){ return (draftImg ? 1 : 0) + draftImgs.length; }

/* the studio's sparkle: one per photo, so any photo can be reworked */
const STUDIO_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/><path d="M18.5 15.5 19.4 18l2.5.9-2.5.9-.9 2.5-.9-2.5-2.5-.9 2.5-.9.9-2.5Z"/></svg>';

function renderGalEdit(){
  const box = $("#galEdit");
  if (!box) return;
  const tiles = [];
  if (draftImg){
    tiles.push(`<span class="gal-item is-cover" data-galopen="cover">
      <img src="${esc(imgSrc(draftImg))}" alt="">
      <span class="gal-badge">الغلاف</span>
      <button type="button" class="gal-x" data-galrm="cover" aria-label="إزالة صورة الغلاف">${ico("close")}</button>
      <button type="button" class="gal-studio" data-galstudio="cover" aria-label="صورة المنتج" title="صورة المنتج">${STUDIO_ICO}</button>
    </span>`);
  }
  draftImgs.forEach((src, i) => {
    tiles.push(`<span class="gal-item" data-galopen="${i}">
      <img src="${esc(imgSrc(src))}" alt="">
      <button type="button" class="gal-cover" data-galcover="${i}" aria-label="اجعلها الغلاف">${ico("check")}<span>غلاف</span></button>
      <button type="button" class="gal-x" data-galrm="${i}" aria-label="إزالة الصورة">${ico("close")}</button>
      <button type="button" class="gal-studio" data-galstudio="${i}" aria-label="صورة المنتج" title="صورة المنتج">${STUDIO_ICO}</button>
    </span>`);
  });
  box.innerHTML = tiles.length
    ? tiles.join("")
    : `<span class="hint">لا توجد صور بعد. أضف صورة واحدة على الأقل.</span>`;
  paintIcons(box);
  const hint = $("#galHint");
  if (hint) hint.textContent = `${photoCount()} من ${MAX_PHOTOS} صور · الغلاف هو ما يظهر في القائمة، والباقي يتصفحه الزبون في صفحة المنتج.`;
}

/* rework one photo of the product in the studio; the result replaces that
   photo in its slot, cover included */
function openStudioFor(which){
  if (!window.ETPhotoStudio || !window.ETPhotoStudio.openFor) return;
  if (which === "cover"){
    if (!draftImg){ toast("لا توجد صورة غلاف بعد."); return; }
    window.ETPhotoStudio.openFor(imgSrc(draftImg), url => { setPreview(url); renderGalEdit(); });
    return;
  }
  const i = Number(which);
  const src = draftImgs[i];
  if (!src) return;
  window.ETPhotoStudio.openFor(imgSrc(src), url => { draftImgs[i] = url; renderGalEdit(); });
}

/* the photo the shop shows first */
function setCover(i){
  const src = draftImgs[i];
  if (!src) return;
  draftImgs.splice(i, 1);
  if (draftImg) draftImgs.unshift(draftImg);
  setPreview(src);
  renderGalEdit();
}

function openModal(product){
  if (typeof can === "function" && !can("editProducts")){ toast("لا تملك صلاحية تعديل المنتجات."); return; }
  editingId = product ? product.id : null;
  $("#mTitle").textContent = product ? "تعديل المنتج" : "منتج جديد";
  $("#formErr").hidden = true;
  $("#photoLib").hidden = true;
  $("#photoLibBtn").setAttribute("aria-expanded", "false");

  const tList = product && Array.isArray(product.tiers) && product.tiers.length
    ? product.tiers.map(t => ({ min: t.min, price: t.price }))
    : defaultTiers(product ? product.price : 0);
  const tiersOn = $("#fTiersOn");
  if (tiersOn) tiersOn.checked = !(product && product.tiersOff === true);
  renderTierRows(tList);
  paintTierState();

  $("#fName").value = product ? product.name : "";
  $("#fPrice").value = product ? product.price : "";
  paintTierRows();
  $("#fOld").value = product && product.old ? product.old : "";
  $("#fCost").value = product && product.cost ? product.cost : "";
  $("#fDesc").value = product ? (product.desc || "") : "";
  $("#fBrand").value = product ? (product.brand || "") : "";
  $("#fSpecs").value = product ? (product.specs || []).join("\n") : "";
  $("#fNewCat").value = "";
  $("#fStock").value = product ? product.stock : NEW_STOCK;
  $("#fMin").value = product ? product.min : randomMin();
  $("#fWarranty").value = product ? (product.warranty || "") : "";
  paintWarChips();

  const cats = [...new Set(products.map(p => p.cat))];
  const cur = product ? product.cat : (cats[0] || "الهواتف");
  $("#fCat").innerHTML = cats.map(c => `<option value="${esc(c)}"${c === cur ? " selected" : ""}>${esc(c)}</option>`).join("")
    || `<option value="الهواتف">الهواتف</option>`;

  draftImg = product ? (product.img || "") : "";
  draftImgs = product && Array.isArray(product.imgs) ? product.imgs.slice() : [];
  setPreview(draftImg);
  renderGalEdit();

  $("#minHint").textContent = product
    ? `الحد الأدنى للكمية: ${product.min} قطعة. يمكنك تغييره، لكن النموذج يحدده عشوائيًا بين 30 و50 للمنتجات الجديدة.`
    : `الحد الأدنى للكمية للمنتج الجديد: ${$("#fMin").value} قطعة، يُحدَّد تلقائيًا بين 30 و50.`;

  $("#modal").hidden = false;
  document.body.style.overflow = "hidden";
  setTimeout(() => $("#fName").focus(), 60);
}

document.addEventListener("click", e => {
  const chip = e.target.closest("#warChips [data-war]");
  if (!chip) return;
  const v = chip.getAttribute("data-war");
  const input = $("#fWarranty");
  input.value = input.value.trim() === v ? "" : v;
  paintWarChips();
});
document.addEventListener("input", e => {
  if (e.target && e.target.id === "fWarranty") paintWarChips();
});

function paintWarChips(){
  const v = ($("#fWarranty").value || "").trim();
  $$("#warChips [data-war]").forEach(b => b.classList.toggle("is-on", b.getAttribute("data-war") === v));
}

function closeModal(){
  $("#modal").hidden = true;
  document.body.style.overflow = "";
  editingId = null;
}

function openLib(){
  const seen = new Set();
  const items = [];
  products.concat(defaults()).forEach(p => {
    [p.img, ...(Array.isArray(p.imgs) ? p.imgs : [])].forEach(src => {
      if (!src || /^data:/i.test(src) || seen.has(src)) return;
      seen.add(src);
      items.push(`<button class="lib-item" type="button" data-img="${esc(src)}" aria-pressed="false" aria-label="${esc(p.name)}"><img src="${esc(imgSrc(src))}" alt="" loading="lazy"></button>`);
    });
  });
  if (!items.length){ toast("لا توجد صور محفوظة في المتجر."); return; }
  $("#photoLib").innerHTML = items.join("");
  $("#photoLib").hidden = false;
  $("#photoLibBtn").setAttribute("aria-expanded", "true");
  setPreview(draftImg);
}

/* Phone photo: read, shrink to PHOTO_MAX, keep it as a JPEG data URL. */
function fileToImage(file){
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error("read"));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("decode"));
      img.onload = () => resolve(img);
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

/* shrink one photo to a square-friendly JPEG data URL */
async function shrinkPhoto(file){
  const img = await fileToImage(file);
  const scale = Math.min(1, PHOTO_MAX / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#15181C";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const data = c.toDataURL("image/jpeg", 0.82);
  return data.length > 1400000 ? null : data;
}

async function usePhonePhoto(file){
  if (!file) return;
  if (!/^image\//.test(file.type)){ toast("اختر صورة من الهاتف."); return; }
  try {
    const data = await shrinkPhoto(file);
    if (!data){ toast("الصورة كبيرة. اختر صورة أخرى."); return; }
    setPreview(data);
    renderGalEdit();
    toast("تم اختيار صورة الغلاف.");
  } catch (err) {
    toast("تعذّرت قراءة هذه الصورة. اختر صورة JPG أو PNG.");
  }
}

/* several photos at once: the first fills an empty cover, the rest join it */
async function addPhonePhotos(files){
  const list = Array.from(files || []);
  if (!list.length) return;
  let added = 0, skipped = 0;
  for (const f of list){
    if (photoCount() >= MAX_PHOTOS){ skipped++; continue; }
    if (!/^image\//.test(f.type)){ skipped++; continue; }
    try {
      const data = await shrinkPhoto(f);
      if (!data || data === draftImg || draftImgs.includes(data)){ skipped++; continue; }
      if (!draftImg) setPreview(data);
      else draftImgs.push(data);
      added++;
    } catch { skipped++; }
  }
  renderGalEdit();
  toast(!added && skipped
    ? `لم تُضف صورة. الحد ${MAX_PHOTOS} صور للمنتج.`
    : `أُضيفت ${countOf(added, "صورة واحدة", "صورتان", "صور", "صورة")}${skipped ? ` · ${skipped} متجاهلة` : ""}.`);
}

/* ---------------- store settings ---------------- */
const SETTINGS_KEY = "ts-settings";
const SHIP_FREE_DEFAULT = 15000;
const IDENT_DEFAULTS = { name: "تكنو ستور", city: "بني ملال", wa: "212635070498" };
function readStoreSettings(){
  const raw = readLS(SETTINGS_KEY, null);
  const id = {
    name: (raw && typeof raw.name === "string" && raw.name.trim()) || IDENT_DEFAULTS.name,
    city: (raw && typeof raw.city === "string" && raw.city.trim()) || IDENT_DEFAULTS.city,
    wa: (raw && typeof raw.wa === "string" && raw.wa.replace(/\D/g, "")) || IDENT_DEFAULTS.wa
  };
  if (!raw || typeof raw !== "object") return Object.assign({ shipFree: SHIP_FREE_DEFAULT, closed: false }, id);
  const v = Number(raw.shipFree);
  return Object.assign({
    shipFree: Number.isFinite(v) && v >= 0 ? Math.round(v) : SHIP_FREE_DEFAULT,
    closed: raw.closed === true
  }, id);
}
function saveStoreSettings(next){
  try { writeLS(SETTINGS_KEY, Object.assign({}, readStoreSettings(), next)); return true; }
  catch { toast("تعذّر الحفظ في هذا المتصفح."); return false; }
}
function paintStoreOpen(){
  const st = readStoreSettings();
  const sw = $("#storeOpenToggle"), lbl = $("#storeOpenLbl");
  if (sw){
    sw.setAttribute("aria-checked", st.closed ? "true" : "false");
    sw.classList.toggle("is-on", st.closed);
  }
  if (lbl) lbl.textContent = st.closed ? "المتجر مغلق مؤقتًا" : "المتجر مفتوح";
}
function paintShipHint(v){
  const el = $("#setShipHint");
  if (!el) return;
  el.textContent = v > 0
    ? `الشحن المجاني يبدأ من ${money(v)}. يمتلئ الشريط في السلة حتى يبلغ هذا المبلغ.`
    : "الشحن المجاني موقوف: لا يظهر شريط التقدّم في السلة.";
}
function renderSettings(){
  paintStoreOpen();
  const input = $("#setShipFree");
  if (!input) return;
  const v = readStoreSettings().shipFree;
  if (document.activeElement !== input) input.value = v;
  paintShipHint(v);
}

/* ---------------- wholesale bands editor ---------------- */
const TIER_MINS = [30, 50, 100];
const TIER_FACTORS = [0.8, 0.76, 0.72];
const TIER_MAX = 6;
function defaultTiers(price){
  const base = Number(price) || 0;
  return TIER_MINS.map((m, i) => ({ min: m, price: base > 0 ? Math.max(1, Math.round(base * TIER_FACTORS[i])) : "" }));
}
function tierRowHtml(t2, i){
  return `<div class="tier-edit-row" data-trow="${i}">
    <div class="fld f-min"><label>من (قطعة)</label><input type="number" inputmode="numeric" min="1" step="1" data-tmin value="${t2.min === "" ? "" : t2.min}"></div>
    <div class="fld f-price"><label>الثمن للقطعة (د.م)</label><input type="number" inputmode="numeric" min="1" step="1" data-tprice value="${t2.price === "" ? "" : t2.price}"></div>
    <div class="fld f-disc"><label>التخفيض (د.م)</label><input type="number" inputmode="numeric" min="0" step="1" data-tdisc value=""></div>
    <button type="button" class="icon-btn tier-del" data-tdel="${i}" aria-label="حذف الشريحة" data-icon="trash"></button>
    <p class="tier-sum"></p>
  </div>`;
}
function renderTierRows(list){
  const box = $("#tierRows");
  if (!box) return;
  box.innerHTML = list.map(tierRowHtml).join("");
  paintIcons(box);
  paintTierRows();
  const addBtn = $("#tierAdd");
  if (addBtn) addBtn.disabled = list.length >= TIER_MAX;
}

/* ---- wholesale price and its reduction ----
   The price is what the shop stores and what the storefront reads. The
   reduction is a second way to write that same price: type a reduction and
   the price follows, type a price and the reduction follows. Neither is ever
   guessed for the owner, and nothing is carried over to the next band. */
function tierBase(){
  const el = $("#fPrice");
  return Math.max(0, Math.round(Number(el && el.value) || 0));
}
function tierSumText(min, price, base){
  const m = Math.round(Number(min) || 0);
  const p = Math.round(Number(price) || 0);
  const head = m > 0 ? `${m} قطعة` : "بلا حد";
  if (!p) return `${head} · اكتب الثمن أو التخفيض`;
  if (!base) return `${head} · ${money(p)} · اكتب سعر المنتج أولًا لمعرفة التخفيض`;
  const d = base - p;
  if (d > 0) return `${head} · ينقص ${money(d)} · ${money(p)} للقطعة`;
  if (d === 0) return `${head} · بدون تخفيض · ${money(p)} للقطعة`;
  return `${head} · أغلى من سعر المنتج · ${money(p)} للقطعة`;
}
function paintTierRow(row){
  if (!row) return;
  const base = tierBase();
  const priceEl = row.querySelector("[data-tprice]");
  const discEl = row.querySelector("[data-tdisc]");
  const price = Math.round(Number(priceEl.value));
  if (base > 0 && priceEl.value !== "" && Number.isFinite(price)){
    discEl.value = String(Math.max(0, base - price));
  }
  const sum = row.querySelector(".tier-sum");
  if (sum) sum.textContent = tierSumText(row.querySelector("[data-tmin]").value, priceEl.value, base);
}
function paintTierRows(){
  $$("#tierRows .tier-edit-row").forEach(paintTierRow);
}
function onTierInput(e){
  const row = e.target.closest(".tier-edit-row");
  if (!row) return;
  const base = tierBase();
  const priceEl = row.querySelector("[data-tprice]");
  const discEl = row.querySelector("[data-tdisc]");
  if (e.target === discEl && base > 0 && discEl.value !== ""){
    const d = Math.round(Number(discEl.value));
    if (Number.isFinite(d) && d >= 0){
      const price = Math.max(1, Math.min(base, base - d));
      priceEl.value = String(price);
      discEl.value = String(base - price);
    }
  } else if (e.target === priceEl && base > 0 && priceEl.value !== ""){
    const p = Math.round(Number(priceEl.value));
    if (Number.isFinite(p) && p > 0) discEl.value = String(Math.max(0, base - p));
  }
  paintTierRow(row);
}
function readTierRows(){
  return $$("#tierRows .tier-edit-row").map(r => ({
    min: Math.round(Number(r.querySelector("[data-tmin]").value) || 0),
    price: Math.round(Number(r.querySelector("[data-tprice]").value) || 0)
  }));
}
function paintTierState(){
  const on = $("#fTiersOn") ? $("#fTiersOn").checked : true;
  const box = $("#tierBox");
  if (box) box.classList.toggle("is-off", !on);
  const txt = $("#tierSwTxt");
  if (txt) txt.textContent = on ? "مُفعّل" : "موقوف";
  const hint = $("#tierHint");
  if (hint) hint.textContent = on
    ? "الثمن يتغيّر حسب الكمية في بطاقة المنتج وصفحة المنتج والسلة. الشرائح مرتبة من الصغيرة إلى الكبيرة."
    : "ثمن الجملة موقوف لهذا المنتج: يظهر الثمن العادي فقط.";
}

function submitForm(e){
  e.preventDefault();
  if (typeof can === "function" && !can("editProducts")){ toast("لا تملك صلاحية تعديل المنتجات."); return; }
  const err = $("#formErr");
  err.hidden = true;

  const name = $("#fName").value.trim();
  const newCat = $("#fNewCat").value.trim();
  const cat = newCat || $("#fCat").value;
  const price = Number($("#fPrice").value);
  const costRaw = $("#fCost").value.trim();
  const costVal = costRaw === "" ? 0 : Math.round(Number(costRaw));
  const oldRaw = $("#fOld").value.trim();
  const oldVal = oldRaw === "" ? null : Number(oldRaw);
  const stockRaw = $("#fStock").value.trim();
  const stockVal = stockRaw === "" ? NEW_STOCK : Number(stockRaw);
  const minVal = Number($("#fMin").value);
  const desc = $("#fDesc").value.trim();
  const brand = $("#fBrand").value.trim();
  const specs = $("#fSpecs").value.split("\n").map(l => l.trim()).filter(Boolean);
  const warranty = ($("#fWarranty").value || "").trim().slice(0, 40);
  const tiersOn = $("#fTiersOn") ? $("#fTiersOn").checked : true;
  const tierRows = readTierRows().filter(t => t.min > 0 && t.price > 0);

  if (!name){ err.textContent = "اكتب اسم المنتج."; err.hidden = false; $("#fName").focus(); return; }
  if (!Number.isFinite(price) || price <= 0){ err.textContent = "اكتب سعرًا صحيحًا أكبر من صفر."; err.hidden = false; $("#fPrice").focus(); return; }
  if (oldVal !== null && (!Number.isFinite(oldVal) || oldVal <= price)){
    err.textContent = "السعر قبل التخفيض يجب أن يكون أعلى من السعر الحالي، أو اتركه فارغًا.";
    err.hidden = false;
    $("#fOld").focus();
    return;
  }
  if (!Number.isFinite(stockVal) || stockVal < 0){ err.textContent = "المخزون يجب أن يكون 0 أو أكثر."; err.hidden = false; $("#fStock").focus(); return; }
  if (costRaw !== "" && (!Number.isFinite(costVal) || costVal < 0)){ err.textContent = "ثمن الشراء يجب أن يكون 0 أو أكثر، أو اتركه فارغًا."; err.hidden = false; $("#fCost").focus(); return; }
  if (!Number.isFinite(minVal) || minVal < 1){ err.textContent = "حد أدنى للطلب يجب أن يكون 1 أو أكثر."; err.hidden = false; $("#fMin").focus(); return; }
  for (let i = 1; i < tierRows.length; i++){
    if (tierRows[i].min <= tierRows[i - 1].min){
      err.textContent = "شرائح ثمن الجملة لازم تكون مرتبة: كل «من» أكبر من الشريحة لي قبلها.";
      err.hidden = false;
      return;
    }
  }

  const list = products.map(p => Object.assign({}, p));
  if (editingId){
    const i = list.findIndex(p => p.id === editingId);
    if (i < 0){ err.textContent = "لم نجد المنتج. أغلق النافذة وأعد المحاولة."; err.hidden = false; return; }
    list[i] = Object.assign({}, list[i], {
      name, cat,
      price: Math.round(price),
      old: oldVal === null ? null : Math.round(oldVal),
      cost: costVal,
      stock: Math.round(stockVal),
      min: Math.round(minVal),
      desc, specs, brand, warranty, img: draftImg, imgs: draftImgs.slice(),
      tiers: tierRows, tiersOff: !tiersOn
    });
  } else {
    list.unshift({
      id: newId(), name, cat,
      price: Math.round(price),
      old: oldVal === null ? null : Math.round(oldVal),
      cost: costVal,
      stock: Math.round(stockVal),
      min: Math.round(minVal),
      img: draftImg, desc, specs, brand, warranty, imgs: draftImgs.slice(),
      tiers: tierRows, tiersOff: !tiersOn
    });
  }

  const wasEdit = !!editingId;
  const before = wasEdit ? products.find(p => p.id === editingId) : null;
  products = list;
  if (!persist()) return;
  pruneCart();
  renderAll();
  closeModal();
  toast(wasEdit ? "حُفظ التعديل" : "أُضيف المنتج");
  if (typeof actLog === "function"){
    const bits = [];
    if (before){
      if (Number(before.price) !== Math.round(price)) bits.push(`الثمن ${money(before.price)} ← ${money(Math.round(price))}`);
      if (Number(before.stock) !== Math.round(stockVal)) bits.push(`المخزون ${before.stock} ← ${Math.round(stockVal)}`);
      if (String(before.name) !== name) bits.push(`الاسم «${before.name}» ← «${name}»`);
      if (before.published === false && list.find(p => p.id === editingId && p.published !== false)) bits.push("صار منشورًا");
    } else {
      bits.push(`الثمن ${money(Math.round(price))} · المخزون ${Math.round(stockVal)}`);
    }
    actLog({ act: wasEdit ? "عدّل المنتج" : "أضاف منتجًا", label: name, detail: bits.join(" · ") });
  }
}

async function deleteProduct(id){
  const p = products.find(x => x.id === id);
  if (!p) return;
  if (typeof can === "function" && !can("editProducts")){ toast("لا تملك صلاحية تعديل المنتجات."); return; }
  const ok = await askConfirm("حذف منتج", `سيُحذف «${p.name}» من المتجر على هذا الجهاز.`, "حذف المنتج");
  if (!ok) return;
  products = products.filter(x => x.id !== id);
  if (!persist()) return;
  pruneCart();
  renderAll();
  toast("حُذف المنتج");
  if (typeof actLog === "function") actLog({ act: "حذف المنتج", label: p.name, detail: `كان في المخزون ${Number(p.stock) || 0}` });
}

function duplicateProduct(id){
  const p = products.find(x => x.id === id);
  if (!p) return;
  if (typeof can === "function" && !can("editProducts")){ toast("لا تملك صلاحية تعديل المنتجات."); return; }
  const copy = Object.assign({}, p, {
    id: newId(),
    name: p.name + " (نسخة)",
    specs: (p.specs || []).slice()
  });
  products = [copy, ...products];
  if (!persist()) return;
  renderAll();
  toast("نُسخ المنتج. عدّل الاسم والسعر.");
}

function setStock(id, value, msg){
  const p = products.find(x => x.id === id);
  if (!p) return;
  if (typeof can === "function" && !can("editStock")){ toast("لا تملك صلاحية تعديل المخزون."); return; }
  const was = Number(p.stock) || 0;
  p.stock = Math.max(0, Math.round(value));
  if (!persist()) return;
  renderAll();
  if (msg) toast(msg);
  if (typeof actLog === "function" && was !== p.stock){
    actLog({ act: "غيّر المخزون", label: p.name, detail: `${was} ← ${p.stock}` });
  }
}

/* Tap the stock number to type a value instead of stepping. */
function startTypeStock(btn){
  const id = btn.getAttribute("data-type-stock");
  const p = products.find(x => x.id === id);
  if (!p) return;
  const input = document.createElement("input");
  input.type = "number";
  input.inputMode = "numeric";
  input.min = "0";
  input.step = "1";
  input.className = "q-in";
  input.value = String(p.stock);
  input.setAttribute("aria-label", "قيمة المخزون");
  btn.replaceWith(input);
  input.focus();
  input.select();
  let done = false;
  const commit = ok => {
    if (done) return;
    done = true;
    const v = Number(input.value);
    if (ok && Number.isFinite(v) && v >= 0){
      setStock(id, v, `${p.name}: المخزون الآن ${Math.round(v)}`);
    } else {
      renderAll();
    }
  };
  input.addEventListener("keydown", ev => {
    if (ev.key === "Enter"){ ev.preventDefault(); commit(true); }
    else if (ev.key === "Escape"){ ev.preventDefault(); commit(false); }
  });
  input.addEventListener("blur", () => commit(true));
}

function restock(id, add){
  const p = products.find(x => x.id === id);
  if (!p) return;
  const raw = p.stock + add;
  if (raw > 0 && raw < p.min){ toast(`${p.name}: لا يمكن البيع تحت الحد الأدنى ${p.min}`); return; }
  const next = Math.max(raw, p.min);
  setStock(id, next, `${p.name}: المخزون الآن ${next}`);
}

/* ---------------- backup export ---------------- */
function exportBackup(){
  const pad = n => String(n).padStart(2, "0");
  const d = new Date();
  const data = {
    store: "تكنو ستور",
    kind: "backup",
    exportedAt: new Date().toISOString(),
    products: products,
    orders: orders
  };
  let url = "";
  try {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `electro-tissa-backup-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast(`صُدّرت نسخة احتياطية: ${products.length} منتجًا و${orders.length} طلبًا.`);
  } catch (err) {
    toast("تعذّر إنشاء ملف النسخة الاحتياطية.");
    return;
  }
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/* ---------------- order actions ---------------- */
function setOrderStatus(code, key){
  if (!STATUS[key]) return;
  if (typeof can === "function" && !can("sell")){ toast("لا تملك صلاحية تغيير الطلبات."); return; }
  const before = orders.find(o => o.code === code) || null;
  const after = Object.assign({}, before, { status: key, statusAt: Date.now() });
  if (typeof moveOrderStock === "function") moveOrderStock(before, after);
  const list = loadOrders().map(o => o.code === code ? after : o);
  if (!saveOrders(list)) return;
  orders = list;
  renderAll();
  toast(`${code}: ${STATUS[key].label}`);
  if (typeof actLog === "function"){
    actLog({ act: "غيّر حالة طلبية", label: code, detail: `${before ? STATUS[stKey(before)].label : "—"} ← ${STATUS[key].label}` });
  }
}

async function deleteOrder(code){
  const o = orders.find(x => x.code === code);
  if (!o) return;
  if (typeof can === "function" && !can("delete")){ toast("لا تملك صلاحية حذف السجلات."); return; }
  const ok = await askConfirm("حذف طلبية", `ستُحذف الطلبية ${code} من هذا الجهاز. لا يمكن التراجع.`, "حذف الطلبية");
  if (!ok) return;
  const list = loadOrders().filter(x => x.code !== code);
  if (!saveOrders(list)) return;
  orders = list;
  seenCodes.delete(code);
  if (typeof actLog === "function") actLog({ act: "حذف طلبية", label: code, detail: `${o.name || "بلا اسم"} · ${money(o.total)}` });
  renderAll();
  toast("حُذفت الطلبية");
}

/* ---------------- wiring ---------------- */
function wire(){
  paintIcons();

  $("#gateForm").addEventListener("submit", async e => {
    e.preventDefault();
    if (typeof gateSubmit !== "function") return;
    const btn = $("#gateSubmit");
    if (btn) btn.disabled = true;
    try {
      const ok = await gateSubmit();
      if (!ok) return;
      try { sessionStorage.setItem(SESSION_KEY, "1"); } catch {}
      unlockAudio();
      unlock();
      const u = (typeof me === "function") ? me() : null;
      toast(u && u.owner ? "مرحبًا. هذه لوحة المتجر." : `مرحبًا ${u ? u.name || u.email : ""}.`);
    } finally {
      if (btn) btn.disabled = false;
    }
  });



  $("#storeOpenToggle")?.addEventListener("click", () => {
    const st = readStoreSettings();
    if (!saveStoreSettings({ closed: !st.closed })) return;
    paintStoreOpen();
    toast(st.closed ? "المتجر عاد مفتوحًا: الطلبات تُستقبل من جديد." : "أُغلق المتجر مؤقتًا: الطلبات متوقفة الآن.");
    if (typeof actLog === "function") actLog({ act: st.closed ? "فتح المتجر" : "أغلق المتجر مؤقتًا", label: "إعدادات المتجر" });
  });

  $("#soundToggle")?.addEventListener("click", () => {
    soundOn = !soundOn;
    try { writeLS(SOUND_KEY, soundOn); } catch {}
    if (soundOn) unlockAudio();
    renderSoundBtn();
    toast(soundOn ? "تنبيهات المخزون مُفعّلة." : "تنبيهات المخزون موقوفة.");
  });

  $("#alertBar").addEventListener("click", () => {
    $("#alertBar").hidden = true;
    switchTab("orders");
  });

  $$(".adm-tab").forEach(b => b.addEventListener("click", () => switchTab(b.dataset.tab)));

  $("#periodRow").addEventListener("click", e => {
    const b = e.target.closest(".period-btn");
    if (!b) return;
    period = b.dataset.period;
    try { localStorage.setItem(PERIOD_KEY, period); } catch {}
    renderStats();
  });

  $$("[data-goto]").forEach(el => el.addEventListener("click", () => {
    if (el.dataset.stock && typeof setStockFilter === "function") setStockFilter(el.dataset.stock);
    switchTab(el.dataset.goto);
  }));

  $("#orderFilters").addEventListener("click", e => {
    const b = e.target.closest(".chip-f");
    if (!b) return;
    orderFilter = b.dataset.f;
    renderOrders();
  });

  $("#orderQ").addEventListener("input", e => {
    orderQ = e.target.value;
    renderOrders();
  });

  $("#ordersList").addEventListener("click", e => {
    const card = e.target.closest(".ocard");
    if (!card) return;
    const code = card.getAttribute("data-code");
    const setBtn = e.target.closest("[data-set]");
    if (setBtn){ setOrderStatus(code, setBtn.getAttribute("data-set")); return; }
    if (e.target.closest("[data-print]")){ printOrder(code); return; }
    if (e.target.closest("[data-del]")){ deleteOrder(code); return; }
    const copyBtn = e.target.closest("[data-copy]");
    if (copyBtn){
      const o = orders.find(x => x.code === code);
      if (!o) return;
      copyText(orderText(o), () => {
        toast("نُسخت تفاصيل الطلبية");
        const span = copyBtn.querySelector("span");
        if (span){ const prev = span.textContent; span.textContent = "تنسخ"; setTimeout(() => { span.textContent = prev; }, 1600); }
      });
    }
  });

  $("#prodQ").addEventListener("input", e => { prodQ = e.target.value; renderProducts(); });
  $("#prodCat").addEventListener("change", e => { prodCat = e.target.value; renderProducts(); });
  $("#prodSort").addEventListener("change", e => { prodSort = e.target.value; renderProducts(); });
  $("#addBtn").addEventListener("click", () => openModal(null));

  function productClick(e){
    const id = (e.target.closest("[data-id]") || {}).getAttribute
      ? e.target.closest("[data-id]").getAttribute("data-id") : null;
    if (!id) return;
    const pubBtn = e.target.closest("[data-pub]");
    if (pubBtn){
      const p = products.find(x => x.id === pubBtn.getAttribute("data-pub"));
      if (!p) return;
      p.published = p.published === false;
      if (!persist()) return;
      renderAll();
      toast(p.published ? "نُشر المنتج في المتجر" : "أُخفي المنتج من المتجر (مسودة)");
      if (typeof actLog === "function") actLog({ act: p.published ? "نشر المنتج" : "أخفى المنتج (مسودة)", label: p.name });
      return;
    }
    const typeBtn = e.target.closest("[data-type-stock]");
    if (typeBtn){ startTypeStock(typeBtn); return; }
    const stepBtn = e.target.closest("[data-stock]");
    if (stepBtn){
      const p = products.find(x => x.id === id);
      if (p) setStock(id, p.stock + Number(stepBtn.getAttribute("data-step")), null);
      return;
    }
    const restockBtn = e.target.closest("[data-restock]");
    if (restockBtn){ restock(id, Number(restockBtn.getAttribute("data-add"))); return; }
    const editBtn = e.target.closest("[data-edit]");
    if (editBtn){
      const p = products.find(x => x.id === id);
      if (p) openModal(p);
      return;
    }
    const dupBtn = e.target.closest("[data-dup]");
    if (dupBtn){ duplicateProduct(id); return; }
    if (e.target.closest("[data-del]")) deleteProduct(id);
  }
  $("#prodList").addEventListener("click", productClick);
  const oosBox = $("#oosList"), lowBox = $("#lowList");
  if (oosBox) oosBox.addEventListener("click", productClick);
  if (lowBox) lowBox.addEventListener("click", productClick);

  $("#pForm").addEventListener("submit", submitForm);

  const tierAddBtn = $("#tierAdd");
  if (tierAddBtn) tierAddBtn.addEventListener("click", () => {
    const rows = readTierRows();
    if (rows.length >= TIER_MAX) return;
    const last = rows[rows.length - 1];
    renderTierRows(rows.concat([{
      min: last ? last.min + 50 : 30,
      price: ""
    }]));
  });
  const tierRowsBox = $("#tierRows");
  if (tierRowsBox) tierRowsBox.addEventListener("input", onTierInput);
  if (tierRowsBox) tierRowsBox.addEventListener("click", e => {
    const del = e.target.closest("[data-tdel]");
    if (!del) return;
    const rows = readTierRows();
    if (rows.length <= 1){ toast("لازم تبقى شريحة وحدة على الأقل."); return; }
    rows.splice(Number(del.getAttribute("data-tdel")), 1);
    renderTierRows(rows);
  });
  const tiersOnBox = $("#fTiersOn");
  if (tiersOnBox) tiersOnBox.addEventListener("change", paintTierState);
  const priceField = $("#fPrice");
  if (priceField){
    priceField.addEventListener("input", paintTierRows);
    priceField.addEventListener("change", () => {
      const rows = readTierRows();
      if (!rows.some(r => r.price > 0)) renderTierRows(defaultTiers(Number(priceField.value) || 0));
      else paintTierRows();
    });
  }
  const shipSave = $("#setShipSave");
  if (shipSave) shipSave.addEventListener("click", () => {
    const v = Math.round(Number($("#setShipFree").value) || 0);
    if (!Number.isFinite(v) || v < 0){ toast("اكتب مبلغًا صحيحًا."); return; }
    if (!saveStoreSettings({ shipFree: v })) return;
    paintShipHint(v);
    toast(v > 0 ? `الشحن المجاني من ${money(v)}` : "طُفّي الشحن المجاني");
  });
  $$("[data-close-modal]").forEach(el => el.addEventListener("click", closeModal));
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !$("#modal").hidden) closeModal();
  });

  $("#photoPick").addEventListener("click", () => $("#photoFile").click());
  $("#photoPrev").addEventListener("click", () => $("#photoFile").click());
  $("#photoFile").addEventListener("change", e => {
    const f = e.target.files && e.target.files[0];
    usePhonePhoto(f);
    e.target.value = "";
  });

  $("#photoLibBtn").addEventListener("click", () => {
    libMode = "main";
    if ($("#photoLib").hidden) openLib();
    else { $("#photoLib").hidden = true; $("#photoLibBtn").setAttribute("aria-expanded", "false"); }
  });
  $("#galAdd").addEventListener("click", () => $("#galFiles").click());
  $("#galFiles").addEventListener("change", e => {
    addPhonePhotos(e.target.files);
    e.target.value = "";
  });
  $("#galLibBtn").addEventListener("click", () => {
    libMode = "extra";
    if ($("#photoLib").hidden) openLib();
    else { $("#photoLib").hidden = true; $("#photoLibBtn").setAttribute("aria-expanded", "false"); }
  });
  $("#photoLib").addEventListener("click", e => {
    const b = e.target.closest("[data-img]");
    if (!b) return;
    const src = b.getAttribute("data-img");
    if (libMode === "extra"){
      if (src === draftImg || draftImgs.includes(src)){ toast("هذه الصورة موجودة."); return; }
      if (photoCount() >= MAX_PHOTOS){ toast(`الحد ${MAX_PHOTOS} صور للمنتج.`); return; }
      if (!draftImg) setPreview(src);
      else draftImgs.push(src);
      renderGalEdit();
      return;
    }
    setPreview(src);
    $("#photoLib").hidden = true;
    $("#photoLibBtn").setAttribute("aria-expanded", "false");
  });
  $("#galEdit").addEventListener("click", e => {
    const cover = e.target.closest("[data-galcover]");
    if (cover){ setCover(Number(cover.getAttribute("data-galcover"))); return; }
    const studio = e.target.closest("[data-galstudio]");
    if (studio){ openStudioFor(studio.getAttribute("data-galstudio")); return; }
    const rm = e.target.closest("[data-galrm]");
    if (rm){
      const which = rm.getAttribute("data-galrm");
      if (which === "cover"){
        draftImg = "";
        if (draftImgs.length) setPreview(draftImgs.shift());
        else setPreview("");
      } else {
        draftImgs.splice(Number(which), 1);
      }
      renderGalEdit();
      return;
    }
    const tile = e.target.closest("[data-galopen]");
    if (tile){ openStudioFor(tile.getAttribute("data-galopen")); return; }
  });

  $("#resetBtn").addEventListener("click", async () => {
    const ok = await askConfirm("استعادة منتجات النموذج", "ستُحذف التعديلات المحفوظة على هذا الجهاز وتعود منتجات النموذج الأصلية.", "استعادة");
    if (!ok) return;
    try { localStorage.removeItem(ADMIN_KEY); } catch {}
    products = defaults();
    pruneCart();
    renderAll();
    toast("أُعيد المتجر إلى منتجات النموذج الأصلية.");
  });

  $("#exportBtn").addEventListener("click", exportBackup);

  $("#confirm").addEventListener("click", e => {
    if (e.target.closest("#cYes")){ answerConfirm(true); return; }
    if (e.target.closest("[data-confirm-no]")){ answerConfirm(false); }
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !$("#confirm").hidden) answerConfirm(false);
  });

  window.addEventListener("storage", e => {
    if (e.key === ORDERS_KEY) pollOrders();
    if (e.key === ADMIN_KEY && !$("#panel").hidden){
      products = currentProducts();
      renderAll();
    }
  });
}

/* ---------------- boot ---------------- */
function boot(){
  products = currentProducts();
  orders = loadOrders();
  const savedSound = readLS(SOUND_KEY, true);
  soundOn = savedSound !== false;
  const savedPeriod = readLS(PERIOD_KEY, "week");
  if (["today", "week", "month"].includes(savedPeriod)) period = savedPeriod;
  paintIcons();
  renderSoundBtn();
  renderAll();
  wire();
  let open = false;
  try { open = sessionStorage.getItem(SESSION_KEY) === "1"; } catch {}
  if (open) unlock();
}
boot();

/* ---------------- install the panel as an app ---------------- */
let adminInstall = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); adminInstall = e; });
const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

function appHint(html){
  const body = $("#appBody");
  if (body) body.innerHTML = html;
  $("#appModal").hidden = false;
  document.body.style.overflow = "hidden";
}
async function installAdmin(){
  if (isStandalone()){ toast("اللوحة مثبَّتة على هذا الجهاز بالفعل."); return; }
  if (adminInstall){
    try {
      adminInstall.prompt();
      const res = await adminInstall.userChoice.catch(() => ({ outcome: "dismissed" }));
      adminInstall = null;
      if (res && res.outcome === "accepted") toast("جارٍ تثبيت التطبيق…");
      return;
    } catch { adminInstall = null; }
  }
  if (isIos()){
    appHint(`<p>في سفاري على الآيفون: اضغط زر المشاركة (المربع الذي يخرج منه سهم)، ثم اختر <b>«إضافة إلى الشاشة الرئيسية»</b>، ثم <b>«إضافة»</b>. تفتح اللوحة بعدها كتطبيق مستقل.</p>`);
    return;
  }
  appHint(`<p>افتح قائمة المتصفح (⋮) واختر <b>«تثبيت التطبيق»</b> أو <b>«إضافة إلى الشاشة الرئيسية»</b>. تفتح اللوحة بعدها كتطبيق مستقل.</p>`);
}
$("#installBtn")?.addEventListener("click", installAdmin);
$$("[data-close-app]").forEach(el => el.addEventListener("click", () => {
  $("#appModal").hidden = true; document.body.style.overflow = "";
}));

if ("serviceWorker" in navigator && location.protocol === "https:"){
  window.addEventListener("load", () => { navigator.serviceWorker.register("sw.js").catch(() => {}); });
}

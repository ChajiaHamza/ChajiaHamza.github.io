/* ============================================================
   ELECTRO TISSA — store #2 · app
   One file, no framework, hash router, localStorage cart.
   ============================================================ */

/* ---------------- icon set ----------------
   One language: 24px grid, 1.75 stroke, round caps + joins,
   no fills. Every icon in the site comes from here.        */
const ICONS = {
  bolt: '<path d="M13.5 3 6.8 13.2h4.4L10 21l6.9-10.4h-4.5L13.5 3Z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  cart: '<path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  parcel: '<path d="M12 3 4 7.2v9.6L12 21l8-4.2V7.2L12 3Z"/><path d="M4 7.2 12 11.4l8-4.2M12 11.4V21"/>',
  arrow: '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
  chevron: '<path d="m14 6-6 6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V5h6v2M6.5 7l.9 12.1a2 2 0 0 0 2 1.9h5.2a2 2 0 0 0 2-1.9L17.5 7"/>',
  box: '<path d="M12 4 5 7.5v9L12 20l7-3.5v-9L12 4Z"/><path d="M5 7.5 12 11l7-3.5M12 11v9"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M15 6.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h.5"/>',
  share: '<path d="M12 16V4"/><path d="m8 8 4-4 4 4"/><path d="M5 14v4.5a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V14"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><path d="M12 8.2v.1"/>',
  whatsapp: '<path d="M20 11.7a8 8 0 0 1-11.9 7L4 20l1.3-4A8 8 0 1 1 20 11.7Z"/><path d="M9.2 8.6c-.5.6-.4 1.7.4 2.8.8 1.1 2 1.9 2.8 1.9.8 0 1.2-.6 1.3-1l-1.6-.8-.7.6c-.5-.3-1.2-1-1.5-1.5l.6-.7-.7-1.6c-.4 0-.5 0-.6.3Z"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
  cable: '<path d="M6 3v5a2 2 0 0 0 2 2h1v11"/><path d="M18 21v-5a2 2 0 0 0-2-2h-1"/><path d="M4.5 3h3M16.5 21h3"/>',
  charger: '<path d="M9 3v4M15 3v4"/><path d="M6 7h12v3a6 6 0 0 1-12 0V7Z"/><path d="M12 16v5"/>',
  heart: '<path d="M12 20s-7-4.4-7-9.3A4 4 0 0 1 12 8a4 4 0 0 1 7 2.7C19 15.6 12 20 12 20Z"/>',
  watch: '<circle cx="12" cy="12" r="5"/><path d="M9.5 7 9 3h6l-.5 4M9.5 17 9 21h6l-.5-4"/><path d="M12 10v2.5l1.5 1"/>'
};

/* ---------------- config ---------------- */
const CONFIG = {
  name: "ELECTRO TISSA",
  phoneDisplay: "0662 841 113",
  wa: "212662841113",
  currency: "د.م",
  img: "../electro-tissa/images/"   /* photos live in this repo, under electro-tissa/images */
};

const DEFAULT_PRODUCTS = Array.isArray(window.ET_DEFAULT_PRODUCTS) ? window.ET_DEFAULT_PRODUCTS : [];
const CAT_ICONS = { "الهواتف":"phone", "الكابلات":"cable", "الشواحن":"charger", "الإكسسوارات":"watch" };
/* The product list is owned by admin.html: it saves the whole list
   under ADMIN_KEY on this device. With no admin edit the store runs
   on DEFAULT_PRODUCTS exactly as before. */
const ADMIN_KEY = "et3-products";
const CODES_KEY = "et3-codes";        /* discount codes, written by the admin */
const DISC_KEY = "et3-discount";      /* the code this customer applied */
const BUNDLES_KEY = "et3-bundles";    /* two-product offers, written by the admin */
const BUNDLE_KEY = "et3-bundle";      /* the bundle this customer took */
let PRODUCTS = [];
let CATS = ["الكل"];

/* ---------------- helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;");
const money = n => `${n} ${CONFIG.currency}`;
const digits = s => String(s || "").replace(/\D/g, "");
const ico = (name, cls = "") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
const byId = id => PRODUCTS.find(p => p.id === id);
const PLACEHOLDER_IMG = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 560"><rect width="560" height="560" fill="#1F242A"/><g fill="none" stroke="#8E959D" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"><path d="M305 150 205 322h82l-22 118 120-192h-88z"/></g></svg>');
const imgUrl = p => !p.img ? PLACEHOLDER_IMG : (/^(https?:|data:|blob:)/i.test(p.img) ? p.img : CONFIG.img + p.img);

function readLS(k, fb){ try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fb; } catch { return fb; } }
function writeLS(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }

/* ---------------- product store ---------------- */
function normalizeProduct(p){
  if (!p || typeof p !== "object") return null;
  const name = String(p.name || "").trim();
  const price = Number(p.price);
  if (!name || !Number.isFinite(price) || price < 0) return null;
  const old = Number(p.old);
  const stock = Number(p.stock), min = Number(p.min);
  return {
    id: String(p.id || ("p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6))),
    name: name,
    cat: String(p.cat || "الإكسسوارات"),
    price: Math.round(price),
    old: Number.isFinite(old) && old > price ? Math.round(old) : null,
    stock: Number.isFinite(stock) ? Math.max(0, Math.round(stock)) : 60,
    min: Number.isFinite(min) && min > 0 ? Math.round(min) : 30,
    img: String(p.img || ""),
    desc: String(p.desc || ""),
    brand: String(p.brand || ""),
    published: p.published !== false,
    imgs: Array.isArray(p.imgs) ? p.imgs.map(String).filter(Boolean) : [],
    specs: Array.isArray(p.specs) ? p.specs.map(String) : []
  };
}
function loadProducts(){
  const saved = readLS(ADMIN_KEY, null);
  /* The demo list is a fallback for a missing key only. An empty saved
     list is an empty shop: clearing the catalogue stays cleared. */
  if (saved === null || !Array.isArray(saved)){
    return storefront(DEFAULT_PRODUCTS.map(p => Object.assign({}, p, { specs: (p.specs || []).slice() })));
  }
  return storefront(saved.map(normalizeProduct).filter(Boolean));
}
/* drafts stay out of the storefront until they are published */
function storefront(list){ return list.filter(p => p.published !== false); }
function refreshCats(){ CATS = ["الكل", ...new Set(PRODUCTS.map(p => p.cat))]; }
PRODUCTS = loadProducts();
refreshCats();

/* A product is on sale only while its stock covers its own minimum. */
const soldOut = p => !!p && Number(p.stock) < Number(p.min);

/* ---------------- state ---------------- */
let cart = {};
let state = { cat: "الكل", brand: "الكل", min: null, max: null, q: "", sort: "featured" };
const WISH_KEY = "et3-wish";

/* ---------------- wishlist ---------------- */
function readWish(){
  const raw = readLS(WISH_KEY, []);
  return Array.isArray(raw) ? raw.filter(id => byId(id)) : [];
}
function inWish(id){ return readWish().includes(id); }
function toggleWish(id){
  const list = readWish();
  const i = list.indexOf(id);
  if (i >= 0){ list.splice(i, 1); toast("أُزيل من المفضلة"); }
  else { list.unshift(id); toast("أُضيف إلى المفضلة"); }
  writeLS(WISH_KEY, list);
  renderGrid();
  const pv = $("#view-product");
  if (pv && !pv.hidden && location.hash.startsWith("#/p/")) renderProduct(location.hash.split("/")[2]);
}
function brandOf(p){
  if (p.brand) return String(p.brand);
  const m = String(p.name || "").match(/[A-Za-z][A-Za-z0-9+\-]{1,}/);
  return m ? m[0].toUpperCase() : "أخرى";
}
function brandList(){
  return [...new Set(PRODUCTS.map(brandOf))];
}
let lastOrder = null;

function loadCart(){
  cart = {};
  const saved = readLS("et3-cart", {});
  if (saved && typeof saved === "object"){
    Object.entries(saved).forEach(([id, q]) => {
      const p = byId(id); const n = Number(q) || 0;
      if (p && !soldOut(p) && n > 0) cart[id] = Math.max(n, p.min);
    });
  }
}
function saveCart(){ writeLS("et3-cart", cart); }
const cartCount = () => Object.values(cart).reduce((a, b) => a + b, 0);
const cartTotal = () => Object.entries(cart).reduce((t, [id, q]) => t + (byId(id)?.price || 0) * q, 0);
const cartLines = () => Object.entries(cart).filter(([id, q]) => q > 0 && byId(id) && !soldOut(byId(id)));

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
function appliedCode(){ const c = readLS(DISC_KEY, ""); return typeof c === "string" ? c.toUpperCase().trim() : ""; }
function setAppliedCode(code){ try { writeLS(DISC_KEY, code || ""); } catch {} }
function discountInfo(){
  const code = appliedCode();
  const sub = cartTotal();
  if (!code) return null;
  const c = readCodes().find(x => x.code === code);
  if (!c) return { code, state: "unknown", amount: 0, payable: sub };
  if (!c.on) return { code, state: "off", amount: 0, payable: sub };
  if (c.min && sub < c.min) return { code, state: "min", min: c.min, amount: 0, payable: sub };
  const amount = c.type === "percent" ? Math.round(sub * c.value / 100) : Math.min(c.value, sub);
  return { code, state: "ok", amount, payable: Math.max(0, sub - amount), type: c.type, value: c.value };
}
/* ---------------- bundle offers ---------------- */
function readBundles(){
  const raw = readLS(BUNDLES_KEY, []);
  return (Array.isArray(raw) ? raw : []).filter(b => b && b.a && b.b && Number(b.price) > 0)
    .map(b => ({ id: String(b.id || (b.a + "-" + b.b)), a: String(b.a), b: String(b.b), price: Math.round(Number(b.price)) }));
}
function bundlesFor(id){ return readBundles().filter(b => b.a === id || b.b === id); }
function appliedBundle(){
  const id = readLS(BUNDLE_KEY, "");
  if (!id) return null;
  const b = readBundles().find(x => x.id === id);
  if (!b) return null;
  const pa = byId(b.a), pb = byId(b.b);
  if (!pa || !pb) return null;
  if (!cart[b.a] || !cart[b.b]) return null;
  const sum = pa.price + pb.price;
  const saving = Math.max(0, sum - b.price);
  return saving ? { id: b.id, a: b.a, b: b.b, price: b.price, sum, saving } : null;
}
function bundleSaving(){ const b = appliedBundle(); return b ? b.saving : 0; }
function cartPayable(){
  const d = discountInfo();
  const afterCode = d && d.state === "ok" ? d.payable : cartTotal();
  return Math.max(0, afterCode - bundleSaving());
}
function bundleLine(){
  const b = appliedBundle();
  if (!b) return "";
  return `<div class="s-row disc"><span>عرض الحزمة (${esc((byId(b.a)||{}).name || "")} + ${esc((byId(b.b)||{}).name || "")})</span><b>− ${money(b.saving)}</b></div>`;
}
function discountLine(){
  const d = discountInfo();
  if (!d) return "";
  if (d.state === "ok") return `<div class="s-row disc"><span>خصم ${esc(d.code)}</span><b>− ${money(d.amount)}</b></div>`;
  const msg = d.state === "unknown" ? "رمز غير معروف"
    : d.state === "off" ? "الرمز موقوف حاليًا"
    : `أدنى مجموع لهذا الرمز ${d.min} د.م`;
  return `<div class="s-row disc bad"><span>رمز ${esc(d.code)}</span><b>${esc(msg)}</b></div>`;
}

/* ---------------- toast ---------------- */
let toastT = null;
function toast(msg){
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("is-on");
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove("is-on"), 2200);
}

/* ---------------- cart ops ---------------- */
function addToCart(id, qty){
  const p = byId(id); if (!p) return;
  if (soldOut(p)){ toast("نفدت الكمية"); return; }
  const n = Math.max(Number(qty) || p.min, p.min);
  cart[id] = Math.min(n, p.stock);
  saveCart(); syncCart(); toast(`${p.name} — ${cart[id]} في السلة`);
}
function setQty(id, qty){
  const p = byId(id); if (!p) return;
  if (soldOut(p)){ delete cart[id]; saveCart(); syncCart(); return; }
  let n = Number(qty);
  if (!Number.isFinite(n)) n = p.min;
  if (n < p.min) n = p.min;
  if (n > p.stock) n = p.stock;
  cart[id] = n;
  saveCart(); syncCart();
}
function stepQty(id, d){
  const p = byId(id); if (!p) return;
  if (soldOut(p)){ delete cart[id]; saveCart(); syncCart(); return; }
  const cur = cart[id] || 0;
  if (d > 0 && cur === 0) return addToCart(id, p.min);
  const next = cur + d;
  if (next < p.min){ setQty(id, p.min); return; }
  if (next > p.stock){ toast(`أقصى كمية متوفرة هي ${p.stock}`); return; }
  cart[id] = next; saveCart(); syncCart();
}
function removeLine(id){ delete cart[id]; saveCart(); syncCart(); toast("أُزيل من السلة"); }
function clearCart(){ cart = {}; setAppliedCode(""); try { writeLS(BUNDLE_KEY, ""); } catch {} saveCart(); syncCart(); }

/* ---------------- rendering: icons + shell ---------------- */
function paintIcons(root = document){
  $$("[data-icon]", root).forEach(el => {
    const n = el.getAttribute("data-icon");
    if (ICONS[n] && !el.firstElementChild) el.innerHTML = ico(n);
  });
}

function renderCats(){
  $("#cats").innerHTML = CATS.map(c => {
    const icon = c === "الكل" ? "box" : (CAT_ICONS[c] || "box");
    return `<button type="button" class="cat" data-cat="${esc(c)}" aria-pressed="${state.cat === c}">${ico(icon)}<span>${esc(c)}</span></button>`;
  }).join("");
}

function renderBrands(){
  const box = $("#brands");
  if (!box) return;
  const list = brandList();
  box.hidden = list.length < 2;
  box.innerHTML = ["الكل", ...list].map(b => `<button type="button" class="brand${state.brand === b ? " is-on" : ""}" data-brand="${esc(b)}" aria-pressed="${state.brand === b}">${esc(b)}</button>`).join("");
}

function filtered(){
  const q = state.q.trim().toLowerCase();
  let list = PRODUCTS.filter(p => {
    const inCat = state.cat === "الكل" || p.cat === state.cat;
    const inBrand = state.brand === "الكل" || brandOf(p) === state.brand;
    const inMin = state.min === null || p.price >= state.min;
    const inMax = state.max === null || p.price <= state.max;
    const hay = (p.name + " " + p.cat + " " + (p.desc || "") + " " + (p.specs || []).join(" ")).toLowerCase();
    return inCat && inBrand && inMin && inMax && (!q || hay.includes(q));
  });
  if (state.sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
  if (state.sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
  if (state.sort === "name") list = [...list].sort((a, b) => a.name.localeCompare(b.name, "ar"));
  return list;
}

function cardHtml(p){
  const qty = cart[p.id] || 0;
  const out = soldOut(p);
  const hasOff = p.old && p.old > p.price;
  const maxed = qty >= p.stock;
  const control = out
    ? `<button class="add-btn" type="button" disabled>غير متوفر</button>`
    : qty > 0
      ? `<div class="stp" data-stp="${p.id}">
           <button type="button" data-step="-1" aria-label="تقليل الكمية" ${qty <= p.min ? "disabled" : ""}>${ico("minus")}</button>
           <span class="q" data-q>${qty}</span>
           <button type="button" data-step="1" aria-label="زيادة الكمية" ${maxed ? "disabled" : ""}>${ico("plus")}</button>
         </div>`
      : `<button class="add-btn" type="button" data-add="${p.id}">${ico("plus")}<span>أضف إلى السلة</span></button>`;
  return `
  <article class="card${out ? " is-out" : ""}" data-id="${p.id}">
    <button class="card-media" type="button" data-open="${p.id}" aria-label="عرض ${esc(p.name)}">
      <img src="${imgUrl(p)}" alt="${esc(p.name)}" width="560" height="560" loading="lazy" decoding="async">
      ${out ? `<span class="badge out">نفدت الكمية</span>` : hasOff ? `<span class="badge">عرض</span>` : ""}
    </button>
    <button class="wish-btn${inWish(p.id) ? " is-on" : ""}" type="button" data-wish="${p.id}" aria-pressed="${inWish(p.id)}" aria-label="حفظ ${esc(p.name)} في المفضلة">${ico("heart")}</button>
    <div class="card-body">
      <span class="card-cat">${esc(p.cat)}</span>
      <button class="card-name" type="button" data-open="${p.id}">${esc(p.name)}</button>
      <span class="card-min">${ico("box")}<span>حد أدنى ${p.min} قطعة</span></span>
      <div class="card-price">
        ${hasOff ? `<span class="price-old">${money(p.old)}</span>` : ""}
        <span class="price">${money(p.price)}</span>
      </div>
      <div class="card-foot">
        ${control}
        <button class="share-btn" type="button" data-share-wa="${p.id}" aria-label="شارك ${esc(p.name)} على واتساب" title="شارك على واتساب">${ico("whatsapp")}</button>
      </div>
    </div>
  </article>`;
}

function renderGrid(){
  const list = filtered();
  const grid = $("#grid");
  grid.innerHTML = list.map(cardHtml).join("");
  const total = PRODUCTS.length;
  $("#resultCount").textContent = total === 0
    ? "لا توجد منتجات"
    : (list.length === 1 ? "منتج واحد" : (list.length === 2 ? "منتجان" : `${list.length} منتجات`));
  const noProducts = $("#gridNoProducts");
  if (noProducts) noProducts.hidden = total > 0;
  $("#gridEmpty").hidden = total === 0 || list.length > 0;
  wireImages(grid);
}

function wireImages(root){
  $$("img", root).forEach(img => {
    const done = () => { img.classList.add("is-ready"); img.closest(".card-media")?.classList.add("is-loaded"); };
    if (img.complete && img.naturalWidth) done();
    else { img.addEventListener("load", done, { once:true }); img.addEventListener("error", done, { once:true }); }
  });
}

/* ---------------- cart chrome ---------------- */
function syncCart(){
  const n = cartCount(), total = cartTotal();
  const badge = $("#cartN");
  badge.textContent = n;
  badge.classList.toggle("is-zero", n === 0);
  renderGrid();
  if (location.hash.startsWith("#/cart")) renderCart();
  if (location.hash.startsWith("#/checkout")) renderCheckoutSummary();
  syncCartBar();
}

function syncCartBar(){
  const bar = $(".cart-bar");
  if (!bar) return;
  const onRoute = ["", "#/", "#/products"].includes(location.hash) || location.hash.startsWith("#/p/");
  const show = cartCount() > 0 && onRoute;
  bar.classList.toggle("is-on", show);
  document.body.classList.toggle("has-cart-bar", show);
  const n = cartCount();
  const cnt = $(".cart-bar .cnt");
  if (cnt) cnt.textContent = `${n} في السلة`;
  const tot = $(".cart-bar .sum b");
  if (tot) tot.textContent = money(cartPayable());
}

function ensureCartBar(){
  if ($(".cart-bar")) return;
  const bar = document.createElement("div");
  bar.className = "cart-bar";
  bar.innerHTML = `<div class="sum"><span class="cnt"></span><b></b></div>
    <button class="btn btn-primary" type="button" data-go="#/cart">عرض السلة</button>`;
  document.body.appendChild(bar);
}

/* ---------------- product view ---------------- */
function productUrl(id){
  return location.origin + location.pathname.replace(/index\.html$/, "") + "#/p/" + id;
}
function shareWa(id){
  const p = byId(id);
  if (!p) return;
  const msg = `${p.name} — ${money(p.price)}\n${productUrl(p.id)}\nمن متجر ${CONFIG.name}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
}
function bundleHtml(p){
  const list = bundlesFor(p.id);
  if (!list.length) return "";
  return list.map(b => {
    const other = byId(b.a === p.id ? b.b : b.a);
    if (!other) return "";
    const sum = p.price + other.price;
    const saving = Math.max(0, sum - b.price);
    const out = soldOut(p) || soldOut(other);
    return `<section class="bundle-box">
      <div class="bundle-head"><span class="bundle-tag">عرض الحزمة</span><b>${money(b.price)}</b></div>
      <p class="bundle-desc">${esc(p.name)} + ${esc(other.name)} — بدل ${money(sum)}${saving ? ` · توفير ${money(saving)}` : ""}</p>
      ${out ? `<p class="bundle-out">أحد المنتجين غير متوفر حاليًا.</p>`
        : `<button class="btn btn-primary btn-block" type="button" data-bundle-add="${esc(b.id)}">${ico("cart")}<span>أضف الحزمة إلى السلة</span></button>`}
    </section>`;
  }).join("");
}

function relatedHtml(p){
  const list = PRODUCTS.filter(x => x.cat === p.cat && x.id !== p.id).slice(0, 4);
  if (!list.length) return "";
  return `<section class="rel">
    <h2 class="rel-t">من نفس القسم</h2>
    <div class="rel-grid">${list.map(x => `
      <a class="rel-card" href="#/p/${x.id}">
        <img src="${imgUrl(x)}" alt="" width="120" height="120" loading="lazy">
        <span class="rel-name">${esc(x.name)}</span>
        <b>${money(x.price)}</b>
      </a>`).join("")}</div>
  </section>`;
}

function renderProduct(id){
  const p = byId(id);
  const view = $("#view-product");
  if (!p){ location.hash = "#/"; return; }
  const qty = cart[p.id] || p.min;
  const hasOff = p.old && p.old > p.price;
  const out = soldOut(p);
  const gallery = [imgUrl(p)].concat((p.imgs || []).filter(Boolean).map(src => /^(https?:|data:|blob:)/i.test(src) ? src : CONFIG.img + src));
  view.innerHTML = `
  <div class="wrap">
    <nav class="crumbs" aria-label="المسار">
      <a href="#/">الرئيسية</a>${ico("chevron")}
      <a href="#/" data-cat-link="${esc(p.cat)}">${esc(p.cat)}</a>${ico("chevron")}
      <span>${esc(p.name)}</span>
    </nav>
    <div class="pv">
      <div class="pv-media">
        <img id="pvMain" src="${imgUrl(p)}" alt="${esc(p.name)}" width="560" height="560">
        ${gallery.length > 1 ? `<div class="pv-thumbs">${gallery.map((g, i) => `<button type="button" class="pv-thumb${i === 0 ? " is-on" : ""}" data-gal="${i}" aria-label="صورة ${i + 1}"><img src="${g}" alt="" width="80" height="80"></button>`).join("")}</div>` : ""}
      </div>
      <div>
        <span class="pv-cat">${esc(p.cat)}</span>
        <div class="pv-title-row">
          <h1>${esc(p.name)}</h1>
          <button class="wish-btn big${inWish(p.id) ? " is-on" : ""}" type="button" data-wish="${p.id}" aria-pressed="${inWish(p.id)}" aria-label="حفظ في المفضلة">${ico("heart")}</button>
        </div>
        <div class="pv-price">
          <span class="price">${money(p.price)}</span>
          ${hasOff ? `<span class="price-old">${money(p.old)}</span><span class="save">توفير ${money(p.old - p.price)}</span>` : ""}
        </div>
        <p class="pv-desc">${esc(p.desc || "")}</p>
        <ul class="pv-desc">${(p.specs || []).map(s => `<li>${esc(s)}</li>`).join("")}</ul>

        <div class="pv-buy">
          ${out ? `<button class="btn btn-ghost btn-block" disabled>غير متوفر حاليًا</button>` : `
          <div class="pv-qty">
            <div class="stp lg" data-stp="${p.id}">
              <button type="button" data-step="-1" aria-label="تقليل الكمية" ${qty <= p.min ? "disabled" : ""}>${ico("minus")}</button>
              <span class="q" data-q>${qty}</span>
              <button type="button" data-step="1" aria-label="زيادة الكمية" ${qty >= p.stock ? "disabled" : ""}>${ico("plus")}</button>
            </div>
            <span class="hint">حد أدنى ${p.min} قطعة · المتبقي ${p.stock} في المخزون</span>
          </div>
          <button class="btn btn-primary btn-block" type="button" data-add="${p.id}">${ico("cart")}<span>أضف إلى السلة</span></button>
          <button class="btn btn-wa btn-block" type="button" data-wa-one="${p.id}">${ico("whatsapp")}<span>طلب سريع عبر واتساب</span></button>`}
        </div>

        <div class="pv-note" style="margin-top:16px">${ico("info")}<span>الأسعار تجريبية في هذا النموذج. المتجر هو من يؤكد السعر والتوصيل عبر واتساب قبل الإرسال.</span></div>

        ${bundleHtml(p)}
        ${relatedHtml(p)}
        <div class="pv-links" style="margin-top:16px">
          <button class="link-btn" type="button" data-share="${p.id}">${ico("share")}<span>شارك المنتج</span></button>
          <a class="link-btn" href="#/cart">${ico("cart")}<span>عرض السلة</span></a>
        </div>
      </div>
    </div>
  </div>`;
  view.hidden = false;
}

/* ---------------- cart view ---------------- */
function renderCart(){
  const view = $("#view-cart");
  const lines = cartLines();
  if (!lines.length){
    view.innerHTML = `
      <div class="wrap">
        <div class="page-head"><div><h1>سلة الطلبات</h1><p class="sub">0 منتجات</p></div></div>
        <div class="empty" style="margin-top:26px">
          ${ico("cart")}
          <b>سلة الطلبات فارغة حاليًا.</b>
          <p>أضف منتجًا وستجده هنا قبل إرسال الطلب.</p>
          <a class="btn btn-primary" href="#/">${ico("arrow")}<span>عرض المنتجات</span></a>
        </div>
      </div>`;
    view.hidden = false;
    return;
  }
  const total = cartTotal();
  const payable = cartPayable();
  const rows = lines.map(([id, qty]) => {
    const p = byId(id);
    return `
      <div class="cart-row" data-id="${p.id}">
        <button class="cart-thumb" type="button" data-open="${p.id}" aria-label="عرض ${esc(p.name)}"><img src="${imgUrl(p)}" alt="" width="88" height="88"></button>
        <div class="cart-main">
          <button class="cart-name" type="button" data-open="${p.id}">${esc(p.name)}</button>
          <div class="cart-meta">${money(p.price)} للوحدة</div>
          <span class="cart-min">${ico("box")}<span>حد أدنى ${p.min} قطعة</span></span>
          <div class="cart-side">
            <div class="stp" data-stp="${p.id}">
              <button type="button" data-step="-1" aria-label="تقليل الكمية" ${qty <= p.min ? "disabled" : ""}>${ico("minus")}</button>
              <span class="q" data-q>${qty}</span>
              <button type="button" data-step="1" aria-label="زيادة الكمية" ${qty >= p.stock ? "disabled" : ""}>${ico("plus")}</button>
            </div>
            <span class="cart-line">${money(p.price * qty)}</span>
          </div>
        </div>
        <div style="display:flex; align-items:center; justify-content:flex-end">
          <button class="cart-remove" type="button" data-remove="${p.id}" aria-label="إزالة ${esc(p.name)} من السلة">${ico("trash")}</button>
        </div>
      </div>`;
  }).join("");

  view.innerHTML = `
    <div class="wrap">
      <div class="page-head">
        <div><h1>سلة الطلبات</h1><p class="sub">${cartCount()} منتجات · ${money(total)}</p></div>
        <button class="link-btn" type="button" data-clear>${ico("trash")}<span>إفراغ السلة</span></button>
      </div>
      <div class="cart-layout">
        <div class="cart-list">${rows}</div>
        <aside class="summary" aria-label="ملخص الطلب">
          <h2>ملخص الطلب</h2>
          <div class="s-row"><span>المجموع الفرعي</span><b>${money(total)}</b></div>
          <div class="s-row"><span>التوصيل</span><b>يُؤكَّد عبر واتساب</b></div>
          ${discountLine()}
          ${bundleLine()}
          <div class="s-row total"><span>المجموع</span><b>${money(payable)}</b></div>
          <div class="disc-box">
            <label for="discCode">رمز الخصم</label>
            <div class="disc-row">
              <input id="discCode" dir="ltr" autocomplete="off" placeholder="TISSA10" value="${esc(appliedCode())}">
              <button type="button" id="discApply" class="btn btn-ghost btn-sm">تطبيق</button>
            </div>
            <p class="disc-msg" id="discMsg"></p>
          </div>
          <p class="note">يُرسل الطلب عبر واتساب المتجر، ويؤكد المتجر السعر والتوصيل قبل الدفع. لا يوجد أي دفع إلكتروني في هذا النموذج.</p>
          <a class="btn btn-primary btn-block" href="#/checkout">${ico("arrow")}<span>إتمام الطلب</span></a>
          <button class="link-btn" type="button" data-go="#/">عرض المزيد من المنتجات</button>
        </aside>
      </div>
    </div>`;
  view.hidden = false;
  wireImages(view);
}

/* ---------------- checkout ---------------- */
function renderCheckout(){
  const view = $("#view-checkout");
  const lines = cartLines();
  if (!lines.length){ location.hash = "#/cart"; return; }
  const saved = readLS("et3-customer", {});
  view.innerHTML = `
    <div class="wrap">
      <div class="page-head">
        <div><h1>إتمام الطلب</h1><p class="sub">خطوة واحدة متبقية — المعلومات التي يحتاجها المتجر</p></div>
        <a class="link-btn" href="#/cart">${ico("chevron")}<span>العودة إلى السلة</span></a>
      </div>
      <div class="co">
        <form class="form-card" id="coForm" novalidate>
          <h2>معلومات التوصيل</h2>
          <p class="sub">كل شيء يُرسل عبر واتساب المتجر. لا نخزّن أي معلومة على أي خادم.</p>
          <div class="f-grid two">
            <div class="fld" data-f="name"><label for="fName">الاسم الكامل <span class="req">*</span></label><input id="fName" name="name" autocomplete="name" placeholder="مثال: حمزة شجيع"><span class="err">أدخل الاسم الكامل</span></div>
            <div class="fld" data-f="phone"><label for="fPhone">رقم الهاتف <span class="req">*</span></label><input id="fPhone" name="phone" inputmode="tel" autocomplete="tel" placeholder="06XXXXXXXX" dir="ltr"><span class="err">أدخل رقم هاتف صحيحًا</span></div>
          </div>
          <div class="f-grid" style="margin-top:14px">
            <div class="fld" data-f="city"><label for="fCity">المدينة <span class="req">*</span></label><input id="fCity" name="city" autocomplete="address-level2" placeholder="بني ملال"><span class="err">أدخل المدينة</span></div>
            <div class="fld" data-f="addr"><label for="fAddr">العنوان (الحي / المنطقة) <span class="req">*</span></label><input id="fAddr" name="addr" autocomplete="street-address" placeholder="الحي، الشارع، رقم المنزل"><span class="err">أدخل العنوان</span></div>
          </div>
          <div class="f-grid" style="margin-top:14px">
            <div class="fld"><label for="fNote">ملاحظة (اختياري)</label><textarea id="fNote" name="note" placeholder="أي شيء تريد قوله للمتجر"></textarea></div>
          </div>
        </form>

        <aside class="summary" aria-label="ملخص الطلب">
          <h2>الطلب</h2>
          <div class="items" id="coItems"></div>
          <div class="s-row"><span>المجموع الفرعي</span><b id="coSub"></b></div>
          <div class="s-row"><span>التوصيل</span><b>يُؤكَّد عبر واتساب</b></div>
          <div id="coDiscount"></div>
          <div class="s-row total"><span>المجموع</span><b id="coTotal"></b></div>
          <button class="btn btn-primary btn-block" type="submit" form="coForm" id="coSubmit">${ico("whatsapp")}<span>أرسل الطلب عبر واتساب</span></button>
          <p class="note">سنفتح واتساب برسالة تحتوي طلبك. فقط أرسلها إلى المتجر.</p>
        </aside>
      </div>
    </div>`;
  view.hidden = false;
  if (saved.name) $("#fName").value = saved.name;
  if (saved.phone) $("#fPhone").value = saved.phone;
  if (saved.city) $("#fCity").value = saved.city;
  if (saved.addr) $("#fAddr").value = saved.addr;
  renderCheckoutSummary();
}

function renderCheckoutSummary(){
  const itemsEl = $("#coItems");
  if (!itemsEl) return;
  const lines = cartLines();
  itemsEl.innerHTML = lines.map(([id, q]) => {
    const p = byId(id);
    return `<div class="co-item"><span>${esc(p.name)} × ${q}</span><b>${money(p.price * q)}</b></div>`;
  }).join("");
  const t = cartTotal();
  const sub = $("#coSub"), tot = $("#coTotal");
  if (sub) sub.textContent = money(t);
  if (tot) tot.textContent = money(cartPayable());
  const holder = $("#coDiscount");
  if (holder) holder.innerHTML = discountLine() + bundleLine();
}

function validateCo(){
  const rules = [
    ["name", v => v.trim().length >= 3],
    ["phone", v => digits(v).length >= 8],
    ["city", v => v.trim().length >= 2],
    ["addr", v => v.trim().length >= 4]
  ];
  let ok = true;
  const vals = {};
  rules.forEach(([f, test]) => {
    const input = $("#f" + f[0].toUpperCase() + f.slice(1));
    const wrap = $(`.fld[data-f="${f}"]`);
    const good = test(input.value);
    wrap.classList.toggle("is-bad", !good);
    vals[f] = input.value.trim();
    if (!good) ok = false;
  });
  /* the customer's note is optional, and it travels with the order */
  vals.note = ($("#fNote") && $("#fNote").value ? $("#fNote").value : "").trim();
  return ok ? vals : null;
}

function nextCode(){
  const year = new Date().getFullYear();
  const n = Number(readLS("et3-counter", 0)) + 1;
  writeLS("et3-counter", n);
  return `ET-${year}-${String(n).padStart(4, "0")}`;
}

function buildMessage(v, code){
  const lines = cartLines().map(([id, q]) => {
    const p = byId(id);
    return `• ${p.name} × ${q} = ${money(p.price * q)}`;
  });
  const t = cartTotal();
  const d = discountInfo();
  const used = d && d.state === "ok";
  return [
    `*طلب جديد من موقع ${CONFIG.name}*`,
    "",
    ...lines,
    "",
    `المجموع الفرعي: ${money(t)}`,
    "التوصيل: يُؤكَّد عبر واتساب",
    used ? `رمز الخصم: ${d.code}` : "",
    used ? `الخصم: − ${money(d.amount)}` : "",
    appliedBundle() ? `عرض الحزمة: − ${money(bundleSaving())}` : "",
    `المجموع: ${money(cartPayable())}`,
    "",
    `الاسم: ${v.name}`,
    `الهاتف: ${v.phone}`,
    `المدينة: ${v.city}`,
    `العنوان: ${v.addr}`,
    v.note ? `ملاحظة: ${v.note}` : "",
    "",
    `رقم الطلب: ${code}`,
    "— من الموقع (نموذج تجريبي)"
  ].filter(l => l !== "").join("\n");
}

function waOpen(msg){
  window.open(`https://wa.me/${CONFIG.wa}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
}

function submitOrder(e){
  e.preventDefault();
  const v = validateCo();
  if (!v){ toast("يرجى إدخال المعلومات المطلوبة"); $(".fld.is-bad input")?.focus(); return; }
  const code = nextCode();
  const items = cartLines().map(([id, q]) => {
    const p = byId(id);
    return { id, name: p.name, qty: q, unit: p.price, subtotal: p.price * q };
  });
  const total = cartPayable();
  const d = discountInfo();
  const used = d && d.state === "ok";
  const bun = appliedBundle();
  const msg = buildMessage(v, code);
  const order = { code, ts: Date.now(), waSent: false, items, total,
    discount: used ? d.amount : 0, discountCode: used ? d.code : "",
    bundle: bun ? bun.saving : 0, bundleId: bun ? bun.id : "",
    name: v.name, phone: v.phone, city: v.city, addr: v.addr, note: v.note, msg };
  const all = readLS("et3-orders", []);
  writeLS("et3-orders", [order, ...(Array.isArray(all) ? all : [])].slice(0, 200));
  writeLS("et3-customer", { name: v.name, phone: v.phone, city: v.city, addr: v.addr });
  lastOrder = order;
  clearCart();
  location.hash = "#/done";
  waOpen(msg);
}

function renderDone(){
  const view = $("#view-done");
  const o = lastOrder || (readLS("et3-orders", []) || [])[0];
  view.innerHTML = `
    <div class="done">
      <div class="done-ico">${ico("check")}</div>
      <h1>رسالة الطلب جاهزة — أرسلها في واتساب</h1>
      <p>أنشأنا رسالة تحتوي طلبك كاملًا وفتحنا واتساب. الطلب لا يصل إلى المتجر حتى تضغط <b>«إرسال»</b> في واتساب.</p>
      ${o ? `<div class="code-chip">${ico("copy")}<span>${esc(o.code)}</span></div>` : ""}
      <div class="done-actions">
        <button class="btn btn-wa" type="button" id="doneWa">${ico("whatsapp")}<span>افتح واتساب مرة أخرى</span></button>
        <button class="btn btn-ghost" type="button" id="doneCopy">${ico("copy")}<span>انسخ الرسالة</span></button>
        <a class="btn btn-ghost" href="#/">${ico("arrow")}<span>عرض منتجات أخرى</span></a>
      </div>
      ${o ? `<p class="note" style="margin-top:22px;font-size:11.5px;color:var(--ink-3)">بعد الإرسال، تابع الطلب برقم <b class="ltr">${esc(o.code)}</b> من «تتبّع الطلب» في القائمة، وأكّد فيه أنك أرسلت الرسالة.</p>` : ""}
    </div>`;
  view.hidden = false;
  $("#doneWa")?.addEventListener("click", () => o && waOpen(o.msg));
  $("#doneCopy")?.addEventListener("click", async () => {
    if (!o) return;
    try { await navigator.clipboard.writeText(o.msg); toast("نُسخت الرسالة"); }
    catch { toast("تعذّر النسخ — الرسالة موجودة في واتساب"); }
  });
}

/* ---------------- tracking sheet ---------------- */
function openSheet(title, bodyHtml, onMount){
  const sheet = $("#sheet");
  $("#sheetTitle").textContent = title;
  $("#sheetBody").innerHTML = bodyHtml;
  paintIcons($("#sheetBody"));
  sheet.hidden = false;
  document.body.style.overflow = "hidden";
  const first = $("#sheetBody input, #sheetBody button, #sheetBody a");
  if (first) setTimeout(() => first.focus(), 30);
  if (onMount) onMount();
}

function closeSheet(){
  $("#sheet").hidden = true;
  document.body.style.overflow = "";
  $("#menuBtn")?.setAttribute("aria-expanded", "false");
}

function openMenu(){
  const items = CATS.map(c => `<button type="button" data-cat-menu="${esc(c)}">${ico(c === "الكل" ? "box" : (CAT_ICONS[c] || "box"))}<span>${esc(c)}</span></button>`).join("");
  openSheet("القائمة", `
    <div class="menu-list">
      <a href="#/">${ico("arrow")}<span>الرئيسية</span></a>
      ${items}
      <button type="button" data-open-wish>${ico("heart")}<span>المفضلة · ${readWish().length}</span></button>
      <button type="button" data-open-track>${ico("parcel")}<span>تتبّع الطلب</span></button>
      <a href="https://wa.me/${CONFIG.wa}" target="_blank" rel="noopener noreferrer">${ico("whatsapp")}<span>واتساب المتجر · <span class="ltr">${CONFIG.phoneDisplay}</span></span></a>
    </div>
    <p class="note" style="margin-top:16px;font-size:11.5px;color:var(--ink-3)">أسعار تجريبية للنموذج · الدفع عند الاستلام · الطلب عبر واتساب</p>`);
  $("#menuBtn")?.setAttribute("aria-expanded", "true");
}

function trackOrderHtml(o){
  const dt = new Date(o.ts).toLocaleString("ar-MA", { dateStyle:"short", timeStyle:"short" });
  const sent = o.waSent === true;
  const waHref = `https://wa.me/${CONFIG.wa}?text=${encodeURIComponent("السلام عليكم، أرغب في متابعة الطلب رقم " + o.code)}`;
  return `<div class="track-res">
    <div class="track-head"><b>${esc(o.code)}</b><span style="font-size:11px;color:var(--ink-3)">${esc(dt)}</span></div>
    <div style="font-size:12.5px;margin-top:4px">${esc(o.name)} · ${esc(o.city)}</div>
    <div class="timeline">
      <div class="tl done"><span class="pip"></span><span>أُنشئت رسالة الطلب على هذا الجهاز</span></div>
      <div class="tl ${sent ? "done" : ""}"><span class="pip"></span><span>${sent ? "أُرسلت الرسالة إلى المتجر عبر واتساب" : "لم تُرسل الرسالة بعد — أرسلها في واتساب لإتمام الطلب"}</span></div>
      <div class="tl"><span class="pip"></span><span>المتجر يؤكد السعر والتوصيل عبر واتساب</span></div>
      <div class="tl"><span class="pip"></span><span>التوصيل</span></div>
    </div>
    <div class="track-items">
      ${o.items.map(i => `<div class="co-item"><span>${esc(i.name)} × ${i.qty}</span><b>${money(i.subtotal)}</b></div>`).join("")}
      <div class="co-item" style="border-top:1px solid var(--line);margin-top:6px;padding-top:8px"><span>المجموع</span><b>${money(o.total)}</b></div>
    </div>
    ${sent
      ? `<p class="track-note" style="color:var(--ok)">سجّلت أن الرسالة أُرسلت. المتجر يؤكد الطلب والتوصيل عبر واتساب.</p>`
      : `<button class="btn btn-primary btn-block" type="button" style="margin-top:12px" data-mark-sent="${esc(o.code)}">${ico("check")}<span>أرسلتُ الرسالة في واتساب</span></button>
         <p class="track-note">لا يصل الطلب إلى المتجر حتى ترسل الرسالة في واتساب. هذا الزر يحدّث الحالة هنا فقط.</p>`}
    <p class="track-note">هذه الحالة محفوظة في هذا المتصفح وحده. المتجر هو من يتابع التوصيل عبر واتساب.</p>
    <a class="btn btn-wa btn-block" style="margin-top:12px" href="${waHref}" target="_blank" rel="noopener noreferrer">${ico("whatsapp")}<span>تابع عبر واتساب</span></a>
  </div>`;
}

function paintTrack(o){
  const out = $("#trackOut");
  if (!out) return;
  out.innerHTML = trackOrderHtml(o);
  paintIcons(out);
}

function openWish(){
  const list = readWish();
  const body = list.length ? `<div class="wish-list">${list.map(id => {
    const p = byId(id);
    const out = soldOut(p);
    return `<div class="wish-row">
      <a class="wish-thumb" href="#/p/${p.id}"><img src="${imgUrl(p)}" alt="" width="64" height="64"></a>
      <div class="wish-main">
        <a class="wish-name" href="#/p/${p.id}">${esc(p.name)}</a>
        <b>${money(p.price)}</b>
      </div>
      <div class="wish-acts">
        ${out ? `<span class="wish-out">نفدت الكمية</span>` : `<button type="button" class="btn btn-ghost btn-sm" data-wish-add="${p.id}">أضف إلى السلة</button>`}
        <button type="button" class="wish-rm" data-wish-rm="${p.id}" aria-label="إزالة من المفضلة">${ico("trash")}</button>
      </div>
    </div>`;
  }).join("")}</div>`
  : `<p class="track-note" style="margin:0">لا توجد منتجات محفوظة بعد. اضغط القلب على أي منتج لحفظه هنا.</p>`;
  openSheet("المفضلة", body, () => {
    $("#sheetBody").addEventListener("click", e => {
      const add = e.target.closest("[data-wish-add]");
      if (add){ addToCart(add.getAttribute("data-wish-add"), byId(add.getAttribute("data-wish-add")).min); closeSheet(); return; }
      const rm = e.target.closest("[data-wish-rm]");
      if (rm){ toggleWish(rm.getAttribute("data-wish-rm")); closeSheet(); openWish(); }
    });
  });
}

function openTrack(){
  const orders = readLS("et3-orders", []);
  const list = Array.isArray(orders) ? orders : [];
  const last = list[0];
  openSheet("تتبّع الطلب", `
    <p class="track-note" style="margin:0 0 14px;font-size:11.5px;color:var(--ink-2)">هذا التتبّع يقرأ الطلبات المحفوظة في هذا المتصفح فقط، لذلك يعمل على نفس الجهاز ونفس المتصفح الذي أُنشئ فيه الطلب. من جهاز آخر، تابع الطلب مع المتجر عبر واتساب.</p>
    <form class="track-form" id="trackForm" novalidate>
      <div class="fld"><label for="tCode">رقم الطلب</label><input id="tCode" placeholder="ET-2026-0001" value="${last ? esc(last.code) : ""}"></div>
      <div class="fld"><label for="tPhone">رقم الهاتف الذي طلبت به</label><input id="tPhone" inputmode="tel" placeholder="06XXXXXXXX" dir="ltr" value="${last ? esc(last.phone) : ""}"></div>
      <button class="btn btn-primary btn-block" type="submit">${ico("search")}<span>ابحث عن الطلب</span></button>
    </form>
    <div id="trackOut"></div>`,
    () => {
      $("#trackForm").addEventListener("submit", e => {
        e.preventDefault();
        const code = $("#tCode").value.trim().toUpperCase();
        const ph = digits($("#tPhone").value).slice(-8);
        const out = $("#trackOut");
        if (!code || ph.length < 8){
          out.innerHTML = `<p class="note" style="color:var(--bad);margin-top:12px;font-size:12px">أدخل رقم الطلب ورقم الهاتف.</p>`;
          return;
        }
        const found = list.find(o => String(o.code).toUpperCase() === code && digits(o.phone).slice(-8) === ph);
        if (!found){
          out.innerHTML = `<div class="track-res">
            <p style="font-size:12.5px;color:var(--ink-2)">لم نجد طلبًا بهذا الرقم والهاتف في هذا المتصفح.</p>
            <p class="track-note">إن أنشأت الطلب من جهاز أو متصفح آخر فلن يظهر هنا. تابع الطلب مع المتجر عبر واتساب برقم الطلب.</p>
            <a class="btn btn-wa btn-block" style="margin-top:12px" href="https://wa.me/${CONFIG.wa}?text=${encodeURIComponent("السلام عليكم، أرغب في الاستفسار عن الطلب رقم " + code)}" target="_blank" rel="noopener noreferrer">${ico("whatsapp")}<span>تابع عبر واتساب</span></a>
          </div>`;
          return;
        }
        paintTrack(found);
      });
      $("#trackOut").addEventListener("click", e => {
        const btn = e.target.closest("[data-mark-sent]");
        if (!btn) return;
        const code = btn.getAttribute("data-mark-sent");
        const all = readLS("et3-orders", []);
        const arr = Array.isArray(all) ? all : [];
        const idx = arr.findIndex(o => String(o.code) === code);
        if (idx < 0) return;
        arr[idx] = Object.assign({}, arr[idx], { waSent: true, waSentAt: Date.now() });
        writeLS("et3-orders", arr);
        if (lastOrder && String(lastOrder.code) === code) lastOrder = arr[idx];
        paintTrack(arr[idx]);
        toast("تم تحديث حالة الطلب");
      });
    });
}

/* ---------------- shell counts ---------------- */
function syncFacts(){
  const fp = $("#factProducts"), fc = $("#factCats");
  if (fp) fp.textContent = String(PRODUCTS.length);
  if (fc) fc.textContent = String(Math.max(0, CATS.length - 1));
}

/* ---------------- router ---------------- */
const VIEWS = { home:"#view-home", product:"#view-product", cart:"#view-cart", checkout:"#view-checkout", done:"#view-done" };

function show(name){
  Object.entries(VIEWS).forEach(([k, sel]) => { $(sel).hidden = k !== name; });
  syncCartBar();
}

function route(){
  const raw = location.hash.replace(/^#\/?/, "");
  const [seg, param] = raw.split("/");
  closeSheet();
  if (seg === "p" && param){ show("product"); renderProduct(param); }
  else if (seg === "cart"){ show("cart"); renderCart(); }
  else if (seg === "checkout"){ show("checkout"); renderCheckout(); }
  else if (seg === "done"){ show("done"); renderDone(); }
  else { show("home"); if (seg === "products") setTimeout(() => $("#products")?.scrollIntoView({ behavior:"smooth", block:"start" }), 40); }
  window.scrollTo({ top:0, behavior:"instant" in document.documentElement.style ? "instant" : "auto" });
}

/* ---------------- events ---------------- */
function wireEvents(){
  document.addEventListener("click", e => {
    const t = e.target;

    const catBtn = t.closest("[data-cat]");
    if (catBtn){
      state.cat = catBtn.getAttribute("data-cat");
      renderCats(); renderGrid();
      if (!$("#view-home").hidden) $("#products")?.scrollIntoView({ behavior:"smooth", block:"start" });
      return;
    }
    const wishBtn = t.closest("[data-wish]");
    if (wishBtn){ e.preventDefault(); e.stopPropagation(); toggleWish(wishBtn.getAttribute("data-wish")); return; }

    const catMenu = t.closest("[data-cat-menu]");
    if (catMenu){
      state.cat = catMenu.getAttribute("data-cat-menu");
      renderCats(); renderGrid(); closeSheet(); location.hash = "#/";
      return;
    }
    if (t.closest("[data-open-track]")){ closeSheet(); openTrack(); return; }
    if (t.closest("[data-open-wish]")){ closeSheet(); openWish(); return; }
    if (t.closest("[data-close-sheet]")){ closeSheet(); return; }

    const openBtn = t.closest("[data-open]");
    if (openBtn){ location.hash = "#/p/" + openBtn.getAttribute("data-open"); return; }

    const addBtn = t.closest("[data-add]");
    if (addBtn){
      const id = addBtn.getAttribute("data-add");
      const p = byId(id);
      const qEl = $(`[data-stp="${id}"] .q`);
      const want = qEl ? Number(qEl.textContent) : p.min;
      addToCart(id, want);
      return;
    }

    const stepBtn = t.closest("[data-step]");
    if (stepBtn && !stepBtn.disabled){
      const holder = stepBtn.closest("[data-stp]");
      const id = holder.getAttribute("data-stp");
      stepQty(id, Number(stepBtn.getAttribute("data-step")));
      return;
    }

    const rm = t.closest("[data-remove]");
    if (rm){ removeLine(rm.getAttribute("data-remove")); return; }
    if (t.closest("[data-clear]")){ clearCart(); toast("أُفرغت السلة"); return; }

    const go = t.closest("[data-go]");
    if (go){ location.hash = go.getAttribute("data-go"); return; }

    const waOne = t.closest("[data-wa-one]");
    if (waOne){
      const id = waOne.getAttribute("data-wa-one");
      const p = byId(id);
      const qEl = $(`[data-stp="${id}"] .q`);
      const q = qEl ? Number(qEl.textContent) : p.min;
      const msg = [
        `*طلب سريع من موقع ${CONFIG.name}*`, "",
        `• ${p.name} × ${q} = ${money(p.price * q)}`, "",
        `المجموع: ${money(p.price * q)}`,
        "التوصيل: يُؤكَّد عبر واتساب", "",
        "— من الموقع (نموذج تجريبي)"
      ].join("\n");
      waOpen(msg);
      return;
    }

    const bunBtn = t.closest("[data-bundle-add]");
    if (bunBtn){
      const b = readBundles().find(x => x.id === bunBtn.getAttribute("data-bundle-add"));
      if (!b) return;
      const pa = byId(b.a), pb = byId(b.b);
      if (!pa || !pb) return;
      addToCart(pa.id, pa.min);
      addToCart(pb.id, pb.min);
      try { writeLS(BUNDLE_KEY, b.id); } catch {}
      syncCart();
      toast(`أُضيفت الحزمة: ${money(b.price)} بدل ${money(pa.price + pb.price)}`);
      return;
    }

    const gal = t.closest("[data-gal]");
    if (gal){
      const pv = $("#pvMain");
      const img = gal.querySelector("img");
      if (pv && img){
        pv.src = img.src;
        $$(".pv-thumb").forEach(b => b.classList.toggle("is-on", b === gal));
      }
      return;
    }

    const shWa = t.closest("[data-share-wa]");
    if (shWa){ shareWa(shWa.getAttribute("data-share-wa")); return; }

    const sh = t.closest("[data-share]");
    if (sh){
      const id = sh.getAttribute("data-share");
      const p = byId(id);
      const url = location.origin + location.pathname + "#/p/" + id;
      if (navigator.share){ navigator.share({ title:p.name, url }).catch(() => {}); }
      else { navigator.clipboard?.writeText(url).then(() => toast("نُسخ رابط المنتج")).catch(() => toast(url)); }
      return;
    }

    const catLink = t.closest("[data-cat-link]");
    if (catLink){
      e.preventDefault();
      state.cat = catLink.getAttribute("data-cat-link");
      renderCats(); renderGrid(); location.hash = "#/";
      return;
    }
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !$("#sheet").hidden) closeSheet();
  });

  $("#searchForm").addEventListener("submit", e => e.preventDefault());
  let qT = null;
  $("#q").addEventListener("input", e => {
    const v = e.target.value;
    $("#qClear").hidden = !v;
    clearTimeout(qT);
    qT = setTimeout(() => {
      state.q = v;
      renderGrid();
      if ($("#view-home").hidden) location.hash = "#/";
      if (v) $("#products")?.scrollIntoView({ behavior:"smooth", block:"start" });
    }, 140);
  });
  $("#qClear").addEventListener("click", () => {
    $("#q").value = ""; $("#qClear").hidden = true; state.q = ""; renderGrid(); $("#q").focus();
  });
  $("#sortSel").addEventListener("change", e => { state.sort = e.target.value; renderGrid(); });
  $("#cartBtn").addEventListener("click", () => { location.hash = "#/cart"; });
  document.addEventListener("click", e => {
    if (!e.target.closest("#discApply")) return;
    const input = $("#discCode");
    if (!input) return;
    const code = String(input.value || "").toUpperCase().replace(/\s+/g, "");
    setAppliedCode(code);
    renderCart();
    const d = discountInfo();
    toast(!code ? "أُزيل رمز الخصم"
      : d && d.state === "ok" ? `طُبِّق الخصم: − ${money(d.amount)}`
      : d && d.state === "min" ? `هذا الرمز يحتاج مجموعًا لا يقل عن ${d.min} د.م`
      : d && d.state === "off" ? "هذا الرمز موقوف حاليًا"
      : "رمز غير معروف");
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target && e.target.id === "discCode"){
      e.preventDefault();
      const btn = $("#discApply");
      if (btn) btn.click();
    }
  });
  $("#trackBtn").addEventListener("click", openTrack);
  $("#ftrTrackBtn").addEventListener("click", openTrack);
  $("#heroTrackBtn").addEventListener("click", openTrack);
  $("#heroShopBtn").addEventListener("click", e => { e.preventDefault(); $("#products")?.scrollIntoView({ behavior:"smooth", block:"start" }); });
  $("#menuBtn").addEventListener("click", openMenu);
  $("#resetFilters").addEventListener("click", () => {
    state = { cat:"الكل", brand:"الكل", min:null, max:null, q:"", sort:"featured" };
    $("#q").value = ""; $("#qClear").hidden = true; $("#sortSel").value = "featured";
    if ($("#priceMin")) $("#priceMin").value = "";
    if ($("#priceMax")) $("#priceMax").value = "";
    if ($("#priceClear")) $("#priceClear").hidden = true;
    renderCats(); renderBrands(); renderGrid();
  });

  const applyPrice = () => {
    const mn = Number($("#priceMin").value), mx = Number($("#priceMax").value);
    state.min = $("#priceMin").value !== "" && Number.isFinite(mn) ? mn : null;
    state.max = $("#priceMax").value !== "" && Number.isFinite(mx) ? mx : null;
    $("#priceClear").hidden = state.min === null && state.max === null;
    renderGrid();
  };
  $("#priceMin").addEventListener("input", applyPrice);
  $("#priceMax").addEventListener("input", applyPrice);
  $("#priceClear").addEventListener("click", () => {
    $("#priceMin").value = ""; $("#priceMax").value = ""; applyPrice();
  });
  $("#brands").addEventListener("click", e => {
    const b = e.target.closest("[data-brand]");
    if (!b) return;
    state.brand = b.getAttribute("data-brand");
    renderBrands(); renderGrid();
  });
  $("#askWaBtn").addEventListener("click", e => {
    e.preventDefault();
    waOpen(`السلام عليكم، لدي سؤال عن منتج من موقع ${CONFIG.name}.`);
  });
  document.addEventListener("submit", e => {
    if (e.target.id === "coForm") submitOrder(e);
  });
  window.addEventListener("hashchange", route);
  window.addEventListener("storage", e => {
    if (e.key !== ADMIN_KEY) return;
    PRODUCTS = loadProducts();
    refreshCats();
    loadCart();
    renderCats(); renderGrid(); syncCart(); syncFacts();
    const cur = location.hash.split("/")[2];
    if (location.hash.startsWith("#/p/") && !byId(cur)) location.hash = "#/";
  });
}

/* ---------------- boot ---------------- */
function boot(){
  $("#year").textContent = String(new Date().getFullYear());
  paintIcons();
  loadCart();
  ensureCartBar();
  renderCats();
  renderBrands();
  renderGrid();
  syncCart();
  syncFacts();
  route();
  wireEvents();
}
boot();

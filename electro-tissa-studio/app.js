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
  watch: '<circle cx="12" cy="12" r="5"/><path d="M9.5 7 9 3h6l-.5 4M9.5 17 9 21h6l-.5-4"/><path d="M12 10v2.5l1.5 1"/>'
};

/* ---------------- config ---------------- */
const CONFIG = {
  name: "ELECTRO TISSA",
  phoneDisplay: "0662 841 113",
  wa: "212662841113",
  currency: "د.م",
  img: "https://chajiahamza.github.io/electro-tissa/images/"
};

const PRODUCTS = [
  { id:"n105", name:"نوكيا 105", cat:"الهواتف", price:199, old:249, stock:58, min:34, img:"nokia-105-560.jpg",
    desc:"هاتف نوكيا 105 بشاشة ملونة، بطارية كتدوم أيام، وكيبورد كبير ساهل فالكتابة.",
    specs:["شاشة ملونة 1.8 بوصة","بطارية كتدوم بزاف","فنار وسفينة راديو"] },
  { id:"n1202", name:"نوكيا 1202", cat:"الهواتف", price:179, old:null, stock:72, min:47, img:"nokia-1202-560.jpg",
    desc:"نوكيا 1202 بسيط وسهل، شاشة واضحة وصوت عالي. مناسب للاستعمال اليومي ولا لهاتف ثاني.",
    specs:["شاشة واضحة","صوت عالي","خفيف فالجيب"] },
  { id:"n1280", name:"نوكيا 1280", cat:"الهواتف", price:249, old:279, stock:66, min:41, img:"nokia-1280-560.jpg",
    desc:"نوكيا 1280 خفيف فالجيب، كيبورد كبير وشاشة ملونة. بطارية كتعيش معاك.",
    specs:["كيبورد كبير","شاشة ملونة","بطارية طويلة"] },
  { id:"itel", name:"itel it2163", cat:"الهواتف", price:189, old:null, stock:55, min:38, img:"itel-it2163-560.jpg",
    desc:"itel it2163 براديو FM بلا سماعات وبطارية 1000mAh. هاتف عملي بثمن معقول.",
    specs:["راديو FM بلا سماعات","بطارية 1000mAh","هاتف عملي"] },
  { id:"cable-lightning", name:"كابل USB-C إلى Lightning", cat:"الكابلات", price:79, old:99, stock:84, min:50, img:"cable-lightning-560.jpg",
    desc:"كابل متين للشحن ونقل البيانات، كيخدم مع الآيفون والأجهزة اللي عندها منفذ Lightning.",
    specs:["شحن ونقل بيانات","متين","مناسب للآيفون"] },
  { id:"cable-usbc", name:"كابل USB-C إلى USB-C", cat:"الكابلات", price:79, old:null, stock:49, min:31, img:"cable-usbc-560.jpg",
    desc:"كابل USB-C إلى USB-C للشحن السريع ونقل الملفات. طول مناسب للاستعمال اليومي.",
    specs:["شحن سريع","نقل ملفات","طول مناسب"] },
  { id:"charger-25w", name:"شاحن USB-C 25 واط", cat:"الشواحن", price:149, old:null, stock:70, min:43, img:"charger-25w-560.jpg",
    desc:"شاحن 25 واط بمنفذ USB-C، كيشحن الهاتف بسرعة وكيبقى بارد. صالح للهواتف والأجهزة الصغيرة.",
    specs:["25 واط","منفذ USB-C","كيبقى بارد"] },
  { id:"watch-z16", name:"ساعة Z16 Pro الذكية", cat:"الإكسسوارات", price:299, old:349, stock:52, min:36, img:"watch-z16pro-560.jpg",
    desc:"ساعة Z16 Pro الذكية: إشعارات، قياس النبض والخطوات، وبطارية كتدوم. كتجي معاها شارجور.",
    specs:["إشعارات","نبض وخطوات","كتجي معاها شارجور"] }
];

const CAT_ICONS = { "الهواتف":"phone", "الكابلات":"cable", "الشواحن":"charger", "الإكسسوارات":"watch" };
const CATS = ["الكل", ...new Set(PRODUCTS.map(p => p.cat))];

/* ---------------- helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;");
const money = n => `${n} ${CONFIG.currency}`;
const digits = s => String(s || "").replace(/\D/g, "");
const ico = (name, cls = "") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
const byId = id => PRODUCTS.find(p => p.id === id);
const imgUrl = p => CONFIG.img + p.img;

function readLS(k, fb){ try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fb; } catch { return fb; } }
function writeLS(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }

/* ---------------- state ---------------- */
let cart = {};
let state = { cat: "الكل", q: "", sort: "featured" };
let lastOrder = null;

function loadCart(){
  const saved = readLS("et3-cart", {});
  if (saved && typeof saved === "object"){
    Object.entries(saved).forEach(([id, q]) => {
      const p = byId(id); const n = Number(q) || 0;
      if (p && n > 0) cart[id] = Math.max(n, p.min);
    });
  }
}
function saveCart(){ writeLS("et3-cart", cart); }
const cartCount = () => Object.values(cart).reduce((a, b) => a + b, 0);
const cartTotal = () => Object.entries(cart).reduce((t, [id, q]) => t + (byId(id)?.price || 0) * q, 0);
const cartLines = () => Object.entries(cart).filter(([id, q]) => q > 0 && byId(id));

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
  const n = Math.max(Number(qty) || p.min, p.min);
  cart[id] = Math.min(n, p.stock);
  saveCart(); syncCart(); toast(`${p.name} — ${cart[id]} فالسلة`);
}
function setQty(id, qty){
  const p = byId(id); if (!p) return;
  let n = Number(qty);
  if (!Number.isFinite(n)) n = p.min;
  if (n < p.min) n = p.min;
  if (n > p.stock) n = p.stock;
  cart[id] = n;
  saveCart(); syncCart();
}
function stepQty(id, d){
  const p = byId(id); if (!p) return;
  const cur = cart[id] || 0;
  if (d > 0 && cur === 0) return addToCart(id, p.min);
  const next = cur + d;
  if (next < p.min){ setQty(id, p.min); return; }
  if (next > p.stock){ toast(`أقصى كمية متوفرة هي ${p.stock}`); return; }
  cart[id] = next; saveCart(); syncCart();
}
function removeLine(id){ delete cart[id]; saveCart(); syncCart(); toast("تحيد من السلة"); }
function clearCart(){ cart = {}; saveCart(); syncCart(); }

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

function filtered(){
  const q = state.q.trim().toLowerCase();
  let list = PRODUCTS.filter(p => {
    const inCat = state.cat === "الكل" || p.cat === state.cat;
    const hay = (p.name + " " + p.cat + " " + p.desc + " " + p.specs.join(" ")).toLowerCase();
    return inCat && (!q || hay.includes(q));
  });
  if (state.sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
  if (state.sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
  if (state.sort === "name") list = [...list].sort((a, b) => a.name.localeCompare(b.name, "ar"));
  return list;
}

function cardHtml(p){
  const qty = cart[p.id] || 0;
  const out = p.stock <= 0;
  const hasOff = p.old && p.old > p.price;
  const maxed = qty >= p.stock;
  const control = out
    ? `<button class="add-btn" type="button" disabled>غير متوفر</button>`
    : qty > 0
      ? `<div class="stp" data-stp="${p.id}">
           <button type="button" data-step="-1" aria-label="نقص الكمية" ${qty <= p.min ? "disabled" : ""}>${ico("minus")}</button>
           <span class="q" data-q>${qty}</span>
           <button type="button" data-step="1" aria-label="زيد الكمية" ${maxed ? "disabled" : ""}>${ico("plus")}</button>
         </div>`
      : `<button class="add-btn" type="button" data-add="${p.id}">${ico("plus")}<span>زيد للسلة</span></button>`;
  return `
  <article class="card${out ? " is-out" : ""}" data-id="${p.id}">
    <button class="card-media" type="button" data-open="${p.id}" aria-label="شوف ${esc(p.name)}">
      <img src="${imgUrl(p)}" alt="${esc(p.name)}" width="560" height="560" loading="lazy" decoding="async">
      ${out ? `<span class="badge out">نفذت الكمية</span>` : hasOff ? `<span class="badge">عرض</span>` : ""}
    </button>
    <div class="card-body">
      <span class="card-cat">${esc(p.cat)}</span>
      <button class="card-name" type="button" data-open="${p.id}">${esc(p.name)}</button>
      <span class="card-min">${ico("box")}<span>حد أدنى ${p.min} قطعة</span></span>
      <div class="card-price">
        ${hasOff ? `<span class="price-old">${money(p.old)}</span>` : ""}
        <span class="price">${money(p.price)}</span>
      </div>
      <div class="card-foot">${control}</div>
    </div>
  </article>`;
}

function renderGrid(){
  const list = filtered();
  const grid = $("#grid");
  grid.innerHTML = list.map(cardHtml).join("");
  $("#resultCount").textContent = list.length === 1 ? "منتج واحد" : `${list.length} منتجات`;
  $("#gridEmpty").hidden = list.length > 0;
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
  const n = cartCount();
  const cnt = $(".cart-bar .cnt");
  if (cnt) cnt.textContent = `${n} فالسلة`;
  const tot = $(".cart-bar .sum b");
  if (tot) tot.textContent = money(cartTotal());
}

function ensureCartBar(){
  if ($(".cart-bar")) return;
  const bar = document.createElement("div");
  bar.className = "cart-bar";
  bar.innerHTML = `<div class="sum"><span class="cnt"></span><b></b></div>
    <button class="btn btn-primary" type="button" data-go="#/cart">شوف السلة</button>`;
  document.body.appendChild(bar);
}

/* ---------------- product view ---------------- */
function renderProduct(id){
  const p = byId(id);
  const view = $("#view-product");
  if (!p){ location.hash = "#/"; return; }
  const qty = cart[p.id] || p.min;
  const hasOff = p.old && p.old > p.price;
  const out = p.stock <= 0;
  view.innerHTML = `
  <div class="wrap">
    <nav class="crumbs" aria-label="المسار">
      <a href="#/">الرئيسية</a>${ico("chevron")}
      <a href="#/" data-cat-link="${esc(p.cat)}">${esc(p.cat)}</a>${ico("chevron")}
      <span>${esc(p.name)}</span>
    </nav>
    <div class="pv">
      <div class="pv-media"><img src="${imgUrl(p)}" alt="${esc(p.name)}" width="560" height="560"></div>
      <div>
        <span class="pv-cat">${esc(p.cat)}</span>
        <h1>${esc(p.name)}</h1>
        <div class="pv-price">
          <span class="price">${money(p.price)}</span>
          ${hasOff ? `<span class="price-old">${money(p.old)}</span><span class="save">توفير ${money(p.old - p.price)}</span>` : ""}
        </div>
        <p class="pv-desc">${esc(p.desc)}</p>
        <ul class="pv-desc">${p.specs.map(s => `<li>${esc(s)}</li>`).join("")}</ul>

        <div class="pv-buy">
          ${out ? `<button class="btn btn-ghost btn-block" disabled>غير متوفر دابا</button>` : `
          <div class="pv-qty">
            <div class="stp lg" data-stp="${p.id}">
              <button type="button" data-step="-1" aria-label="نقص الكمية" ${qty <= p.min ? "disabled" : ""}>${ico("minus")}</button>
              <span class="q" data-q>${qty}</span>
              <button type="button" data-step="1" aria-label="زيد الكمية" ${qty >= p.stock ? "disabled" : ""}>${ico("plus")}</button>
            </div>
            <span class="hint">حد أدنى ${p.min} قطعة · باقي ${p.stock} فالمخزون</span>
          </div>
          <button class="btn btn-primary btn-block" type="button" data-add="${p.id}">${ico("cart")}<span>زيد للسلة</span></button>
          <button class="btn btn-ghost btn-block" type="button" data-wa-one="${p.id}">${ico("whatsapp")}<span>طلب سريع على واتساب</span></button>`}
        </div>

        <div class="pv-note" style="margin-top:16px">${ico("info")}<span>الأثمنة تجريبية فهاد النموذج. الحانوت هو اللي كيأكد الثمن والتوصيل فواتساب قبل ما تصيفط.</span></div>

        <div class="pv-links" style="margin-top:16px">
          <button class="link-btn" type="button" data-share="${p.id}">${ico("share")}<span>شارك المنتج</span></button>
          <a class="link-btn" href="#/cart">${ico("cart")}<span>شوف السلة</span></a>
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
        <div class="page-head"><div><h1>السلة</h1><p class="sub">0 منتجات</p></div></div>
        <div class="empty" style="margin-top:26px">
          ${ico("cart")}
          <b>السلة خاوية دابا.</b>
          <p>زيد شي منتج وشوفو هنا قبل ما تصيفط الطلبية.</p>
          <a class="btn btn-primary" href="#/">${ico("arrow")}<span>شوف المنتجات</span></a>
        </div>
      </div>`;
    view.hidden = false;
    return;
  }
  const total = cartTotal();
  const rows = lines.map(([id, qty]) => {
    const p = byId(id);
    return `
      <div class="cart-row" data-id="${p.id}">
        <button class="cart-thumb" type="button" data-open="${p.id}" aria-label="شوف ${esc(p.name)}"><img src="${imgUrl(p)}" alt="" width="88" height="88"></button>
        <div class="cart-main">
          <button class="cart-name" type="button" data-open="${p.id}">${esc(p.name)}</button>
          <div class="cart-meta">${money(p.price)} للوحدة</div>
          <span class="cart-min">${ico("box")}<span>حد أدنى ${p.min} قطعة</span></span>
          <div class="cart-side">
            <div class="stp" data-stp="${p.id}">
              <button type="button" data-step="-1" aria-label="نقص الكمية" ${qty <= p.min ? "disabled" : ""}>${ico("minus")}</button>
              <span class="q" data-q>${qty}</span>
              <button type="button" data-step="1" aria-label="زيد الكمية" ${qty >= p.stock ? "disabled" : ""}>${ico("plus")}</button>
            </div>
            <span class="cart-line">${money(p.price * qty)}</span>
          </div>
        </div>
        <div style="display:flex; align-items:center; justify-content:flex-end">
          <button class="cart-remove" type="button" data-remove="${p.id}" aria-label="حيد ${esc(p.name)} من السلة">${ico("trash")}</button>
        </div>
      </div>`;
  }).join("");

  view.innerHTML = `
    <div class="wrap">
      <div class="page-head">
        <div><h1>السلة</h1><p class="sub">${cartCount()} منتجات · ${money(total)}</p></div>
        <button class="link-btn" type="button" data-clear>${ico("trash")}<span>خوّي السلة</span></button>
      </div>
      <div class="cart-layout">
        <div class="cart-list">${rows}</div>
        <aside class="summary" aria-label="ملخص الطلبية">
          <h2>ملخص الطلبية</h2>
          <div class="s-row"><span>المجموع الفرعي</span><b>${money(total)}</b></div>
          <div class="s-row"><span>التوصيل</span><b>كيتأكد فـ واتساب</b></div>
          <div class="s-row total"><span>المجموع</span><b>${money(total)}</b></div>
          <p class="note">الطلبية كتتصيفط على واتساب الحانوت، والحانوت كيأكد الثمن والتوصيل قبل الخلاص. ما كاين حتى خلاص أونلاين فهاد النموذج.</p>
          <a class="btn btn-primary btn-block" href="#/checkout">${ico("arrow")}<span>كمّل الطلبية</span></a>
          <button class="link-btn" type="button" data-go="#/">زيد تشوف المنتجات</button>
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
        <div><h1>إتمام الطلبية</h1><p class="sub">خطوة وحدة باقية — المعلومات اللي كيحتاجها الحانوت</p></div>
        <a class="link-btn" href="#/cart">${ico("chevron")}<span>رجع للسلة</span></a>
      </div>
      <div class="co">
        <form class="form-card" id="coForm" novalidate>
          <h2>معلومات التوصيل</h2>
          <p class="sub">كلشي كيتصيفط فواتساب الحانوت. ما كنخزنو حتى شي معلومة فسيرفر.</p>
          <div class="f-grid two">
            <div class="fld" data-f="name"><label for="fName">الاسم الكامل <span class="req">*</span></label><input id="fName" name="name" autocomplete="name" placeholder="مثلا: حمزة شجيع"><span class="err">كتب الاسم الكامل</span></div>
            <div class="fld" data-f="phone"><label for="fPhone">رقم الهاتف <span class="req">*</span></label><input id="fPhone" name="phone" inputmode="tel" autocomplete="tel" placeholder="06XXXXXXXX" dir="ltr"><span class="err">كتب رقم هاتف صحيح</span></div>
          </div>
          <div class="f-grid" style="margin-top:14px">
            <div class="fld" data-f="city"><label for="fCity">المدينة <span class="req">*</span></label><input id="fCity" name="city" autocomplete="address-level2" placeholder="بني ملال"><span class="err">كتب المدينة</span></div>
            <div class="fld" data-f="addr"><label for="fAddr">العنوان (الحي / المنطقة) <span class="req">*</span></label><input id="fAddr" name="addr" autocomplete="street-address" placeholder="الحي، الشارع، رقم الدار"><span class="err">كتب العنوان</span></div>
          </div>
          <div class="f-grid" style="margin-top:14px">
            <div class="fld"><label for="fNote">ملاحظة (اختياري)</label><textarea id="fNote" name="note" placeholder="شي حاجة بغيتي تقولها للحانوت"></textarea></div>
          </div>
        </form>

        <aside class="summary" aria-label="ملخص الطلبية">
          <h2>الطلبية</h2>
          <div class="items" id="coItems"></div>
          <div class="s-row"><span>المجموع الفرعي</span><b id="coSub"></b></div>
          <div class="s-row"><span>التوصيل</span><b>كيتأكد فـ واتساب</b></div>
          <div class="s-row total"><span>المجموع</span><b id="coTotal"></b></div>
          <button class="btn btn-primary btn-block" type="submit" form="coForm" id="coSubmit">${ico("whatsapp")}<span>صيفط الطلبية على واتساب</span></button>
          <p class="note">غادي نفتح ليك واتساب برسالة معمّرة بالطلبية. غير صيفطها للحانوت.</p>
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
  if (tot) tot.textContent = money(t);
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
  return [
    `*طلبية جديدة من موقع ${CONFIG.name}*`,
    "",
    ...lines,
    "",
    `المجموع الفرعي: ${money(t)}`,
    "التوصيل: كيتأكد فـ واتساب",
    `المجموع: ${money(t)}`,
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
  if (!v){ toast("عافاك عمّر المعلومات المطلوبة"); $(".fld.is-bad input")?.focus(); return; }
  const code = nextCode();
  const items = cartLines().map(([id, q]) => {
    const p = byId(id);
    return { id, name: p.name, qty: q, unit: p.price, subtotal: p.price * q };
  });
  const total = cartTotal();
  const msg = buildMessage(v, code);
  const order = { code, ts: Date.now(), items, total, name: v.name, phone: v.phone, city: v.city, addr: v.addr, note: v.note, msg };
  const all = readLS("et3-orders", []);
  writeLS("et3-orders", [order, ...(Array.isArray(all) ? all : [])].slice(0, 20));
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
      <h1>الطلبية واجدة فواتساب</h1>
      <p>فتحنا ليك واتساب برسالة فيها كلشي. غير صيفطها للحانوت باش يأكد الطلبية والتوصيل.</p>
      ${o ? `<div class="code-chip">${ico("copy")}<span>${esc(o.code)}</span></div>` : ""}
      <div class="done-actions">
        <button class="btn btn-primary" type="button" id="doneWa">${ico("whatsapp")}<span>افتح واتساب مرة أخرى</span></button>
        <button class="btn btn-ghost" type="button" id="doneCopy">${ico("copy")}<span>انسخ الرسالة</span></button>
        <a class="btn btn-ghost" href="#/">${ico("arrow")}<span>شوف منتجات أخرى</span></a>
      </div>
      ${o ? `<p class="note" style="margin-top:22px;font-size:11.5px;color:var(--ink-3)">تقدر تتبع الطلبية برقم <b class="ltr">${esc(o.code)}</b> من «تتبع طلبك» فالقائمة.</p>` : ""}
    </div>`;
  view.hidden = false;
  $("#doneWa")?.addEventListener("click", () => o && waOpen(o.msg));
  $("#doneCopy")?.addEventListener("click", async () => {
    if (!o) return;
    try { await navigator.clipboard.writeText(o.msg); toast("تنسخت الرسالة"); }
    catch { toast("ما قدرناش ننسخو — عندك الرسالة فواتساب"); }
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
      <button type="button" data-open-track>${ico("parcel")}<span>تتبع طلبك</span></button>
      <a href="https://wa.me/${CONFIG.wa}" target="_blank" rel="noopener noreferrer">${ico("whatsapp")}<span>واتساب الحانوت · <span class="ltr">${CONFIG.phoneDisplay}</span></span></a>
    </div>
    <p class="note" style="margin-top:16px;font-size:11.5px;color:var(--ink-3)">أثمنة تجريبية للنموذج · الدفع عند الاستلام · الطلب على واتساب</p>`);
  $("#menuBtn")?.setAttribute("aria-expanded", "true");
}

function openTrack(){
  const orders = readLS("et3-orders", []);
  const list = Array.isArray(orders) ? orders : [];
  const last = list[0];
  openSheet("تتبع طلبك", `
    <form class="track-form" id="trackForm" novalidate>
      <div class="fld"><label for="tCode">رقم الطلب</label><input id="tCode" placeholder="ET-2026-0001" value="${last ? esc(last.code) : ""}"></div>
      <div class="fld"><label for="tPhone">رقم الهاتف اللي طلبت بيه</label><input id="tPhone" inputmode="tel" placeholder="06XXXXXXXX" dir="ltr" value="${last ? esc(last.phone) : ""}"></div>
      <button class="btn btn-primary btn-block" type="submit">${ico("search")}<span>قلب على الطلبية</span></button>
    </form>
    <div id="trackOut"></div>`,
    () => {
      $("#trackForm").addEventListener("submit", e => {
        e.preventDefault();
        const code = $("#tCode").value.trim().toUpperCase();
        const ph = digits($("#tPhone").value).slice(-8);
        const out = $("#trackOut");
        if (!code || ph.length < 8){
          out.innerHTML = `<p class="note" style="color:var(--bad);margin-top:12px;font-size:12px">كتب رقم الطلب ورقم الهاتف.</p>`;
          return;
        }
        const found = list.find(o => String(o.code).toUpperCase() === code && digits(o.phone).slice(-8) === ph);
        if (!found){
          out.innerHTML = `<div class="track-res">
            <p style="font-size:12.5px;color:var(--ink-2)">ما لقيناش طلبية بهاد الرقم والهاتف فهاد الجهاز.</p>
            <p class="track-note">إلا طلبت من جهاز آخر، سول الحانوت على واتساب برقم الطلب.</p>
            <a class="btn btn-ghost btn-block" style="margin-top:12px" href="https://wa.me/${CONFIG.wa}?text=${encodeURIComponent("السلام عليكم، بغيت نسول على طلبية رقم " + code)}" target="_blank" rel="noopener noreferrer">${ico("whatsapp")}<span>سول فواتساب</span></a>
          </div>`;
          return;
        }
        const dt = new Date(found.ts).toLocaleString("ar-MA", { dateStyle:"short", timeStyle:"short" });
        out.innerHTML = `<div class="track-res">
          <div class="track-head"><b>${esc(found.code)}</b><span style="font-size:11px;color:var(--ink-3)">${esc(dt)}</span></div>
          <div style="font-size:12.5px;margin-top:4px">${esc(found.name)} · ${esc(found.city)}</div>
          <div class="timeline">
            <div class="tl done"><span class="pip"></span><span>تسجلت الطلبية وتصيفطت على واتساب</span></div>
            <div class="tl"><span class="pip"></span><span>الحانوت كيأكد الثمن والتوصيل فواتساب</span></div>
            <div class="tl"><span class="pip"></span><span>التوصيل</span></div>
          </div>
          <div class="track-items">
            ${found.items.map(i => `<div class="co-item"><span>${esc(i.name)} × ${i.qty}</span><b>${money(i.subtotal)}</b></div>`).join("")}
            <div class="co-item" style="border-top:1px solid var(--line);margin-top:6px;padding-top:8px"><span>المجموع</span><b>${money(found.total)}</b></div>
          </div>
          <p class="track-note">فهاد النموذج ما كاينش سيرفر، لهذا الحالة كتبان غير «تسجلت». الحانوت هو اللي كيتابع التوصيل فواتساب.</p>
          <a class="btn btn-ghost btn-block" style="margin-top:12px" href="https://wa.me/${CONFIG.wa}?text=${encodeURIComponent("السلام عليكم، بغيت نتبع الطلبية رقم " + found.code)}" target="_blank" rel="noopener noreferrer">${ico("whatsapp")}<span>تابع فواتساب</span></a>
        </div>`;
      });
    });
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
    const catMenu = t.closest("[data-cat-menu]");
    if (catMenu){
      state.cat = catMenu.getAttribute("data-cat-menu");
      renderCats(); renderGrid(); closeSheet(); location.hash = "#/";
      return;
    }
    if (t.closest("[data-open-track]")){ closeSheet(); openTrack(); return; }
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
    if (t.closest("[data-clear]")){ clearCart(); toast("تخوات السلة"); return; }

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
        "التوصيل: كيتأكد فـ واتساب", "",
        "— من الموقع (نموذج تجريبي)"
      ].join("\n");
      waOpen(msg);
      return;
    }

    const sh = t.closest("[data-share]");
    if (sh){
      const id = sh.getAttribute("data-share");
      const p = byId(id);
      const url = location.origin + location.pathname + "#/p/" + id;
      if (navigator.share){ navigator.share({ title:p.name, url }).catch(() => {}); }
      else { navigator.clipboard?.writeText(url).then(() => toast("تنسخ رابط المنتج")).catch(() => toast(url)); }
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
  $("#trackBtn").addEventListener("click", openTrack);
  $("#ftrTrackBtn").addEventListener("click", openTrack);
  $("#heroTrackBtn").addEventListener("click", openTrack);
  $("#heroShopBtn").addEventListener("click", e => { e.preventDefault(); $("#products")?.scrollIntoView({ behavior:"smooth", block:"start" }); });
  $("#menuBtn").addEventListener("click", openMenu);
  $("#resetFilters").addEventListener("click", () => {
    state = { cat:"الكل", q:"", sort:"featured" };
    $("#q").value = ""; $("#qClear").hidden = true; $("#sortSel").value = "featured";
    renderCats(); renderGrid();
  });
  $("#askWaBtn").addEventListener("click", e => {
    e.preventDefault();
    waOpen(`السلام عليكم، عندي سؤال على منتج من موقع ${CONFIG.name}.`);
  });
  document.addEventListener("submit", e => {
    if (e.target.id === "coForm") submitOrder(e);
  });
  window.addEventListener("hashchange", route);
}

/* ---------------- boot ---------------- */
function boot(){
  $("#year").textContent = String(new Date().getFullYear());
  paintIcons();
  loadCart();
  ensureCartBar();
  renderCats();
  renderGrid();
  syncCart();
  route();
  wireEvents();
}
boot();

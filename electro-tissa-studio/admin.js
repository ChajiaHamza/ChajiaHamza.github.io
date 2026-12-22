/* ============================================================
   ELECTRO TISSA — store #2 · admin
   Edits the same product list the store renders. With no backend
   the list lives in this browser (ADMIN_KEY); the store reads it
   on load, and a visitor who never opened the admin sees the
   built-in list from products.js, unchanged.
   ============================================================ */

const ADMIN_KEY = "et3-products";
const PASSCODE = "1234";
const SESSION_KEY = "et3-admin-open";
const IMG_BASE = "https://chajiahamza.github.io/electro-tissa/images/";
const NEW_MIN_RANGE = [30, 50];      /* min order qty for a new product */
const NEW_STOCK = 60;
const PHOTO_MAX = 720;               /* px, longest side after resize */

const ICONS = {
  bolt: '<path d="M13.5 3 6.8 13.2h4.4L10 21l6.9-10.4h-4.5L13.5 3Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  arrow: '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><path d="M12 14.5v2"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><path d="M12 8.2v.1"/>',
  box: '<path d="M12 4 5 7.5v9L12 20l7-3.5v-9L12 4Z"/><path d="M5 7.5 12 11l7-3.5M12 11v9"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5"/>',
  edit: '<path d="M4 20h4l10-10-4-4L4 16v4Z"/><path d="m14.5 5.5 4 4"/>',
  trash: '<path d="M4 7h16M9 7V5h6v2M6.5 7l.9 12.1a2 2 0 0 0 2 1.9h5.2a2 2 0 0 0 2-1.9L17.5 7"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/>'
};

const PLACEHOLDER_IMG = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 560"><rect width="560" height="560" fill="#1F242A"/><g fill="none" stroke="#8E959D" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"><path d="M305 150 205 322h82l-22 118 120-192h-88z"/></g></svg>');

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
const ico = (name, cls = "") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
const money = n => `${n} د.م`;

function paintIcons(root = document){
  $$("[data-icon]", root).forEach(el => {
    const n = el.getAttribute("data-icon");
    if (ICONS[n] && !el.firstElementChild) el.innerHTML = ico(n);
  });
}

function readLS(k, fb){ try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fb; } catch { return fb; } }
function writeLS(k, v){ localStorage.setItem(k, JSON.stringify(v)); }

let toastT = null;
function toast(msg){
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("is-on");
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove("is-on"), 2400);
}

/* ---------------- product data ---------------- */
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
    img: String(p.img || ""),
    desc: String(p.desc || ""),
    specs: Array.isArray(p.specs) ? p.specs.map(String) : []
  };
}

function defaults(){
  const list = Array.isArray(window.ET_DEFAULT_PRODUCTS) ? window.ET_DEFAULT_PRODUCTS : [];
  return list.map(p => Object.assign({}, p, { specs: (p.specs || []).slice() }));
}

/* The saved list when the owner has edited anything, else the built-in list. */
function currentProducts(){
  const saved = readLS(ADMIN_KEY, null);
  if (Array.isArray(saved) && saved.length){
    const list = saved.map(normalizeProduct).filter(Boolean);
    if (list.length) return list;
  }
  return defaults();
}

function persist(list){
  try {
    writeLS(ADMIN_KEY, list);
    return true;
  } catch (err) {
    toast("لم تُحفظ: مساحة هذا المتصفح امتلأت. جرّب صورة أصغر.");
    return false;
  }
}

function newId(){ return "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function randomMin(){ return NEW_MIN_RANGE[0] + Math.floor(Math.random() * (NEW_MIN_RANGE[1] - NEW_MIN_RANGE[0] + 1)); }

function imgSrc(img){
  if (!img) return PLACEHOLDER_IMG;
  return /^(https?:|data:|blob:)/i.test(img) ? img : IMG_BASE + img;
}

/* Drop cart lines that point at a product that no longer exists. */
function pruneCart(list){
  const ids = new Set(list.map(p => p.id));
  const cart = readLS("et3-cart", null);
  if (!cart || typeof cart !== "object") return;
  let changed = false;
  Object.keys(cart).forEach(id => { if (!ids.has(id)){ delete cart[id]; changed = true; } });
  if (changed){ try { writeLS("et3-cart", cart); } catch {} }
}

/* ---------------- list ---------------- */
let products = [];

function renderList(){
  const list = $("#list");
  $("#admCount").textContent = products.length === 1
    ? "منتج واحد في المتجر"
    : `${products.length} منتجات في المتجر`;

  if (!products.length){
    list.innerHTML = `<div class="adm-empty">${ico("box")}<b>لا يوجد أي منتج.</b><p>أضف منتجًا ليظهر في المتجر مباشرة.</p></div>`;
    paintIcons(list);
    return;
  }

  list.innerHTML = products.map(p => {
    const off = p.old && p.old > p.price;
    return `
    <article class="adm-item" data-id="${esc(p.id)}">
      <img class="adm-thumb" src="${esc(imgSrc(p.img))}" alt="" width="64" height="64" loading="lazy">
      <div class="adm-info">
        <b class="adm-name">${esc(p.name)}</b>
        <div class="adm-meta">
          <span class="cat">${esc(p.cat)}</span>
          <span class="dot" aria-hidden="true"></span>
          <span>حد أدنى ${p.min} قطعة</span>
        </div>
        <div class="adm-price">
          <span class="now">${money(p.price)}</span>
          ${off ? `<span class="was">${money(p.old)}</span><span class="chip">عرض</span>` : `<span class="adm-meta">بدون شارة عرض</span>`}
        </div>
      </div>
      <div class="adm-acts">
        <button class="mini" type="button" data-edit="${esc(p.id)}">${ico("edit")}<span>تعديل</span></button>
        <button class="mini danger" type="button" data-del="${esc(p.id)}">${ico("trash")}<span>حذف</span></button>
      </div>
    </article>`;
  }).join("");
  paintIcons(list);
}

/* ---------------- form ---------------- */
let editingId = null;
let draftImg = "";

function openModal(product){
  editingId = product ? product.id : null;
  $("#mTitle").textContent = product ? "تعديل المنتج" : "منتج جديد";
  $("#formErr").hidden = true;
  $("#photoLib").hidden = true;
  $("#photoLibBtn").setAttribute("aria-expanded", "false");

  $("#fName").value = product ? product.name : "";
  $("#fPrice").value = product ? product.price : "";
  $("#fOld").value = product && product.old ? product.old : "";
  $("#fDesc").value = product ? (product.desc || "") : "";
  $("#fNewCat").value = "";

  const cats = [...new Set(products.map(p => p.cat))];
  const cur = product ? product.cat : (cats[0] || "الهواتف");
  $("#fCat").innerHTML = cats.map(c => `<option value="${esc(c)}"${c === cur ? " selected" : ""}>${esc(c)}</option>`).join("")
    || `<option value="الهواتف">الهواتف</option>`;

  draftImg = product ? (product.img || "") : "";
  setPreview(draftImg);

  $("#minHint").textContent = product
    ? `حد أدنى للكمية: ${product.min} قطعة (محفوظ كما هو في النموذج).`
    : `حد أدنى للكمية للمنتج الجديد: ${randomMin()} قطعة — يُحدَّد تلقائيًا مثل بقية منتجات النموذج.`;

  $("#modal").hidden = false;
  document.body.style.overflow = "hidden";
  setTimeout(() => $("#fName").focus(), 60);
}

function closeModal(){
  $("#modal").hidden = true;
  document.body.style.overflow = "";
  editingId = null;
}

function setPreview(img){
  draftImg = img || "";
  $("#photoImg").src = imgSrc(draftImg);
  $$("#photoLib .lib-item").forEach(b => b.setAttribute("aria-pressed", String(b.getAttribute("data-img") === draftImg)));
}

function openLib(){
  const seen = new Set();
  const items = [];
  products.concat(defaults()).forEach(p => {
    if (!p.img || /^data:/i.test(p.img) || seen.has(p.img)) return;
    seen.add(p.img);
    items.push(`<button class="lib-item" type="button" data-img="${esc(p.img)}" aria-pressed="false" aria-label="${esc(p.name)}"><img src="${esc(imgSrc(p.img))}" alt="" loading="lazy"></button>`);
  });
  if (!items.length){ toast("لا توجد صور محفوظة في المتجر"); return; }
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

async function usePhonePhoto(file){
  if (!file) return;
  if (!/^image\//.test(file.type)){ toast("اختر صورة من الهاتف"); return; }
  try {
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
    if (data.length > 1400000){ toast("الصورة كبيرة. جرّب صورة أخرى."); return; }
    setPreview(data);
    toast("تم اختيار الصورة");
  } catch (err) {
    toast("لم نستطع قراءة هذه الصورة. جرّب صورة JPG أو PNG.");
  }
}

function submitForm(e){
  e.preventDefault();
  const err = $("#formErr");
  err.hidden = true;

  const name = $("#fName").value.trim();
  const newCat = $("#fNewCat").value.trim();
  const cat = newCat || $("#fCat").value;
  const price = Number($("#fPrice").value);
  const oldRaw = $("#fOld").value.trim();
  const oldVal = oldRaw === "" ? null : Number(oldRaw);
  const desc = $("#fDesc").value.trim();

  if (!name){ err.textContent = "اكتب اسم المنتج."; err.hidden = false; $("#fName").focus(); return; }
  if (!Number.isFinite(price) || price <= 0){ err.textContent = "اكتب سعرًا صحيحًا أكبر من صفر."; err.hidden = false; $("#fPrice").focus(); return; }
  if (oldVal !== null && (!Number.isFinite(oldVal) || oldVal <= price)){
    err.textContent = "السعر قبل التخفيض يجب أن يكون أعلى من السعر الحالي، أو اتركه فارغًا.";
    err.hidden = false;
    $("#fOld").focus();
    return;
  }

  const list = products.map(p => Object.assign({}, p));
  if (editingId){
    const i = list.findIndex(p => p.id === editingId);
    if (i < 0){ err.textContent = "لم نجد المنتج. أغلق النافذة وأعد المحاولة."; err.hidden = false; return; }
    list[i] = Object.assign({}, list[i], {
      name, cat, price: Math.round(price),
      old: oldVal === null ? null : Math.round(oldVal),
      desc, img: draftImg
    });
  } else {
    list.unshift({
      id: newId(), name, cat,
      price: Math.round(price),
      old: oldVal === null ? null : Math.round(oldVal),
      stock: NEW_STOCK, min: randomMin(),
      img: draftImg, desc, specs: []
    });
  }

  const wasEdit = !!editingId;
  if (!persist(list)) return;
  products = list;
  pruneCart(products);
  renderList();
  closeModal();
  toast(wasEdit ? "حُفظ التعديل" : "أُضيف المنتج");
}

function deleteProduct(id){
  const p = products.find(x => x.id === id);
  if (!p) return;
  if (!window.confirm(`حذف «${p.name}» من المتجر؟`)) return;
  const list = products.filter(x => x.id !== id);
  if (!persist(list)) return;
  products = list;
  pruneCart(products);
  renderList();
  toast("حُذف المنتج");
}

/* ---------------- gate ---------------- */
function unlock(){
  $("#gate").hidden = true;
  $("#panel").hidden = false;
  $("#lockBtn").hidden = false;
  products = currentProducts();
  renderList();
}

function lock(){
  try { sessionStorage.removeItem(SESSION_KEY); } catch {}
  $("#panel").hidden = true;
  $("#gate").hidden = false;
  $("#lockBtn").hidden = true;
  $("#pass").value = "";
  $("#gateErr").hidden = true;
  window.scrollTo(0, 0);
}

/* ---------------- wire ---------------- */
function wire(){
  paintIcons();

  $("#gateForm").addEventListener("submit", e => {
    e.preventDefault();
    if ($("#pass").value.trim() === PASSCODE){
      try { sessionStorage.setItem(SESSION_KEY, "1"); } catch {}
      unlock();
      toast("مرحبًا. يمكنك تعديل المنتجات");
    } else {
      $("#gateErr").hidden = false;
      $("#pass").value = "";
      $("#pass").focus();
    }
  });

  $("#lockBtn").addEventListener("click", lock);
  $("#addBtn").addEventListener("click", () => openModal(null));

  $("#list").addEventListener("click", e => {
    const ed = e.target.closest("[data-edit]");
    if (ed){
      const p = products.find(x => x.id === ed.getAttribute("data-edit"));
      if (p) openModal(p);
      return;
    }
    const del = e.target.closest("[data-del]");
    if (del) deleteProduct(del.getAttribute("data-del"));
  });

  $("#pForm").addEventListener("submit", submitForm);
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
    if ($("#photoLib").hidden) openLib();
    else { $("#photoLib").hidden = true; $("#photoLibBtn").setAttribute("aria-expanded", "false"); }
  });
  $("#photoLib").addEventListener("click", e => {
    const b = e.target.closest("[data-img]");
    if (b){ setPreview(b.getAttribute("data-img")); $("#photoLib").hidden = true; $("#photoLibBtn").setAttribute("aria-expanded", "false"); }
  });

  $("#resetBtn").addEventListener("click", () => {
    if (!window.confirm("استعادة منتجات النموذج الأصلية؟ ستُحذف التعديلات المحفوظة على هذا الجهاز.")) return;
    try { localStorage.removeItem(ADMIN_KEY); } catch {}
    products = defaults();
    pruneCart(products);
    renderList();
    toast("رجع المتجر إلى منتجات النموذج الأصلية");
  });

  window.addEventListener("storage", e => {
    if (e.key === ADMIN_KEY && !$("#panel").hidden){
      products = currentProducts();
      renderList();
    }
  });
}

function boot(){
  wire();
  let open = false;
  try { open = sessionStorage.getItem(SESSION_KEY) === "1"; } catch {}
  if (open) unlock();
}
boot();

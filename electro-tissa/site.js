/* ELECTRO TISSA — متجر بسيط: منتجات في ملف واحد، وسلة، وطلب عبر واتساب
   لتغيير المنتجات، بدّل القائمة أدناه (PRODUCTS) فقط. لا يوجد خادم ولا قاعدة بيانات. */

const STORE_CONFIG = {
  storeName: "ELECTRO TISSA",
  storeSubtitle: "هواتف · كابلات · شواحن · إكسسوارات",
  phoneDisplay: "0662 841 113",
  whatsappNumber: "212662841113",
  currency: "د.م",
  freeOver: 300
};

/* ---------- المنتجات (بدّلها بما تريد) ---------- */
const PRODUCTS = [
  {
    id: "n105",
    name: "نوكيا 105",
    category: "الهواتف",
    price: 199,
    min_qty: 34,
    old_price: 249,
    stock: 58,
    image_url: "images/nokia-105-560.jpg",
    description: "<p>هاتف نوكيا 105 بشاشة ملونة، وبطارية تدوم أيامًا، ولوحة مفاتيح كبيرة تسهّل الكتابة.</p><ul><li>شاشة ملونة 1.8 بوصة</li><li>بطارية تدوم طويلًا</li><li>مصباح (فنار) وراديو FM</li></ul>"
  },
  {
    id: "n1202",
    name: "نوكيا 1202",
    category: "الهواتف",
    price: 179,
    min_qty: 47,
    old_price: null,
    stock: 72,
    image_url: "images/nokia-1202-560.jpg",
    description: "<p>نوكيا 1202 بسيط وسهل، بشاشة واضحة وصوت عالٍ. مناسب للاستعمال اليومي أو كهاتف ثانٍ.</p>"
  },
  {
    id: "n1280",
    name: "نوكيا 1280",
    category: "الهواتف",
    price: 249,
    min_qty: 41,
    old_price: 279,
    stock: 66,
    image_url: "images/nokia-1280-560.jpg",
    description: "<p>نوكيا 1280 خفيف في الجيب، بلوحة مفاتيح كبيرة وشاشة ملونة. بطارية تدوم طويلًا.</p>"
  },
  {
    id: "itel",
    name: "itel it2163",
    category: "الهواتف",
    price: 189,
    min_qty: 38,
    old_price: null,
    stock: 55,
    image_url: "images/itel-it2163-560.jpg",
    description: "<p>itel it2163 براديو FM بلا سماعات وبطارية 1000mAh. هاتف عملي بثمن معقول.</p>"
  },
  {
    id: "cable-lightning",
    name: "كابل USB-C إلى Lightning",
    category: "الكابلات",
    price: 79,
    min_qty: 50,
    old_price: 99,
    stock: 84,
    image_url: "images/cable-lightning-560.jpg",
    description: "<p>كابل متين للشحن ونقل البيانات، يعمل مع الآيفون والأجهزة ذات منفذ Lightning.</p>"
  },
  {
    id: "cable-usbc",
    name: "كابل USB-C إلى USB-C",
    category: "الكابلات",
    price: 79,
    min_qty: 31,
    old_price: null,
    stock: 49,
    image_url: "images/cable-usbc-560.jpg",
    description: "<p>كابل USB-C إلى USB-C للشحن السريع ونقل الملفات. طول مناسب للاستعمال اليومي.</p>"
  },
  {
    id: "charger-25w",
    name: "شاحن USB-C 25 واط",
    category: "الشواحن",
    price: 149,
    min_qty: 43,
    old_price: null,
    stock: 70,
    image_url: "images/charger-25w-560.jpg",
    description: "<p>شاحن 25 واط بمنفذ USB-C، يشحن الهاتف بسرعة ويبقى باردًا. صالح للهواتف والأجهزة الصغيرة.</p>"
  },
  {
    id: "watch-z16",
    name: "ساعة Z16 Pro الذكية",
    category: "الإكسسوارات",
    price: 299,
    min_qty: 36,
    old_price: 349,
    stock: 52,
    image_url: "images/watch-z16pro-560.jpg",
    description: "<p>ساعة Z16 Pro الذكية: إشعارات، وقياس النبض والخطوات، وبطارية تدوم. تأتي مع شاحن.</p>"
  }
];

const FALLBACK_IMG = "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="#0a1530"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#60a5fa" font-family="sans-serif" font-size="22">ELECTRO TISSA</text></svg>`);

let cart = {};
let activeCategory = "الكل";
let searchQuery = "";
let lastOrderWaMsg = "";
let pendingWaOrder = null;

/* ---------- أدوات ---------- */
const $ = (id) => document.getElementById(id);
function escapeHtml(s) { return String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;"); }
function stripHtml(h) { const t = document.createElement("div"); t.innerHTML = h || ""; return (t.textContent || t.innerText || "").trim(); }
function money(n) { return `${n} ${STORE_CONFIG.currency}`; }
function digits(s) { return String(s || "").replace(/\D/g, ""); }

function readLS(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; } }
function writeLS(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }

function minQty(p) { const m = Number(p && p.min_qty); return Number.isFinite(m) && m > 0 ? Math.floor(m) : 1; }

function getStockInfo(p) {
  if (p.stock === null || p.stock === undefined || p.stock === "") return { tracked:false, count:null, out:false };
  const count = Math.max(0, Number(p.stock) || 0);
  return { tracked:true, count, out:count <= 0 };
}

const ICO = {
  box: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8l-9-5-9 5v8l9 5 9-5z"/><path d="m3.3 7.3 8.7 4.7 8.7-4.7"/><path d="M12 21v-9"/></svg>',
  warn: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2.5 20h19L12 3z"/><path d="M12 9v5"/><path d="M12 17.2v.2"/></svg>',
  check: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  x: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  trash: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>'
};

function renderStockBadgeHtml(p) {
  const s = getStockInfo(p);
  if (s.out) return `<span class="stock-tag out">${ICO.x} غير متوفر حالياً</span>`;
  if (s.tracked) {
    const label = s.count <= 2 ? `${ICO.warn} كمية محدودة — يتبقى ${escapeHtml(s.count)}` : `${ICO.box} يتبقى ${escapeHtml(s.count)} في المخزون`;
    return `<span class="stock-tag ${s.count <= 3 ? 'low' : 'ok'}">${label}</span>`;
  }
  return `<span class="stock-tag ok">${ICO.check} متوفر</span>`;
}

/* ---------- السلة ---------- */
function loadCart() {
  const saved = readLS("et2-cart", {});
  if (saved && typeof saved === "object") {
    Object.keys(saved).forEach(k => {
      const q = Number(saved[k]) || 0;
      const prod = PRODUCTS.find(p => p.id === k);
      if (q > 0 && prod) cart[k] = Math.max(q, minQty(prod));
    });
  }
}
function saveCart() { writeLS("et2-cart", cart); }

/* ---------- العرض ---------- */
function renderCategories() {
  const cats = ["الكل", ...new Set(PRODUCTS.map(p => p.category).filter(Boolean))];
  $("categoriesBar").innerHTML = cats.map(c =>
    `<button class="cat-pill ${c === activeCategory ? 'active' : ''}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`
  ).join("");
}

function renderProducts() {
  const grid = $("productsGrid");
  const q = searchQuery.trim().toLowerCase();
  const filtered = PRODUCTS.filter(p =>
    (activeCategory === "الكل" || p.category === activeCategory) &&
    (!q || p.name.toLowerCase().includes(q) || stripHtml(p.description).toLowerCase().includes(q) || (p.category || "").toLowerCase().includes(q))
  );
  if (!filtered.length) {
    grid.innerHTML = `<div class="empty-state">لم نجد منتجًا بهذا الاسم.<br>جرّب كلمة أخرى أو غيّر القسم.</div>`;
    return;
  }
  grid.innerHTML = filtered.map(p => {
    const qty = cart[p.id] || 0;
    const step = minQty(p);
    const hasDisc = p.old_price && Number(p.old_price) > Number(p.price);
    const s = getStockInfo(p);
    const maxR = s.tracked && qty >= s.count;
    return `
      <div class="card ${s.out ? 'is-out' : ''}" data-prod-id="${escapeHtml(p.id)}">
        <div>
          <div class="card-img-wrap" data-open-modal="1">
            ${s.out ? `<span class="soldout-badge">نفذت الكمية</span>` : ""}
            <img src="${escapeHtml(p.image_url || FALLBACK_IMG)}" alt="${escapeHtml(p.name)}" loading="lazy" width="560" height="560" onerror="this.src='${FALLBACK_IMG}'">
          </div>
          <div class="card-body" data-open-modal="1">
            <div class="card-title">${escapeHtml(p.name)}</div>
            <div class="price-row">
              <span class="price-now">${escapeHtml(p.price)} ${escapeHtml(STORE_CONFIG.currency)}</span>
              ${hasDisc ? `<span class="price-old">${escapeHtml(p.old_price)} ${escapeHtml(STORE_CONFIG.currency)}</span><span class="discount-badge">عرض</span>` : ""}
            </div>
            <div class="card-tags">${renderStockBadgeHtml(p)}<span class="min-tag">حد أدنى ${escapeHtml(step)} قطعة</span></div>
          </div>
        </div>
        <div class="card-actions">
          ${s.out ? `<div class="out-btn">غير متوفر حالياً</div>` : `
            <button class="wa-direct-btn" data-wa-single="1" title="طلب سريع على واتساب" aria-label="طلب سريع على واتساب"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.438-.531.078-1.219.109-1.969-.125-.469-.156-1.063-.344-1.813-.672-3.172-1.375-5.234-4.578-5.391-4.781-.156-.203-1.281-1.703-1.281-3.25s.813-2.313 1.094-2.625c.281-.313.625-.391.828-.391.203 0 .422.016.609.016.188 0 .453-.078.703.531.266.641.891 2.188.969 2.344.078.156.125.344.031.547-.094.203-.156.344-.313.516-.156.172-.328.391-.469.531-.156.156-.328.328-.141.656.188.328.844 1.391 1.813 2.25 1.25 1.109 2.297 1.453 2.625 1.609.328.156.516.141.703-.078.188-.219.813-.953 1.031-1.281.219-.328.438-.266.734-.156.297.109 1.891.891 2.219 1.047.328.156.547.234.625.375.078.141.078.813-.172 1.516z"/></svg></button>
            <div class="stepper">
              <button class="step-btn step-minus" data-delta="-1" ${qty <= step ? 'disabled' : ''} aria-label="نقص">−</button>
              <span class="step-qty">${escapeHtml(qty)}</span>
              <button class="step-btn step-plus" data-delta="1" ${maxR ? 'disabled' : ''} aria-label="زيد">+</button>
            </div>
          `}
        </div>
      </div>`;
  }).join("");
}

function updateQty(id, d) {
  const p = PRODUCTS.find(i => i.id === id); if (!p) return;
  const s = getStockInfo(p); if (s.out) return;
  const step = minQty(p);
  const cur = cart[id] || 0;
  let n = (d > 0 && cur === 0) ? step : cur + d;
  if (n > 0 && n < step) n = step;
  if (s.tracked && n > s.count) { alert(`أقصى كمية متوفرة هي ${s.count}`); return; }
  if (n <= 0) delete cart[id]; else cart[id] = n;
  saveCart(); renderProducts(); updateCartUI();
}

function cartTotals() {
  let q = 0, t = 0;
  for (const [id, qty] of Object.entries(cart)) {
    const p = PRODUCTS.find(x => x.id === id);
    if (p) { q += qty; t += Number(p.price) * qty; }
  }
  return { q, t };
}

function updateCartUI() {
  const { q, t } = cartTotals();
  $("cartCountText").textContent = `${q} ${q === 1 ? 'منتج' : 'منتجات'}`;
  $("cartTotalText").textContent = money(t);
  $("cartBar").classList.toggle("visible", q > 0);
  const badge = $("headerCartBadge"), btn = $("headerCartBtn");
  if (badge) badge.textContent = q > 0 ? String(q) : "";
  if (btn) btn.classList.toggle("has-items", q > 0);
  if ($("cartModal")?.classList.contains("open")) renderCartModal();
}

function renderCartModal() {
  const listEl = $("cartItemsList"), actionsEl = $("cartModalActions");
  const entries = Object.entries(cart).filter(([id, qty]) => qty > 0 && PRODUCTS.some(p => p.id === id));
  if (!entries.length) {
    listEl.innerHTML = `<div style="text-align:center;padding:18px 8px;color:var(--muted);">سلة الطلبات فارغة.</div>`;
    actionsEl.style.display = "none";
    ["cartSubtotalText","cartDeliveryText","cartGrandText"].forEach(k => { const el = $(k); if (el) el.textContent = "—"; });
    return;
  }
  actionsEl.style.display = "block";
  let total = 0;
  const rows = entries.map(([id, qty]) => {
    const p = PRODUCTS.find(i => i.id === id);
    const s = getStockInfo(p);
    const step = minQty(p);
    const maxR = s.tracked && qty >= s.count;
    const sub = Number(p.price) * qty;
    total += sub;
    return `
      <div class="cart-item-row" data-cart-id="${escapeHtml(p.id)}">
        <div class="cart-item-meta">
          <div class="cart-item-title">${escapeHtml(p.name)}</div>
          <div class="cart-item-sub">${escapeHtml(p.price)} ${escapeHtml(STORE_CONFIG.currency)} × ${escapeHtml(qty)} = <strong>${escapeHtml(sub)} ${escapeHtml(STORE_CONFIG.currency)}</strong></div>
          <div class="cart-item-min">حد أدنى ${escapeHtml(step)} قطعة</div>
        </div>
        <div class="cart-item-controls">
          <button type="button" class="step-btn step-minus" data-cart-delta="-1" ${qty <= step ? 'disabled' : ''} aria-label="نقص">−</button>
          <span class="step-qty">${escapeHtml(qty)}</span>
          <button type="button" class="step-btn step-plus" data-cart-delta="1" ${maxR ? 'disabled' : ''} aria-label="زيد">+</button>
          <button type="button" class="cart-remove-btn" data-cart-remove="1" aria-label="حذف">${ICO.trash}</button>
        </div>
      </div>`;
  }).join("");
  listEl.innerHTML = rows;
  const subEl = $("cartSubtotalText"), delEl = $("cartDeliveryText"), grandEl = $("cartGrandText");
  if (subEl) subEl.textContent = money(total);
  if (delEl) delEl.textContent = total >= STORE_CONFIG.freeOver ? "مجاني" : "يُؤكَّد عبر واتساب";
  if (grandEl) grandEl.textContent = money(total);
}

function openCartModal() { renderCartModal(); openModal("cartModal"); }
function removeCartItem(id) { delete cart[id]; saveCart(); renderProducts(); updateCartUI(); }
function clearEntireCart() { cart = {}; saveCart(); renderProducts(); updateCartUI(); renderCartModal(); }

/* ---------- واتساب ---------- */
function openWhatsApp(msg) {
  const num = STORE_CONFIG.whatsappNumber.replace(/\D/g, "");
  window.open(`https://wa.me/${num}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
}

function deliveryLine(subtotal) {
  return subtotal >= STORE_CONFIG.freeOver
    ? `مجاني (بني ملال والضواحي)`
    : `يُؤكَّد عبر واتساب`;
}

function buildOrderMessage({ name, phone, city, address, note, code }) {
  let subtotal = 0;
  const lines = [];
  for (const [id, qty] of Object.entries(cart)) {
    const p = PRODUCTS.find(i => i.id === id); if (!p) continue;
    const sub = Number(p.price) * qty;
    subtotal += sub;
    lines.push(`• ${p.name} × ${qty} = ${sub} ${STORE_CONFIG.currency}`);
  }
  const msg = [
    "🛒 *طلب جديد من موقع ELECTRO TISSA*",
    "",
    ...lines,
    "",
    `*المجموع الفرعي:* ${subtotal} ${STORE_CONFIG.currency}`,
    `*التوصيل:* ${deliveryLine(subtotal)}`,
    `*المجموع:* ${subtotal} ${STORE_CONFIG.currency}`,
    "",
    `👤 الاسم: ${name}`,
    `📞 الهاتف: ${phone}`,
    city ? `🏙️ المدينة: ${city}` : "",
    address ? `📍 العنوان: ${address}` : "",
    note ? `📝 ملاحظة: ${note}` : "",
    "",
    `رقم الطلب: ${code}`,
    "— الطلب وصل من الموقع (نموذج تجريبي)"
  ].filter(l => l !== "").join("\n");
  return { msg, subtotal };
}

/* ---------- طلب منتج واحد (المودال السريع) ---------- */
function orderSingleOnWhatsApp(id, customQty) {
  const p = PRODUCTS.find(i => i.id === id);
  if (!p || getStockInfo(p).out) return;
  const qty = customQty || cart[id] || minQty(p);
  pendingWaOrder = { product: p, qty };
  $("waQuickSummary").innerHTML = `<div class="order-summary-item"><span>${escapeHtml(p.name)} × ${escapeHtml(qty)}</span><strong>${escapeHtml(Number(p.price) * qty)} ${escapeHtml(STORE_CONFIG.currency)}</strong></div>`;
  $("waQuickName").value = readLS("et2-customer", {}).name || ($("custName")?.value || "").trim();
  $("waQuickPhone").value = ($("custPhone")?.value || "").trim();
  $("waQuickCity").value = ($("custCity")?.value || "").trim();
  $("waQuickAddress").value = ($("custAddress")?.value || "").trim();
  openModal("waQuickModal");
}

function sendQuickOrder() {
  if (!pendingWaOrder) return;
  const { product: p, qty } = pendingWaOrder;
  const name = $("waQuickName").value.trim();
  const phone = $("waQuickPhone").value.trim();
  const city = $("waQuickCity").value.trim();
  const address = $("waQuickAddress").value.trim();
  if (!name) return alert("يُرجى كتابة الاسم الكامل");
  if (digits(phone).length < 8) return alert("يُرجى كتابة رقم هاتف صحيح");
  if (!city) return alert("يُرجى كتابة المدينة");
  if (!address) return alert("يُرجى كتابة العنوان (الحي / المنطقة)");

  writeLS("et2-customer", { name, phone, city, address });
  const total = Number(p.price) * qty;
  const msg = [
    "🛒 *طلب سريع من موقع ELECTRO TISSA*",
    "",
    `• ${p.name} × ${qty} = ${total} ${STORE_CONFIG.currency}`,
    "",
    `*المجموع:* ${total} ${STORE_CONFIG.currency}`,
    `*التوصيل:* ${deliveryLine(total)}`,
    "",
    `👤 الاسم: ${name}`,
    `📞 الهاتف: ${phone}`,
    `🏙️ المدينة: ${city}`,
    `📍 العنوان: ${address}`,
    "",
    "— الطلب وصل من الموقع (نموذج تجريبي)"
  ].join("\n");
  closeModal("waQuickModal");
  openWhatsApp(msg);
}

/* ---------- مشاركة المنتج ---------- */
function getProductShareUrl(p) {
  const url = new URL(window.location.href);
  url.searchParams.set("product", String(p.id));
  return url.toString();
}
async function shareProduct(p) {
  const shareUrl = getProductShareUrl(p);
  const shareText = `اطّلع على هذا المنتج في ${STORE_CONFIG.storeName}: ${p.name}`;
  if (navigator.share) {
    try { await navigator.share({ title: p.name, text: shareText, url: shareUrl }); return; }
    catch (err) { if (err && err.name === "AbortError") return; }
  }
  openWhatsApp(`السلام عليكم، اطّلع على هذا المنتج في ${STORE_CONFIG.storeName}:\n*${p.name}*\n${shareUrl}`);
}

function openSharedProductFromUrl() {
  try {
    const targetId = new URLSearchParams(window.location.search).get("product");
    if (!targetId) return;
    const found = PRODUCTS.find(item => String(item.id) === String(targetId));
    if (found) openProductModal(found.id);
  } catch {}
}

/* ---------- مودال المنتج ---------- */
function openProductModal(id) {
  const p = PRODUCTS.find(i => i.id === id); if (!p) return;
  const s = getStockInfo(p);
  $("pmTitle").textContent = p.name;

  const imgEl = $("pmImage");
  imgEl.src = p.image_url || FALLBACK_IMG;
  imgEl.alt = p.name;
  imgEl.onerror = () => { imgEl.src = FALLBACK_IMG; };
  $("pmThumbsRow").style.display = "none";

  $("pmPrice").textContent = money(p.price);
  $("pmOldPrice").textContent = (p.old_price && Number(p.old_price) > Number(p.price)) ? money(p.old_price) : "";
  $("pmStock").innerHTML = renderStockBadgeHtml(p) + `<span class="min-tag">حد أدنى ${escapeHtml(minQty(p))} قطعة</span>`;
  const safe = p.description || "";
  $("pmDesc").innerHTML = safe.trim() ? safe : "<p>منتج متوفر للطلب الآن.</p>";

  const addBtn = $("pmAddCartBtn"), qtyBox = $("pmQtyBox"), qtyValEl = $("pmQtyVal"), subEl = $("pmSubtotal"), minusBtn = $("pmQtyMinus"), plusBtn = $("pmQtyPlus");
  const step = minQty(p);
  let modalQty = Math.max(step, cart[id] || step);
  if (s.tracked && modalQty > s.count) modalQty = s.count;
  if (modalQty < step) modalQty = step;

  const syncModalQty = () => {
    qtyValEl.textContent = String(modalQty);
    subEl.textContent = money(Number(p.price) * modalQty);
    minusBtn.disabled = modalQty <= step;
    plusBtn.disabled = s.tracked && modalQty >= s.count;
  };

  $("pmShareBtn").onclick = () => shareProduct(p);

  if (s.out) {
    qtyBox.style.display = "none";
    addBtn.disabled = true; addBtn.textContent = "غير متوفر حالياً"; addBtn.onclick = null;
  } else {
    qtyBox.style.display = "flex";
    syncModalQty();
    minusBtn.onclick = () => { if (modalQty > step) { modalQty -= 1; syncModalQty(); } };
    plusBtn.onclick = () => { if (!s.tracked || modalQty < s.count) { modalQty += 1; syncModalQty(); } };
    addBtn.disabled = false; addBtn.textContent = "اطلب الآن";
    addBtn.onclick = () => {
      cart[id] = modalQty;
      saveCart(); renderProducts(); updateCartUI();
      closeModal("productModal");
      openCheckout();
    };
  }
  $("pmScrollBody").scrollTop = 0;
  openModal("productModal");
}

/* ---------- الطلب ---------- */
function openCheckout() {
  let total = 0, html = "";
  for (const [id, qty] of Object.entries(cart)) {
    const p = PRODUCTS.find(i => i.id === id); if (!p) continue;
    const sub = Number(p.price) * qty; total += sub;
    html += `<div class="order-summary-item"><span>${escapeHtml(p.name)} × ${escapeHtml(qty)}</span><strong>${escapeHtml(sub)} ${escapeHtml(STORE_CONFIG.currency)}</strong></div>`;
  }
  html += `<div class="order-summary-item" style="margin-top:6px;font-size:15px;"><strong>المجموع الكلي</strong><strong>${escapeHtml(total)} ${escapeHtml(STORE_CONFIG.currency)}</strong></div>`;
  html += `<div class="order-summary-item"><span>التوصيل</span><strong>${escapeHtml(deliveryLine(total))}</strong></div>`;
  $("orderSummaryList").innerHTML = html;

  const saved = readLS("et2-customer", {});
  if (saved.name) $("custName").value = saved.name;
  if (saved.phone) $("custPhone").value = saved.phone;
  if (saved.city) $("custCity").value = saved.city;
  if (saved.address) $("custAddress").value = saved.address;

  $("checkoutFormStep").style.display = "block";
  $("checkoutSuccessStep").style.display = "none";
  openModal("checkoutModal");
}

function nextOrderCode() {
  const year = new Date().getFullYear();
  const n = Number(readLS("et2-counter", 0)) + 1;
  writeLS("et2-counter", n);
  return `ET-${year}-${String(n).padStart(4, "0")}`;
}

function saveOrderLocally(order) {
  const list = readLS("et2-orders", []);
  const arr = Array.isArray(list) ? list : [];
  const filtered = arr.filter(o => o.code !== order.code);
  filtered.unshift(order);
  writeLS("et2-orders", filtered.slice(0, 8));
}

function submitOrder() {
  const name = $("custName").value.trim();
  const phone = $("custPhone").value.trim();
  const city = $("custCity").value.trim();
  const address = $("custAddress").value.trim();
  const note = $("custNote").value.trim();
  if (!name) return alert("يُرجى كتابة الاسم الكامل");
  if (digits(phone).length < 8) return alert("يُرجى كتابة رقم هاتف صحيح");
  if (!city) return alert("يُرجى كتابة المدينة");
  if (!address) return alert("يُرجى كتابة العنوان (الحي / المنطقة)");
  if (!Object.keys(cart).length) return alert("سلة الطلبات فارغة");

  const code = nextOrderCode();
  const { msg, subtotal } = buildOrderMessage({ name, phone, city, address, note, code });
  const items = Object.entries(cart).map(([id, qty]) => {
    const p = PRODUCTS.find(i => i.id === id);
    return { name: p.name, qty, price: Number(p.price), subtotal: Number(p.price) * qty };
  });

  writeLS("et2-customer", { name, phone, city, address });
  saveOrderLocally({ code, phone, name, city, address, items, total: subtotal, ts: Date.now() });

  lastOrderWaMsg = msg;
  $("confirmedOrderCode").textContent = code;
  $("checkoutFormStep").style.display = "none";
  $("checkoutSuccessStep").style.display = "block";
  openWhatsApp(msg);

  cart = {};
  saveCart(); renderProducts(); updateCartUI();
}

/* ---------- تتبع الطلب (محلي، بلا سيرفر) ---------- */
function openTrackModal() {
  const chipsEl = $("savedOrderChips");
  $("trackResultBox").innerHTML = "";
  const list = readLS("et2-orders", []);
  const arr = Array.isArray(list) ? list : [];
  chipsEl.innerHTML = arr.map((o, idx) => `<button type="button" class="saved-chip" data-chip-idx="${idx}">${escapeHtml(o.code)}</button>`).join("");
  if (arr.length) {
    $("trackCode").value = arr[0].code;
    $("trackPhone").value = arr[0].phone;
  }
  openModal("trackModal");
}

function runTrackOrder() {
  const code = $("trackCode").value.trim().toUpperCase();
  const phone = digits($("trackPhone").value);
  const box = $("trackResultBox");
  if (!code || !phone) { box.innerHTML = `<p style="color:#ef4444;margin-top:10px;font-size:13px;">يُرجى كتابة رقم الطلب ورقم الهاتف.</p>`; return; }

  const list = readLS("et2-orders", []);
  const order = (Array.isArray(list) ? list : []).find(o => String(o.code).toUpperCase() === code && digits(o.phone).slice(-8) === phone.slice(-8));

  if (!order) {
    box.innerHTML = `<div class="track-result" style="text-align:center;color:var(--muted);">لم نجد طلبًا بهذا الرقم والهاتف على هذا الجهاز.<br><span style="font-size:12px;">إذا طلبت من هاتف آخر، أرسل لنا رقم الطلب عبر واتساب وسنبحث عنه.</span><div style="margin-top:10px;"><button type="button" class="send-wa-btn" id="trackWaBtn">استفسر عن الطلب عبر واتساب</button></div></div>`;
    const b = $("trackWaBtn");
    if (b) b.onclick = () => openWhatsApp(`السلام عليكم، أرغب في الاستفسار عن الطلب رقم *${code}* من موقع ELECTRO TISSA.`);
    return;
  }

  const dt = order.ts ? new Date(order.ts).toLocaleString("ar-MA", { dateStyle:"short", timeStyle:"short" }) : "";
  const items = Array.isArray(order.items) ? order.items : [];
  box.innerHTML = `
    <div class="track-result">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><strong style="direction:ltr;color:var(--blue-electric);">${escapeHtml(order.code)}</strong><span style="font-size:11px;color:var(--muted);">${escapeHtml(dt)}</span></div>
      <div style="font-size:13px;margin-top:4px;">${escapeHtml(order.name)}${order.city ? ` • ${escapeHtml(order.city)}` : ""}</div>
      <div class="track-steps">
        <div class="t-step active">أُرسِل عبر واتساب</div>
        <div class="t-step">قيد التوصيل</div>
        <div class="t-step">تم الاستلام</div>
      </div>
      <div class="order-summary-list" style="margin-bottom:0;">
        ${items.map(i => `<div class="order-summary-item"><span>${escapeHtml(i.name)} × ${escapeHtml(i.qty)}</span><strong>${escapeHtml(i.subtotal)} ${escapeHtml(STORE_CONFIG.currency)}</strong></div>`).join("")}
        <div class="order-summary-item" style="margin-top:4px;"><strong>المجموع</strong><strong>${escapeHtml(order.total)} ${escapeHtml(STORE_CONFIG.currency)}</strong></div>
      </div>
      <div style="margin-top:10px;"><button type="button" class="send-wa-btn" id="trackWaBtn">تابع الطلب عبر واتساب</button></div>
      <p class="pm-desc-note">في هذا النموذج لا يوجد خادم، وتظهر الحالة «أُرسِل عبر واتساب» فقط. المتجر هو من يؤكد التوصيل عبر واتساب.</p>
    </div>`;
  const b = $("trackWaBtn");
  if (b) b.onclick = () => openWhatsApp(`السلام عليكم، أرغب في تتبع الطلب رقم *${order.code}* من موقع ELECTRO TISSA.`);
}

/* ---------- المودالات ---------- */
function syncBodyScrollLock() {
  const anyOpen = Boolean(document.querySelector(".modal-backdrop.open"));
  document.body.style.overflow = anyOpen ? "hidden" : "";
}
const BAR_HIDDEN_MODALS = ["cartModal", "checkoutModal", "waQuickModal", "trackModal"];
function openModal(id) {
  $(id).classList.add("open");
  document.body.classList.toggle("bar-hidden", BAR_HIDDEN_MODALS.includes(id));
  syncBodyScrollLock();
}
function closeModal(id) {
  $(id).classList.remove("open");
  if (!document.querySelector(".modal-backdrop.open")) document.body.classList.remove("bar-hidden");
  syncBodyScrollLock();
}

/* ---------- التشغيل ---------- */
function init() {
  document.title = `${STORE_CONFIG.storeName} — ${STORE_CONFIG.storeSubtitle}`;
  $("storeTitle").textContent = STORE_CONFIG.storeName;
  $("storeSubtitle").textContent = STORE_CONFIG.storeSubtitle;
  $("headerPhoneText").textContent = STORE_CONFIG.phoneDisplay;
  $("headerPhoneLink").href = `tel:${digits(STORE_CONFIG.phoneDisplay)}`;
  $("footerYear").textContent = new Date().getFullYear();

  loadCart();
  renderCategories();
  renderProducts();
  updateCartUI();
  openSharedProductFromUrl();

  $("categoriesBar").addEventListener("click", e => {
    const btn = e.target.closest(".cat-pill"); if (!btn) return;
    activeCategory = btn.dataset.cat;
    renderCategories(); renderProducts();
  });

  $("productsGrid").addEventListener("click", e => {
    const card = e.target.closest(".card");
    const id = card?.dataset.prodId; if (!id) return;
    if (e.target.closest("[data-open-modal]")) return openProductModal(id);
    if (e.target.closest("[data-wa-single]")) return orderSingleOnWhatsApp(id);
    const stepBtn = e.target.closest(".step-btn");
    if (stepBtn) return updateQty(id, Number(stepBtn.dataset.delta));
  });

  const searchInputEl = $("searchInput"), clearSearchBtnEl = $("clearSearchBtn");
  const syncClear = () => clearSearchBtnEl.classList.toggle("visible", Boolean(searchInputEl.value.trim()));
  searchInputEl.addEventListener("input", e => { searchQuery = e.target.value; syncClear(); renderProducts(); });
  clearSearchBtnEl.addEventListener("click", () => { searchInputEl.value = ""; searchQuery = ""; syncClear(); renderProducts(); searchInputEl.focus(); });

  $("singleViewBtn").addEventListener("click", () => {
    $("productsGrid").classList.add("single-col");
    $("singleViewBtn").classList.add("active"); $("gridViewBtn").classList.remove("active");
  });
  $("gridViewBtn").addEventListener("click", () => {
    $("productsGrid").classList.remove("single-col");
    $("gridViewBtn").classList.add("active"); $("singleViewBtn").classList.remove("active");
  });

  $("contactWaBtn").addEventListener("click", () => openWhatsApp("السلام عليكم، أرغب في الاستفسار عن منتج من ELECTRO TISSA."));
  $("headerCartBtn").addEventListener("click", openCartModal);
  $("openCheckoutBtn").addEventListener("click", () => { if (!Object.keys(cart).length) return; openCartModal(); });
  $("cartProceedCheckoutBtn").addEventListener("click", () => { closeModal("cartModal"); openCheckout(); });
  $("clearEntireCartBtn").addEventListener("click", clearEntireCart);

  $("cartItemsList").addEventListener("click", e => {
    const row = e.target.closest(".cart-item-row");
    const id = row?.dataset.cartId; if (!id) return;
    if (e.target.closest("[data-cart-remove]")) return removeCartItem(id);
    const stepBtn = e.target.closest("[data-cart-delta]");
    if (stepBtn) return updateQty(id, Number(stepBtn.dataset.cartDelta));
  });

  $("submitOrderBtn").addEventListener("click", submitOrder);
  $("sendCopyWaBtn").addEventListener("click", () => { if (lastOrderWaMsg) openWhatsApp(lastOrderWaMsg); });
  $("waQuickSendBtn").addEventListener("click", sendQuickOrder);
  $("openTrackBtn").addEventListener("click", openTrackModal);
  $("doTrackBtn").addEventListener("click", runTrackOrder);

  $("savedOrderChips").addEventListener("click", e => {
    const chip = e.target.closest(".saved-chip"); if (!chip) return;
    const list = readLS("et2-orders", []);
    const item = (Array.isArray(list) ? list : [])[Number(chip.dataset.chipIdx)];
    if (!item) return;
    $("trackCode").value = item.code;
    $("trackPhone").value = item.phone;
    runTrackOrder();
  });

  document.querySelectorAll(".modal-backdrop").forEach(el => {
    el.addEventListener("click", e => { if (e.target === el) { el.classList.remove("open"); syncBodyScrollLock(); } });
  });
  document.querySelectorAll("[data-close]").forEach(btn => {
    btn.addEventListener("click", () => closeModal(btn.dataset.close));
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal-backdrop.open").forEach(el => el.classList.remove("open"));
      syncBodyScrollLock();
    }
  });
}

document.addEventListener("DOMContentLoaded", init);

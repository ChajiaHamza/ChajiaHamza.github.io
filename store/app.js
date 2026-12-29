/* ============================================================
   تكنو ستور — store #2 · app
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
  boxParcel: '<path d="M12 3.4 20.2 7.7v8.6L12 20.6 3.8 16.3V7.7z"/><path d="M3.8 7.7 12 12l8.2-4.3M12 12v8.6"/><path d="M7.9 5.6 16.1 9.9v3.1"/>',
  truckGo: '<path d="M10 6.6h9.5v7.8H10z" stroke-width="2.1"/><path d="M10 9.6H7L4.7 12.4v2h5.3z" stroke-width="2.1"/><circle cx="16.2" cy="16.4" r="1.6" stroke-width="2.1"/><circle cx="7.9" cy="16.4" r="1.6" stroke-width="2.1"/><path class="sp sp1" d="M21 8.5h2"/><path class="sp sp2" d="M20.6 11.3h2.4"/><path class="sp sp3" d="M21 14.1h1.9"/>',
  whatsapp: '<path d="M20 11.7a8 8 0 0 1-11.9 7L4 20l1.3-4A8 8 0 1 1 20 11.7Z"/><path d="M9.2 8.6c-.5.6-.4 1.7.4 2.8.8 1.1 2 1.9 2.8 1.9.8 0 1.2-.6 1.3-1l-1.6-.8-.7.6c-.5-.3-1.2-1-1.5-1.5l.6-.7-.7-1.6c-.4 0-.5 0-.6.3Z"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
  cable: '<path d="M6 3v5a2 2 0 0 0 2 2h1v11"/><path d="M18 21v-5a2 2 0 0 0-2-2h-1"/><path d="M4.5 3h3M16.5 21h3"/>',
  charger: '<path d="M9 3v4M15 3v4"/><path d="M6 7h12v3a6 6 0 0 1-12 0V7Z"/><path d="M12 16v5"/>',
  heart: '<path d="M12 20s-7-4.4-7-9.3A4 4 0 0 1 12 8a4 4 0 0 1 7 2.7C19 15.6 12 20 12 20Z"/>',
  watch: '<circle cx="12" cy="12" r="5"/><path d="M9.5 7 9 3h6l-.5 4M9.5 17 9 21h6l-.5-4"/><path d="M12 10v2.5l1.5 1"/>',
  download: '<path d="M12 4v10.5"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M5 20h14"/>'
};

/* ---------------- config ---------------- */
const CONFIG = {
  name: "تكنو ستور",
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
const ADMIN_KEY = "ts-products";
const CODES_KEY = "ts-codes";        /* discount codes, written by the admin */
const DISC_KEY = "ts-discount";      /* the code this customer applied */
const BUNDLES_KEY = "ts-bundles";    /* two-product offers, written by the admin */
const BUNDLE_KEY = "ts-bundle";      /* the bundle this customer took */
const SETTINGS_KEY = "ts-settings";  /* free-shipping threshold, written by the admin */
let PRODUCTS = [];
let CATS = ["الكل"];

/* ---------------- helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;");
const money = n => `${n} ${CONFIG.currency}`;
const digits = s => String(s || "").replace(/\D/g, "");
const DIR_ICONS = { arrow: 1, chevron: 1 };
const ico = (name, cls = "") => `<svg class="${cls}${DIR_ICONS[name] ? " ico-dir" : ""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
const byId = id => PRODUCTS.find(p => p.id === id);
const PLACEHOLDER_IMG = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 560"><rect width="560" height="560" fill="#1F242A"/><g fill="none" stroke="#8E959D" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"><path d="M305 150 205 322h82l-22 118 120-192h-88z"/></g></svg>');
const imgUrl = p => !p.img ? PLACEHOLDER_IMG : (/^(https?:|data:|blob:)/i.test(p.img) ? p.img : CONFIG.img + p.img);

function readLS(k, fb){ try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fb; } catch { return fb; } }
function writeLS(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }

/* Store settings come from the admin panel. A missing key means the demo
   default; 0 switches the free-shipping bar off. */
const SHIP_FREE_DEFAULT = 15000;
const IDENT_DEFAULTS = { name: "تكنو ستور", city: "بني ملال", wa: "212635070498" };
function readSettings(){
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

/* the owner can rename the store and change the number that receives
   orders from the admin panel; the page follows on the next load */
function applyIdentity(){
  const st = readSettings();
  CONFIG.name = st.name;
  CONFIG.wa = st.wa;
  const local = st.wa.replace(/^212/, "0");
  CONFIG.phoneDisplay = local.replace(/^(\d{4})(\d{3})(\d{3})$/, "$1 $2 $3");
  $$("[data-brand-name]").forEach(el => { el.textContent = st.name; });
  $$("[data-brand-city]").forEach(el => { el.textContent = st.city; });
  $$("[data-brand-city-full]").forEach(el => { el.textContent = st.city + "، المغرب"; });
  document.title = st.name + " — هواتف وإكسسوارات في " + st.city;
}
/* the owner can pause orders from the panel; browsing stays open */
function storeClosed(){ return readSettings().closed === true; }
function closedNotice(){
  return `<div class="shop-closed" role="status">
    <span class="sc-ico" aria-hidden="true">${ico("info")}</span>
    <div>
      <b>المتجر مغلق مؤقتًا</b>
      <p>الطلبات متوقفة الآن. يمكنك تصفّح المنتجات والأسعار، ويعود الطلب عندما يفتح المتجر أبوابه من جديد.</p>
    </div>
  </div>`;
}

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
    specs: Array.isArray(p.specs) ? p.specs.map(String) : [],
    tiers: Array.isArray(p.tiers)
      ? p.tiers.map(t => ({ min: Math.round(Number(t && t.min) || 0), price: Math.round(Number(t && t.price) || 0) }))
          .filter(t => t.min > 0 && t.price > 0).sort((a, b) => a.min - b.min)
      : [],
    tiersOff: p.tiersOff === true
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

/* the letter a product shows when it has no photo */
function phChar(p){
  const n = String((p && p.name) || "").trim();
  return n ? n[0] : "؟";
}

/* the letter behind a photo is only a fallback: the moment the photo is really
   there it takes the box, and a photo that fails leaves the letter showing
   instead of the browser's broken-image marker */
function photoBox(img){
  return img.closest ? img.closest(".card-media, .pv-stage, .cart-thumb, .wish-thumb") : null;
}
function photoSettled(img){
  const box = photoBox(img);
  if (box) box.classList.add("is-loaded");
}
document.addEventListener("load", function (e) {
  const t = e.target;
  if (t && t.tagName === "IMG" && t.hasAttribute("data-ph")) photoSettled(t);
}, true);
document.addEventListener("error", function (e) {
  const t = e.target;
  if (!t || t.tagName !== "IMG" || !t.hasAttribute("data-ph")) return;
  t.style.visibility = "hidden";
  const box = photoBox(t);
  if (box) box.classList.add("is-failed");
}, true);
/* a photo already decoded when it was inserted (from the cache) fires no load */
try {
  new MutationObserver(function (records) {
    records.forEach(function (r) {
      Array.prototype.forEach.call(r.addedNodes, function (n) {
        if (!n || n.nodeType !== 1) return;
        const imgs = n.matches && n.matches('img[data-ph]')
          ? [n]
          : (n.querySelectorAll ? n.querySelectorAll('img[data-ph]') : []);
        Array.prototype.forEach.call(imgs, function (img) {
          if (img.complete && img.naturalWidth > 0) photoSettled(img);
        });
      });
    });
  }).observe(document.documentElement, { childList: true, subtree: true });
} catch (e) {}

/* ---------------- wholesale price bands ----------------
   The admin sets the bands per product. A product with no bands of its own
   uses the default 30–49 / 50–99 / 100+ priced off its own price, and any
   product can switch the whole thing off. */
const TIER_MINS = [30, 50, 100];
const TIER_FACTORS = [0.8, 0.76, 0.72];
function tiersOf(p){
  if (!p || p.tiersOff) return null;
  let list = Array.isArray(p.tiers)
    ? p.tiers.map(t => ({ min: Math.max(1, Math.round(Number(t && t.min) || 0)), price: Math.round(Number(t && t.price) || 0) })).filter(t => t.price > 0)
    : [];
  if (!list.length){
    const base = Number(p.price) || 0;
    if (base <= 0) return null;
    list = TIER_MINS.map((m, i) => ({ min: m, price: Math.max(1, Math.round(base * TIER_FACTORS[i])) }));
  }
  return list.sort((a, b) => a.min - b.min);
}
function tierAt(p, q){
  const list = tiersOf(p);
  if (!list) return null;
  const n = Math.max(1, Math.round(Number(q) || 0));
  let idx = -1;
  list.forEach((t, i) => { if (n >= t.min) idx = i; });
  return { list, idx, price: idx < 0 ? p.price : list[idx].price };
}
function unitPrice(p, q){ const t = tierAt(p, q); return t ? t.price : (p ? p.price : 0); }
function lineTotal(p, q){ return unitPrice(p, q) * Math.max(0, Number(q) || 0); }
function bandLabel(list, i){
  const to = i + 1 < list.length ? list[i + 1].min - 1 : null;
  return to ? `${list[i].min}–${to}` : `${list[i].min}+`;
}
/* One price rule for the grid card and the related rail: the base price plus
   the next band as a hint while the product is not in the cart, and the band
   price with its running total once it is. */
function priceView(p, qty){
  const q = Math.max(0, Math.round(Number(qty) || 0));
  const old = p.old && p.old > p.price ? p.old : null;
  const list = tiersOf(p);
  if (!list) return { price: p.price, old, list: null, q, inCart: q > 0 };
  if (q > 0){
    const t2 = tierAt(p, q);
    return { price: t2.price, old, list, q, inCart: true,
      band: bandLabel(t2.list, Math.max(0, t2.idx)), total: t2.price * q };
  }
  const minIdx = Math.max(0, tierAt(p, p.min).idx);
  return { price: p.price, old, list, q, inCart: false, band: bandLabel(list, minIdx), next: list[minIdx + 1] };
}
/* the band line: full wording on the grid card, one short line in the rail */
function hintHtml(v, compact){
  if (!v.list) return "";
  if (v.inCart){
    return compact
      ? `<span class="tier-chip">${t("tier.whole.short", "جملة")} <span dir="ltr">${v.band}</span></span><b class="rel-tot">${money(v.total)}</b>`
      : `<span class="tier-chip">${t("tier.whole", "ثمن الجملة")} <span dir="ltr">${v.band}</span></span>` +
        `<span class="tier-total">${t("tier.total", "المجموع")} <b>${money(v.total)}</b></span>`;
  }
  return v.next
    ? `<span class="tier-chip is-hint">${t("tier.from", "من")} ${v.next.min} ${t("unit", "قطعة")}: ${money(v.next.price)}</span>`
    : `<span class="tier-chip">${t("tier.whole", "ثمن الجملة")} <span dir="ltr">${v.band}</span></span>`;
}
/* the compact band line under a card price */
function tierChipHtml(p, q){
  const t2 = tierAt(p, q);
  if (!t2) return "";
  const n = Math.max(1, Math.round(Number(q) || 0));
  const label = t2.idx < 0 ? t("tier.retail", "ثمن عادي") : bandLabel(t2.list, t2.idx);
  return `<span class="tier-chip">${t("tier.whole", "ثمن الجملة")} <span dir="ltr">${label}</span></span>` +
    `<span class="tier-total">${t("tier.total", "المجموع")} <b>${money(t2.price * n)}</b></span>`;
}
/* the full band table on the product page */
function tierTableHtml(p, q){
  const t2 = tierAt(p, q);
  if (!t2) return "";
  const n = Math.max(1, Math.round(Number(q) || 0));
  const rows = t2.list.map((b, i) => `<div class="tier-row${i === t2.idx ? " is-on" : ""}">
      <span class="tier-band"><i class="tier-dot"></i><span dir="ltr">${bandLabel(t2.list, i)}</span></span>
      <b>${money(b.price)}</b>
    </div>`).join("");
  return `<div class="tier-table">
    <h4>${ico("box")}<span>${t("tier.whole", "ثمن الجملة")}</span><i>${t("tier.hint", "ينخفض السعر مع الكمية")}</i></h4>
    <div class="tier-rows" data-lens-key="tiers">${rows}</div>
  </div>`;
}

/* ---------------- interface language (ar / fr) ----------------
   Only the interface is translated; the catalogue text stays as the
   merchant typed it, which is what a shop owner expects. */
const LANG_KEY = "ts-lang";
let lang = (readLS(LANG_KEY, "ar") === "fr") ? "fr" : "ar";
const FR = {
  "brand.sub": "Beni Mellal",
  "ann1": "Prix de démonstration", "ann2": "Commande via WhatsApp", "ann3": "Paiement à la livraison",
  "track": "Suivre ma commande", "cart": "Panier", "menu": "Menu",
  "eyebrow": "Téléphones et accessoires · Beni Mellal",
  "h1": "Tout pour votre téléphone,<br><em>au même endroit.</em>",
  "lead": "Nokia et itel, câbles, chargeurs et montres. Choisissez, ajoutez au panier et envoyez la commande sur WhatsApp — sans compte et sans paiement en ligne.",
  "cta1": "Acheter maintenant", "cta2": "Suivre ma commande",
  "fact1": "produits dans la démo", "fact2": "catégories", "fact3": "mode de commande",
  "steps.t": "Choisir les produits", "steps.d": "Ajoutez ce que vous voulez au panier. Chaque produit affiche sa quantité minimale.",
  "step2.t": "Vos informations", "step2.d": "Nom, téléphone, ville et adresse — pour que la boutique sache où livrer.",
  "step3.t": "Envoyer sur WhatsApp", "step3.d": "Un message avec toute la commande est créé, vous l'envoyez à la boutique.",
  "products": "Produits", "sort": "Trier", "search": "Rechercher… Nokia, câble, chargeur",
  "empty.t": "Aucun produit pour cette recherche.", "empty.d": "Essayez un autre mot ou une autre catégorie.",
  "empty.btn": "Voir tous les produits",
  "noProd.t": "Aucun produit en boutique pour le moment.", "noProd.d": "Les produits s'ajoutent depuis le panneau d'administration.",
  "noProd.btn": "Ouvrir l'administration",
  "band.t": "Une question sur un produit ?", "band.d": "Contactez la boutique sur WhatsApp. Cette page est une démonstration — la boutique confirme tout.",
  "band.btn": "Contacter sur WhatsApp",
  "ftr.home": "Accueil", "ftr.products": "Produits", "ftr.track": "Suivi",
  "ftr.note": "Prix de démonstration, la boutique les modifie librement. Les commandes passent par WhatsApp.",
  "ftr.copy": "Tous droits réservés", "ftr.admin": "Administration", "ftr.credit": "Modèle réalisé par",
  "sheet.menu": "Menu", "bar.cart": "Voir le panier", "bar.in": "dans le panier",
  "add": "Ajouter au panier", "out": "Épuisé", "min": "Minimum", "unit": "pcs",
  "cart.t": "Panier", "cart.empty": "Votre panier est vide.", "cart.empty.d": "Ajoutez un produit et il apparaîtra ici.",
  "cart.clear": "Vider le panier", "cart.sub": "Sous-total", "cart.deliv": "Livraison", "cart.deliv.v": "Confirmée sur WhatsApp",
  "cart.total": "Total", "cart.checkout": "Passer la commande", "cart.more": "Voir plus de produits",
  "cart.note": "La commande part sur WhatsApp ; la boutique confirme le prix et la livraison avant paiement. Aucun paiement en ligne.",
  "cart.confirm": "Confirmer la commande", "cart.hide": "Masquer le récapitulatif", "count.pieces": "pcs",
  "cart.step": "Étape suivante : nom, téléphone et adresse, puis l'envoi du message sur WhatsApp.",
  "disc": "Code promo", "disc.apply": "Appliquer",
  "co.t": "Finaliser la commande", "co.sub": "Une étape — les informations dont la boutique a besoin",
  "co.back": "Retour au panier", "co.info": "Informations de livraison",
  "co.info.d": "Tout part sur WhatsApp. Rien n'est stocké sur un serveur.",
  "co.name": "Nom complet", "co.phone": "Téléphone", "co.city": "Ville", "co.addr": "Adresse (quartier)",
  "co.note": "Remarque (facultatif)", "co.order": "Commande", "co.send": "Envoyer la commande sur WhatsApp",
  "co.send.d": "WhatsApp s'ouvre avec votre commande. Il ne reste qu'à l'envoyer.",
  "done.t": "Message prêt — envoyez-le sur WhatsApp",
  "done.d": "Nous avons créé un message avec votre commande et ouvert WhatsApp. La commande n'arrive qu'après avoir appuyé sur Envoyer.",
  "done.wa": "Rouvrir WhatsApp", "done.copy": "Copier le message", "done.more": "Voir d'autres produits",
  "wish": "Favoris", "wish.empty": "Aucun produit enregistré. Touchez le cœur d'un produit pour le garder ici.",
  "wish.add": "Ajouter au panier", "wish.remove": "Retirer des favoris",
  "rel": "Vous avez vu ?", "rel.all": "Tout voir",
  "tier.whole": "Prix de gros", "tier.whole.short": "Gros", "tier.from": "dès", "tier.total": "Total", "tier.retail": "Prix normal",
  "tier.pcs": "pcs", "tier.unit": "l'unité", "tier.hint": "Le prix unitaire baisse avec la quantité",
  "ship.left": "Encore", "ship.to": "pour la livraison gratuite", "ship.done": "Livraison gratuite atteinte",
  "ship.on": "Livraison gratuite", "bundle": "Offre duo", "bundle.add": "Ajouter l'offre au panier",
  "bundle.instead": "au lieu de", "bundle.save": "économie", "bundle.out": "Un des produits est indisponible.",
  "price": "Prix", "price.from": "de", "price.to": "à", "price.clear": "effacer",
  "price.min": "Min (DH)", "price.max": "Max (DH)", "apply": "Appliquer", "clearAll": "Effacer les filtres",
  "share.wa": "Partager sur WhatsApp", "search.clear": "Effacer la recherche",
  "filters.brand": "Marque", "filters.all": "Tout",
  "msg.quick": "*Commande rapide — ", "maxqty": "Quantité maximale disponible :", "removed": "Retiré du panier",
  "wish.added": "Ajouté aux favoris", "wish.removed": "Retiré des favoris",
  "disc.unknown": "Code inconnu", "disc.off": "Code désactivé", "disc.min": "Montant minimum pour ce code :",
  "promo": "Promo", "soldout": "Épuisé", "save": "Économisez", "perUnit": "l'unité",
  "inStock": "en stock", "quick": "Commande rapide sur WhatsApp", "share": "Partager le produit",
  "viewCart": "Voir le panier", "summary": "Récapitulatif", "afterSend": "Après l'envoi, suivez la commande avec le numéro",
  "demoNote": "Prix de démonstration. La boutique confirme le prix et la livraison sur WhatsApp avant l'envoi.",
  "menu.track": "Suivre la commande", "menu.wa": "WhatsApp de la boutique", "menu.note": "Prix de démonstration · Paiement à la livraison · Commande sur WhatsApp",
  "tr.title": "Suivi de la commande", "tr.code": "Numéro de commande", "tr.phone": "Téléphone de la commande", "tr.search": "Chercher la commande",
  "tr.intro": "Ce suivi lit les commandes enregistrées dans ce navigateur seulement : il fonctionne sur l'appareil et le navigateur qui ont créé la commande. Depuis un autre appareil, suivez la commande avec la boutique sur WhatsApp.",
  "tr.t1": "Message de commande créé sur cet appareil", "tr.t2a": "Message envoyé à la boutique sur WhatsApp", "tr.t2b": "Message pas encore envoyé — envoyez-le sur WhatsApp",
  "tr.t3": "La boutique confirme le prix et la livraison sur WhatsApp", "tr.t4": "Livraison",
  "tr.marked": "Message marqué comme envoyé. La boutique confirme la commande sur WhatsApp.",
  "tr.mark": "J'ai envoyé le message sur WhatsApp", "tr.markNote": "La commande n'arrive qu'après l'envoi du message.",
  "tr.local": "Cet état est enregistré dans ce navigateur seulement. La boutique suit la livraison sur WhatsApp.",
  "tr.follow": "Suivre sur WhatsApp", "tr.enter": "Entrez le numéro de commande et le téléphone.",
  "tr.none": "Aucune commande avec ce numéro et ce téléphone dans ce navigateur.", "tr.none.d": "Une commande créée sur un autre appareil n'apparaît pas ici. Suivez-la avec la boutique sur WhatsApp.",
  "tr.total": "Total", "tr.open": "Chercher", "tr.ask": "Bonjour, je souhaite des informations sur la commande ",
  "count.none": "Aucun produit", "count.one": "1 produit", "count.two": "2 produits", "count.many": "produits",
  "msg.title": "*Nouvelle commande — ", "msg.sub": "Sous-total : ", "msg.deliv": "Livraison : confirmée sur WhatsApp",
  "msg.code": "Code promo : ", "msg.disc": "Remise : − ", "msg.bundle": "Offre duo : − ", "msg.total": "Total : ",
  "msg.name": "Nom : ", "msg.phone": "Téléphone : ", "msg.city": "Ville : ", "msg.addr": "Adresse : ",
  "msg.note": "Remarque : ", "msg.code2": "N° de commande : ", "msg.foot": "— depuis le site (démonstration)"
};
function t(key, ar){ return lang === "fr" ? (FR[key] || ar) : ar; }
/* Categories are the merchant's own words, so the interface only translates
   the ones it knows and shows anything else exactly as typed. */
const CAT_FR = { "الهواتف": "Téléphones", "الكابلات": "Câbles", "الشواحن": "Chargeurs", "الإكسسوارات": "Accessoires" };
const catLabel = c => (lang === "fr" ? (CAT_FR[c] || c) : c);
function applyLang(){
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "fr" ? "ltr" : "rtl";
  const setText = (sel, text) => { const el = $(sel); if (el) el.textContent = text; };
  const setHtml = (sel, html) => { const el = $(sel); if (el) el.innerHTML = html; };
  const fr = lang === "fr";
  setText(".brand-txt i", readSettings().city);
  const ann = $$(".announce-in .announce-set:first-child span:not(.sep)");
  if (ann[0]) ann[0].textContent = fr ? FR.ann1 : "الطلب عبر واتساب المتجر";
  if (ann[1]) ann[1].textContent = fr ? FR.ann3 : "الدفع عند الاستلام";
  if (ann[2]) ann[2].textContent = fr ? "Garantie sur les produits" : "ضمان على المنتجات";
  if (ann[3]) ann[3].textContent = fr ? "Livraison dans toutes les villes" : "التوصيل لجميع المدن";
  $$(".announce-in .announce-set").forEach((set, i) => {
    if (i > 0){ set.innerHTML = $$(".announce-in .announce-set")[0].innerHTML; set.setAttribute("aria-hidden", "true"); }
  });
  $$(".announce-set").forEach((set, i) => { if (i > 0) set.setAttribute("aria-hidden", "true"); });
  setText("#trackBtn .lbl", fr ? FR.track : "تتبّع طلبك");
  setText(".hero .eyebrow", fr ? FR.eyebrow : "متجر هواتف وإكسسوارات · " + readSettings().city);
  setHtml(".hero h1", fr ? FR.h1 : "كل ما يحتاجه الهاتف،<br><em>في مكان واحد.</em>");
  setText(".hero .lead", fr ? FR.lead : "نوكيا و itel، كابلات، شواحن وساعات. اختر ما تريد، أضف إلى السلة، وأرسل الطلب مباشرة عبر واتساب المتجر — بدون تسجيل وبدون دفع إلكتروني.");
  setText("#heroShopBtn span", fr ? FR.cta1 : "تسوّق الآن");
  setText("#heroTrackBtn span:last-child", fr ? FR.cta2 : "تتبّع طلبك");
  const facts = $$(".facts li span");
  if (facts[0]) facts[0].textContent = fr ? FR.fact1 : "منتج في المتجر";
  if (facts[1]) facts[1].textContent = fr ? FR.fact2 : "أقسام";
  if (facts[2]) facts[2].textContent = fr ? FR.fact3 : "طريقة الطلب";
  const factVals = $$(".facts li b");
  if (factVals[2]) factVals[2].textContent = fr ? "WhatsApp" : "واتساب";
  const steps = $$(".steps li");
  const st = fr ? [["Choisir les produits", FR["steps.d"]], ["Vos informations", FR["step2.d"]], ["Envoyer sur WhatsApp", FR["step3.d"]]]
                : [["اختر المنتجات", "أضف ما تريد إلى السلة. لكل منتج حد أدنى للكمية مكتوب عليه."], ["أدخل المعلومات", "الاسم، الهاتف، المدينة والعنوان — حتى يعرف المتجر إلى أين يُرسل."], ["أرسل عبر واتساب", "تُنشأ رسالة تحتوي الطلب كاملًا، وتُرسلها إلى رقم المتجر."]];
  steps.forEach((li, i) => { const b = li.querySelector("b"), pEl = li.querySelector("p"); if (b && st[i]) b.textContent = st[i][0]; if (pEl && st[i]) pEl.textContent = st[i][1]; });
  setText(".shop-head h2", fr ? FR.products : "المنتجات");
  const q = $("#q"); if (q) q.placeholder = fr ? FR.search : "ابحث عن منتج… نوكيا، كابل، شاحن";
  const ge = $("#gridEmpty");
  if (ge){ const b = ge.querySelector("b"), pEl = ge.querySelector("p"), btn = ge.querySelector("button");
    if (b) b.textContent = fr ? FR["empty.t"] : "لم نجد أي منتج بهذا الوصف.";
    if (pEl) pEl.textContent = fr ? FR["empty.d"] : "جرّب كلمة أخرى، أو اطّلع على قسم آخر.";
    if (btn) btn.textContent = fr ? FR["empty.btn"] : "عرض كل المنتجات"; }
  const gn = $("#gridNoProducts");
  if (gn){ const b = gn.querySelector("b"), pEl = gn.querySelector("p"), btn = gn.querySelector("a");
    if (b) b.textContent = fr ? FR["noProd.t"] : "لا توجد منتجات في المتجر حاليًا.";
    if (pEl) pEl.textContent = fr ? FR["noProd.d"] : "تُضاف المنتجات من لوحة التحكم، وتظهر هنا مباشرة.";
    if (btn) btn.textContent = fr ? FR["noProd.btn"] : "فتح لوحة التحكم"; }
  setText(".band h2", fr ? FR["band.t"] : "هل لديك سؤال عن منتج؟");
  setText(".band p", fr ? FR["band.d"] : "تواصل مع المتجر مباشرة عبر واتساب. المتجر يؤكد السعر والتوصيل قبل الإرسال.");
  setText("#askWaBtn span:last-child", fr ? FR["band.btn"] : "تواصل عبر واتساب");
  const fl = $$(".ftr-links a, .ftr-links button");
  if (fl[0]) fl[0].textContent = fr ? FR["ftr.home"] : "الرئيسية";
  if (fl[1]) fl[1].textContent = fr ? FR["ftr.products"] : "المنتجات";
  if (fl[2]) fl[2].textContent = fr ? FR["ftr.track"] : "تتبّع الطلب";
  setText(".ftr-note p", fr ? FR["ftr.note"] : "الأسعار كما يعرضها المتجر، والطلبات تُرسل عبر واتساب.");
  setText(".ftr-note .copy", fr ? `© ${new Date().getFullYear()} تكنو ستور — ${FR["ftr.copy"]}` : `© ${new Date().getFullYear()} تكنو ستور — جميع الحقوق محفوظة`);
  const admLink = $('.ftr-note a[href="admin.html"]');
  if (admLink) admLink.textContent = fr ? FR["ftr.admin"] : "لوحة التحكم";
  const langBtn = $("#langBtn");
  if (langBtn){ langBtn.textContent = fr ? "AR" : "FR"; langBtn.setAttribute("aria-label", fr ? "التبديل إلى العربية" : "Passer en français"); }
  paintSortBtn();
  if (typeof renderCats === "function"){ renderCats(); renderBrands(); }
  if (typeof renderGrid === "function") renderGrid();
  syncCartBar();
  if (location.hash.startsWith("#/cart")) renderCart();
  if (location.hash.startsWith("#/checkout")) renderCheckoutSummary();
}

/* ---------------- state ---------------- */
let cart = {};
let state = { cat: "الكل", brand: "الكل", min: null, max: null, q: "", sort: "featured" };
const WISH_KEY = "ts-wish";

/* ---------------- wishlist ---------------- */
function readWish(){
  const raw = readLS(WISH_KEY, []);
  return Array.isArray(raw) ? raw.filter(id => byId(id)) : [];
}
function inWish(id){ return readWish().includes(id); }
function toggleWish(id){
  const list = readWish();
  const i = list.indexOf(id);
  if (i >= 0){ list.splice(i, 1); toast(t("wish.removed", "أُزيل من المفضلة")); }
  else { list.unshift(id); toast(t("wish.added", "أُضيف إلى المفضلة")); }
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
  const saved = readLS("ts-cart", {});
  if (saved && typeof saved === "object"){
    Object.entries(saved).forEach(([id, q]) => {
      const p = byId(id); const n = Number(q) || 0;
      if (p && !soldOut(p) && n > 0) cart[id] = Math.max(n, p.min);
    });
  }
}
function saveCart(){ writeLS("ts-cart", cart); }
const cartCount = () => Object.values(cart).reduce((a, b) => a + b, 0);
const cartTotal = () => Object.entries(cart).reduce((t, [id, q]) => t + lineTotal(byId(id), q), 0);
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
  const msg = d.state === "unknown" ? t("disc.unknown", "رمز غير معروف")
    : d.state === "off" ? t("disc.off", "الرمز موقوف حاليًا")
    : `${t("disc.min", "أدنى مجموع لهذا الرمز")} ${d.min} د.م`;
  return `<div class="s-row disc bad"><span>رمز ${esc(d.code)}</span><b>${esc(msg)}</b></div>`;
}

/* ---------------- toast ---------------- */
let toastT = null, barT = null;
function toast(msg){
  /* On a phone the cart bar is already at the foot of the screen: the
     confirmation goes inside it, in its own label, so no second layer can
     ever sit on a price, a total or a button. */
  const bar = $(".cart-bar");
  const cnt = bar && bar.querySelector(".cnt");
  if (cnt && bar.classList.contains("is-on") && window.matchMedia("(max-width:939px)").matches){
    const el = $("#toast");
    el.classList.remove("is-on");
    clearTimeout(toastT);
    cnt.textContent = msg;
    cnt.classList.add("is-flash");
    clearTimeout(barT);
    barT = setTimeout(function () {
      cnt.textContent = `${cartCount()} ${t("bar.in", "في السلة")}`;
      cnt.classList.remove("is-flash");
    }, 2200);
    return;
  }
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("is-on");
  document.body.classList.add("toast-on");
  clearTimeout(toastT);
  toastT = setTimeout(function () {
    el.classList.remove("is-on");
    document.body.classList.remove("toast-on");
  }, 2200);
}

/* ---------------- cart ops ---------------- */
function addToCart(id, qty){
  const p = byId(id); if (!p) return;
  if (storeClosed()){ toast("المتجر مغلق مؤقتًا — الطلبات متوقفة الآن."); return; }
  if (soldOut(p)){ toast("نفدت الكمية"); return; }
  const n = Math.max(Number(qty) || p.min, p.min);
  cart[id] = Math.min(n, p.stock);
  saveCart(); syncCart(); toast(`${p.name} — ${cart[id]} ${t("bar.in", "في السلة")}`);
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
  if (next > p.stock){ toast(`${t("maxqty", "أقصى كمية متوفرة هي")} ${p.stock}`); return; }
  cart[id] = next; saveCart(); syncCart();
}
function removeLine(id){ delete cart[id]; saveCart(); syncCart(); toast(t("removed", "أُزيل من السلة")); }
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
    const label = c === "الكل" ? t("filters.all", "الكل") : catLabel(c);
    return `<button type="button" class="cat" data-cat="${esc(c)}" aria-pressed="${state.cat === c}">${ico(icon)}<span>${esc(label)}</span></button>`;
  }).join("");
}

function renderBrands(){
  const box = $("#brands");
  if (!box) return;   /* the brand row was removed; categories carry the filter */
  const list = brandList();
  box.hidden = list.length < 2;
  box.innerHTML = ["الكل", ...list].map(b => `<button type="button" class="brand-chip${state.brand === b ? " is-on" : ""}" data-brand="${esc(b)}" aria-pressed="${state.brand === b}">${esc(b === "الكل" ? t("filters.all", "الكل") : b)}</button>`).join("");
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
  if (state.sort === "newest") list = [...list].reverse();
  return list;
}

function cardHtml(p){
  const qty = cart[p.id] || 0;
  const out = soldOut(p);
  const hasOff = p.old && p.old > p.price;
  const maxed = qty >= p.stock;
  const pv = priceView(p, qty);
  const control = out
    ? `<button class="add-btn" type="button" disabled>${t("out", "غير متوفر")}</button>`
    : qty > 0
      ? `<div class="stp" data-stp="${p.id}">
           <button type="button" data-step="-1" aria-label="تقليل الكمية" ${qty <= p.min ? "disabled" : ""}>${ico("minus")}</button>
           <span class="q" data-q>${qty}</span>
           <button type="button" data-step="1" aria-label="زيادة الكمية" ${maxed ? "disabled" : ""}>${ico("plus")}</button>
         </div>`
      : `<button class="add-btn" type="button" data-add="${p.id}">${ico("plus")}<span>${t("add", "أضف إلى السلة")}</span></button>`;
  return `
  <article class="card${out ? " is-out" : ""}" data-id="${p.id}">
    <button class="card-media" type="button" data-open="${p.id}" aria-label="عرض ${esc(p.name)}">
      <span class="ph-glyph" aria-hidden="true">${esc(phChar(p))}</span>
      <img src="${imgUrl(p)}" alt="${esc(p.name)}" width="560" height="560" loading="lazy" decoding="async" data-ph>
      ${out ? `<span class="badge out">${t("soldout", "نفدت الكمية")}</span>` : hasOff ? `<span class="badge">${t("promo", "عرض")}</span>` : ""}
    </button>
    <button class="wish-btn${inWish(p.id) ? " is-on" : ""}" type="button" data-wish="${p.id}" aria-pressed="${inWish(p.id)}" aria-label="حفظ ${esc(p.name)} في المفضلة">${ico("heart")}</button>
    <div class="card-body">
      <span class="card-cat">${esc(catLabel(p.cat))}</span>
      <button class="card-name" type="button" data-open="${p.id}">${esc(p.name)}</button>
      <span class="card-min">${ico("box")}<span>${t("min", "حد أدنى")} ${p.min} ${t("unit", "قطعة")}</span></span>
      <div class="card-price">
        ${pv.old ? `<span class="price-old">${money(pv.old)}</span>` : ""}
        <span class="price">${money(pv.price)}</span>
      </div>
      ${hintHtml(pv) ? `<div class="tier-strip">${hintHtml(pv)}</div>` : ""}
      <div class="card-foot">
        ${control}
        <button class="share-btn" type="button" data-share-wa="${p.id}" aria-label="${t("share", "شارك")} ${esc(p.name)}" title="${t("share", "شارك المنتج")}">${ico("whatsapp")}</button>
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
    ? t("count.none", "لا توجد منتجات")
    : (list.length === 1 ? t("count.one", "منتج واحد") : (list.length === 2 ? t("count.two", "منتجان") : `${list.length} ${t("count.many", "منتجات")}`));
  const noProducts = $("#gridNoProducts");
  if (noProducts) noProducts.hidden = total > 0;
  $("#gridEmpty").hidden = total === 0 || list.length > 0;
  wireImages(grid);
}

function wireImages(root){
  $$("img", root).forEach(img => {
    const done = () => { img.classList.add("is-ready"); const box = img.closest(".card-media"); if (box) box.classList.add("is-loaded"); };
    if (img.complete && img.naturalWidth) done();
    else img.addEventListener("load", done, { once:true });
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
  /* the product page prices off the quantity, so keep it in step */
  if (location.hash.startsWith("#/p/")){
    const id = location.hash.split("/")[2];
    if (byId(id) && !$("#view-product").hidden) renderProduct(id);
  }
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
  if (cnt) cnt.textContent = `${n} ${t("bar.in", "في السلة")}`;
  const tot = $(".cart-bar .sum b");
  if (tot) tot.textContent = money(cartPayable());
  const barBtn = $(".cart-bar > .btn");
  if (barBtn) barBtn.textContent = t("bar.cart", "عرض السلة");
}

function ensureCartBar(){
  if ($(".cart-bar")) return;
  const bar = document.createElement("div");
  bar.className = "cart-bar";
  bar.innerHTML = `<div class="sum"><span class="cnt"></span><b></b></div>
    <button class="btn btn-primary" type="button" data-go="#/cart">${t("bar.cart", "عرض السلة")}</button>`;
  bar.setAttribute("data-bar", "1");
  document.body.appendChild(bar);
}

/* ---------------- product view ---------------- */
function productUrl(id){
  return location.origin + location.pathname.replace(/index\.html$/, "") + "#/p/" + id;
}
function shareWa(id){
  const p = byId(id);
  if (!p) return;
  const msg = `${p.name} — ${money(unitPrice(p, p.min))}\n${productUrl(p.id)}\nمن متجر ${CONFIG.name}`;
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
      <div class="bundle-head"><span class="bundle-tag">${t("bundle", "عرض الحزمة")}</span><b>${money(b.price)}</b></div>
      <p class="bundle-desc">${esc(p.name)} + ${esc(other.name)} — ${t("bundle.instead", "بدل")} ${money(sum)}${saving ? ` · ${t("bundle.save", "توفير")} ${money(saving)}` : ""}</p>
      ${out ? `<p class="bundle-out">${t("bundle.out", "أحد المنتجين غير متوفر حاليًا.")}</p>`
        : `<button class="btn btn-primary btn-block" type="button" data-bundle-add="${esc(b.id)}">${ico("cart")}<span>${t("bundle.add", "أضف الحزمة إلى السلة")}</span></button>`}
    </section>`;
  }).join("");
}

function relatedHtml(p){
  const same = PRODUCTS.filter(x => x.cat === p.cat && x.id !== p.id);
  const list = (same.length ? same : PRODUCTS.filter(x => x.id !== p.id)).slice(0, 6);
  if (!list.length) return "";
  return `<section class="rel">
    <div class="rel-head">
      <h2 class="rel-t">${t("rel", "منتجات قد تعجبك")}</h2>
      <a class="rel-all" href="#/">${t("rel.all", "شوف كلشي")}${ico("chevron")}</a>
    </div>
    <div class="rel-rail">${list.map(x => {
      const rv = priceView(x, cart[x.id] || 0);
      return `
      <a class="rel-card" href="#/p/${x.id}">
        <span class="rel-media">
          <img src="${imgUrl(x)}" alt="" width="180" height="180" loading="lazy">
          ${soldOut(x) ? `<span class="badge out">${t("soldout", "نفدت الكمية")}</span>` : ""}
        </span>
        <span class="rel-name">${esc(x.name)}</span>
        <span class="rel-foot"><b>${money(rv.price)}</b>${rv.old ? `<s class="rel-old">${money(rv.old)}</s>` : ""}</span>
        ${hintHtml(rv, true) ? `<span class="rel-hint">${hintHtml(rv, true)}</span>` : ""}
      </a>`;}).join("")}</div>
  </section>`;
}

/* ---------------- product gallery ---------------- */
let galImgs = [], galIdx = 0;
function gallerySet(list){
  const same = list.length === galImgs.length && list.every((v, i) => v === galImgs[i]);
  const keep = same ? galIdx : 0;
  galImgs = list.slice();
  galIdx = keep;
}
function paintGallery(){
  if (!galImgs.length) return;
  const main = $("#pvMain");
  if (main) main.src = galImgs[galIdx];
  $$(".pv-thumb").forEach((b, i) => {
    const on = i === galIdx;
    b.classList.toggle("is-on", on);
    b.setAttribute("aria-current", on ? "true" : "false");
  });
  const c = $("#pvCount");
  if (c) c.textContent = `${galIdx + 1} / ${galImgs.length}`;
  const prev = $('[data-gal-step="-1"]'), next = $('[data-gal-step="1"]');
  if (prev) prev.disabled = galIdx === 0;
  if (next) next.disabled = galIdx >= galImgs.length - 1;
}
function setGallery(i){ if (!galImgs.length) return; galIdx = Math.min(galImgs.length - 1, Math.max(0, i)); paintGallery(); }
function stepGallery(d){ setGallery(galIdx + d); }

function renderProduct(id){
  const p = byId(id);
  const view = $("#view-product");
  if (!p){ location.hash = "#/"; return; }
  const qty = cart[p.id] || p.min;
  const hasOff = p.old && p.old > p.price;
  const out = soldOut(p);
  const unit = unitPrice(p, qty);
  const gallery = [imgUrl(p)].concat((p.imgs || []).filter(Boolean).map(src => /^(https?:|data:|blob:)/i.test(src) ? src : CONFIG.img + src));
  gallerySet(gallery);
  const oldTier = view.querySelector(".tier-rows");
  view.innerHTML = `
  <div class="wrap">
    <nav class="crumbs" aria-label="المسار">
      <a href="#/">${t("ftr.home", "الرئيسية")}</a>${ico("chevron")}
      <a href="#/" data-cat-link="${esc(p.cat)}">${esc(catLabel(p.cat))}</a>${ico("chevron")}
      <span>${esc(p.name)}</span>
    </nav>
    <div class="pv">
      <div class="pv-media${gallery.length > 1 ? " has-gal" : ""}">
        <div class="pv-stage">
          <span class="ph-glyph" aria-hidden="true">${esc(phChar(p))}</span>
          <img id="pvMain" src="${imgUrl(p)}" alt="${esc(p.name)}" width="560" height="560" data-ph>
          ${gallery.length > 1 ? `
            <span class="pv-count" id="pvCount" dir="ltr" aria-hidden="true">1 / ${gallery.length}</span>
            <button type="button" class="pv-nav prev" data-gal-step="-1" aria-label="${t("gal.prev", "الصورة السابقة")}">${ico("chevron")}</button>
            <button type="button" class="pv-nav next" data-gal-step="1" aria-label="${t("gal.next", "الصورة التالية")}">${ico("chevron")}</button>` : ""}
        </div>
        ${gallery.length > 1 ? `<div class="pv-thumbs" role="group" aria-label="${t("gal.thumbs", "صور المنتج")}" data-lens data-lens-active=".pv-thumb.is-on" data-lens-mag="1" data-lens-inset="-3,-3" data-lens-radius="14px">${gallery.map((g, i) => `<button type="button" class="pv-thumb${i === 0 ? " is-on" : ""}" data-gal="${i}" aria-label="${t("gal.photo", "صورة")} ${i + 1}"><img src="${g}" alt="" width="80" height="80"></button>`).join("")}</div>` : ""}
      </div>
      <div>
        <span class="pv-cat">${esc(catLabel(p.cat))}</span>
        <div class="pv-title-row">
          <h1>${esc(p.name)}</h1>
          <button class="wish-btn big${inWish(p.id) ? " is-on" : ""}" type="button" data-wish="${p.id}" aria-pressed="${inWish(p.id)}" aria-label="حفظ في المفضلة">${ico("heart")}</button>
        </div>
        <div class="pv-price">
          <span class="price">${money(unit)}</span>
          ${hasOff ? `<span class="price-old">${money(p.old)}</span><span class="save">${t("save", "توفير")} ${money(p.old - unit)}</span>` : ""}
        </div>
        ${tierTableHtml(p, qty)}
        <p class="pv-desc">${esc(p.desc || "")}</p>
        <ul class="pv-desc">${(p.specs || []).map(s => `<li>${esc(s)}</li>`).join("")}</ul>

        <div class="pv-buy">
          ${out ? `<button class="btn btn-ghost btn-block" disabled>${t("out", "غير متوفر حاليًا")}</button>` : `
          <div class="pv-qty">
            <div class="stp lg" data-stp="${p.id}">
              <button type="button" data-step="-1" aria-label="تقليل الكمية" ${qty <= p.min ? "disabled" : ""}>${ico("minus")}</button>
              <span class="q" data-q>${qty}</span>
              <button type="button" data-step="1" aria-label="زيادة الكمية" ${qty >= p.stock ? "disabled" : ""}>${ico("plus")}</button>
            </div>
            <span class="hint">${t("min", "حد أدنى")} ${p.min} ${t("unit", "قطعة")} · ${p.stock} ${t("inStock", "في المخزون")}</span>
          </div>
          ${tiersOf(p) ? `<div class="pv-total"><span>${t("tier.total", "المجموع")} · ${qty} ${t("unit", "قطعة")}</span><b>${money(unit * qty)}</b></div>` : ""}
          <button class="btn btn-primary btn-block" type="button" data-add="${p.id}">${ico("cart")}<span>${t("add", "أضف إلى السلة")}</span></button>
          <button class="btn btn-wa btn-block" type="button" data-wa-one="${p.id}">${ico("whatsapp")}<span>${t("quick", "طلب سريع عبر واتساب")}</span></button>`}
        </div>

        <div class="pv-note" style="margin-top:16px">${ico("info")}<span>${t("demoNote", "المتجر هو من يؤكد السعر والتوصيل عبر واتساب قبل الإرسال.")}</span></div>

        ${bundleHtml(p)}
        ${relatedHtml(p)}
        <div class="pv-links" style="margin-top:16px">
          <button class="link-btn" type="button" data-share="${p.id}">${ico("share")}<span>${t("share", "شارك المنتج")}</span></button>
          <a class="link-btn" href="#/cart">${ico("cart")}<span>${t("viewCart", "عرض السلة")}</span></a>
        </div>
      </div>
    </div>
  </div>`;
  const freshTier = view.querySelector(".tier-rows");
  if (oldTier && freshTier){
    Array.prototype.slice.call(oldTier.children).forEach(function (c){
      if (!c.classList.contains("lens")) c.remove();
    });
    Array.prototype.slice.call(freshTier.children).forEach(function (c){ oldTier.appendChild(c); });
    freshTier.replaceWith(oldTier);
  }
  view.hidden = false;
  paintGallery();
}

/* ---------------- cart view ---------------- */
function shipBarHtml(total){
  const free = readSettings().shipFree;
  if (!(free > 0)) return "";
  const left = Math.max(0, free - total);
  const pct = Math.min(100, Math.round((total / free) * 100));
  if (left === 0){
    return `<div class="ship-bar is-done">
      <div class="ship-row"><span>${ico("check")}${t("ship.done", "بلغت الشحن المجاني")}</span><b>${money(total)}</b></div>
      <div class="ship-track"><i style="width:100%"></i></div>
    </div>`;
  }
  return `<div class="ship-bar">
    <div class="ship-row"><span>${t("ship.left", "يتبقّى لك")} <b>${money(left)}</b> ${t("ship.to", "للوصول إلى الشحن المجاني")}</span><b>${pct}%</b></div>
    <div class="ship-track"><i style="width:${pct}%"></i></div>
  </div>`;
}

function renderCart(){
  const view = $("#view-cart");
  const lines = cartLines();
  if (storeClosed()){
    view.innerHTML = `<div class="wrap">
      <div class="page-head"><div><h1>${t("cart.t", "سلة الطلبات")}</h1><p class="sub">${t("cart.paused", "الطلبات متوقفة مؤقتًا")}</p></div></div>
      ${closedNotice()}
      <div style="margin-top:18px"><a class="btn btn-primary" href="#/">${ico("arrow")}<span>${t("products", "المنتجات")}</span></a></div>
    </div>`;
    return;
  }
  if (!lines.length){
    cartSummaryOpen = false;
    view.innerHTML = `
      <div class="wrap">
        <div class="page-head"><div><h1>${t("cart.t", "سلة الطلبات")}</h1><p class="sub">0</p></div></div>
        <div class="empty" style="margin-top:26px">
          ${ico("cart")}
          <b>${t("cart.empty", "سلة الطلبات فارغة حاليًا.")}</b>
          <p>${t("cart.empty.d", "أضف منتجًا وستجده هنا قبل إرسال الطلب.")}</p>
          <a class="btn btn-primary" href="#/">${ico("arrow")}<span>${t("products", "المنتجات")}</span></a>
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
        <button class="cart-thumb" type="button" data-open="${p.id}" aria-label="عرض ${esc(p.name)}"><span class="ph-glyph" aria-hidden="true">${esc(phChar(p))}</span><img src="${imgUrl(p)}" alt="" width="88" height="88" data-ph></button>
        <div class="cart-main">
          <button class="cart-name" type="button" data-open="${p.id}">${esc(p.name)}</button>
          <div class="cart-meta">${money(unitPrice(p, qty))} ${t("perUnit", "للوحدة")}${tiersOf(p) ? ` · ${t("tier.whole", "ثمن الجملة")} <span dir="ltr">${bandLabel(tierAt(p, qty).list, Math.max(0, tierAt(p, qty).idx))}</span>` : ""}</div>
          <span class="cart-min">${ico("box")}<span>${t("min", "حد أدنى")} ${p.min} ${t("unit", "قطعة")}</span></span>
          <div class="cart-side">
            <div class="stp" data-stp="${p.id}">
              <button type="button" data-step="-1" aria-label="تقليل الكمية" ${qty <= p.min ? "disabled" : ""}>${ico("minus")}</button>
              <span class="q" data-q>${qty}</span>
              <button type="button" data-step="1" aria-label="زيادة الكمية" ${qty >= p.stock ? "disabled" : ""}>${ico("plus")}</button>
            </div>
            <span class="cart-line">${money(lineTotal(p, qty))}</span>
          </div>
        </div>
        <div style="display:flex; align-items:center; justify-content:flex-end">
          <button class="cart-remove" type="button" data-remove="${p.id}" aria-label="إزالة ${esc(p.name)} من السلة">${ico("trash")}</button>
        </div>
      </div>`;
  }).join("");

  /* the summary stays shut until the customer asks for it: the cart shows the
     items and one button, nothing else. */
  const sumLines = lines.map(([id, qty]) => {
    const p = byId(id);
    return `<div class="sum-line">
      <span class="sum-name">${esc(p.name)}</span>
      <span class="sum-qty" dir="ltr">× ${qty}</span>
      <b>${money(lineTotal(p, qty))}</b>
    </div>`;
  }).join("");

  view.innerHTML = `
    <div class="wrap">
      <div class="page-head">
        <div><h1>${t("cart.t", "سلة الطلبات")}</h1><p class="sub">${cartCount()} ${t("count.pieces", "قطعة")}</p></div>
        <button class="link-btn" type="button" data-clear>${ico("trash")}<span>${t("cart.clear", "إفراغ السلة")}</span></button>
      </div>
      ${shipBarHtml(total)}
      <div class="cart-layout${cartSummaryOpen ? " has-summary" : ""}">
        <div class="cart-col">
          <div class="cart-list">${rows}</div>
          <div class="cart-cta">
            ${cartSummaryOpen
              ? `<button class="btn btn-ghost btn-block" type="button" data-summary-close>${ico("chevron")}<span>${t("cart.hide", "إخفاء الملخص")}</span></button>`
              : `<button class="btn btn-primary btn-block" type="button" data-summary-open>${ico("arrow")}<span>${t("cart.checkout", "إتمام الطلب")}</span></button>`}
          </div>
        </div>
        ${cartSummaryOpen ? `
        <aside class="summary cart-summary" aria-label="${t("summary", "ملخص الطلب")}">
          <h2>${t("summary", "ملخص الطلب")}</h2>
          <div class="sum-lines">${sumLines}</div>
          <div class="s-row"><span>${t("cart.sub", "المجموع الفرعي")}</span><b>${money(total)}</b></div>
          <div class="s-row"><span>${t("cart.deliv", "التوصيل")}</span><b>${t("cart.deliv.v", "يُؤكَّد عبر واتساب")}</b></div>
          ${discountLine()}
          ${bundleLine()}
          <div class="s-row total"><span>${t("cart.total", "المجموع")}</span><b>${money(payable)}</b></div>
          <div class="disc-box">
            <label for="discCode">${t("disc", "رمز الخصم")}</label>
            <div class="disc-row">
              <input id="discCode" dir="ltr" autocomplete="off" placeholder="TISSA10" value="${esc(appliedCode())}">
              <button type="button" id="discApply" class="btn btn-ghost btn-sm">${t("disc.apply", "تطبيق")}</button>
            </div>
            <p class="disc-msg" id="discMsg"></p>
          </div>
          <p class="cart-step">${t("cart.step", "الخطوة التالية: الاسم والهاتف والعنوان، ثم إرسال الرسالة في واتساب.")}</p>
          <a class="btn btn-primary btn-block" href="#/checkout">${ico("arrow")}<span>${t("cart.confirm", "تأكيد الطلب")}</span></a>
          <p class="note">${t("cart.note", "يُرسل الطلب عبر واتساب المتجر، ويؤكد المتجر السعر والتوصيل قبل الدفع. الدفع عند الاستلام.")}</p>
          <button class="link-btn" type="button" data-go="#/">${t("cart.more", "عرض المزيد من المنتجات")}</button>
        </aside>` : ""}
      </div>
    </div>`;
  view.hidden = false;
  wireImages(view);
}

/* open the summary, and bring it into view on a phone */
let cartSummaryOpen = false;
function focusCartSummary(){
  const el = $(".cart-summary");
  if (!el) return;
  setTimeout(() => {
    try { el.scrollIntoView({ behavior: "smooth", block: "center" }); }
    catch { el.scrollIntoView(); }
  }, 60);
}

/* ---------------- checkout ---------------- */
function renderCheckout(){
  const view = $("#view-checkout");
  const lines = cartLines();
  if (storeClosed()){
    view.innerHTML = `<div class="wrap">
      <div class="page-head"><div><h1>${t("co.t", "إتمام الطلب")}</h1><p class="sub">${t("cart.paused", "الطلبات متوقفة مؤقتًا")}</p></div></div>
      ${closedNotice()}
      <div style="margin-top:18px"><a class="btn btn-primary" href="#/">${ico("arrow")}<span>${t("products", "المنتجات")}</span></a></div>
    </div>`;
    return;
  }
  if (!lines.length){ location.hash = "#/cart"; return; }
  const saved = readLS("ts-customer", {});
  view.innerHTML = `
    <div class="wrap">
      <div class="page-head">
        <div><h1>${t("co.t", "إتمام الطلب")}</h1><p class="sub">${t("co.sub", "خطوة واحدة متبقية — المعلومات التي يحتاجها المتجر")}</p></div>
        <a class="link-btn" href="#/cart">${ico("chevron")}<span>${t("co.back", "العودة إلى السلة")}</span></a>
      </div>
      <div class="co">
        <form class="form-card" id="coForm" novalidate>
          <h2>${t("co.info", "معلومات التوصيل")}</h2>
          <p class="sub">${t("co.info.d", "كل شيء يُرسل عبر واتساب المتجر. لا نخزّن أي معلومة على أي خادم.")}</p>
          <div class="f-grid two">
            <div class="fld" data-f="name"><label for="fName">${t("co.name", "الاسم الكامل")} <span class="req">*</span></label><input id="fName" name="name" autocomplete="name" placeholder="مثال: حمزة شجيع"><span class="err">أدخل الاسم الكامل</span></div>
            <div class="fld" data-f="phone"><label for="fPhone">${t("co.phone", "رقم الهاتف")} <span class="req">*</span></label><input id="fPhone" name="phone" inputmode="tel" autocomplete="tel" placeholder="06XXXXXXXX" dir="ltr"><span class="err">أدخل رقم هاتف صحيحًا</span></div>
          </div>
          <div class="f-grid" style="margin-top:14px">
            <div class="fld" data-f="city"><label for="fCity">${t("co.city", "المدينة")} <span class="req">*</span></label><input id="fCity" name="city" autocomplete="address-level2" placeholder="بني ملال"><span class="err">أدخل المدينة</span></div>
            <div class="fld" data-f="addr"><label for="fAddr">${t("co.addr", "العنوان (الحي / المنطقة)")} <span class="req">*</span></label><input id="fAddr" name="addr" autocomplete="street-address" placeholder="الحي، الشارع، رقم المنزل"><span class="err">أدخل العنوان</span></div>
          </div>
          <div class="f-grid" style="margin-top:14px">
            <div class="fld"><label for="fNote">${t("co.note", "ملاحظة (اختياري)")}</label><textarea id="fNote" name="note" placeholder="أي شيء تريد قوله للمتجر"></textarea></div>
          </div>
        </form>

        <aside class="summary" aria-label="ملخص الطلب">
          <h2>${t("co.order", "الطلب")}</h2>
          <div class="items" id="coItems"></div>
          <div class="s-row"><span>${t("cart.sub", "المجموع الفرعي")}</span><b id="coSub"></b></div>
          <div class="s-row"><span>${t("cart.deliv", "التوصيل")}</span><b>${t("cart.deliv.v", "يُؤكَّد عبر واتساب")}</b></div>
          <div id="coDiscount"></div>
          <div class="s-row total"><span>${t("cart.total", "المجموع")}</span><b id="coTotal"></b></div>
          <button class="btn btn-primary btn-block" type="submit" form="coForm" id="coSubmit">${ico("whatsapp")}<span>${t("co.send", "أرسل الطلب عبر واتساب")}</span></button>
          <p class="note">${t("co.send.d", "سنفتح واتساب برسالة تحتوي طلبك. فقط أرسلها إلى المتجر.")}</p>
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
    return `<div class="co-item"><span>${esc(p.name)} × ${q}</span><b>${money(lineTotal(p, q))}</b></div>`;
  }).join("");
  const subT = cartTotal();
  const sub = $("#coSub"), tot = $("#coTotal");
  if (sub) sub.textContent = money(subT);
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
  const n = Number(readLS("ts-counter", 0)) + 1;
  writeLS("ts-counter", n);
  return `TS-${year}-${String(n).padStart(4, "0")}`;
}

function buildMessage(v, code){
  const fr = lang === "fr";
  const items = cartLines().map(([id, q]) => {
    const p = byId(id);
    return `• ${q} × ${p.name}`;
  });
  const d = discountInfo();
  const used = !!(d && d.state === "ok");
  const totalLines = used
    ? [
        fr ? `Total après réduction : ${cartPayable()} DH` : `المجموع بعد التخفيض: ${money(cartPayable())}`,
        fr ? `Code de réduction utilisé : "${d.code}"` : `تم استخدام كود التخفيض "${d.code}"`
      ]
    : [ fr ? `Total : ${cartPayable()} DH` : `المجموع: ${money(cartPayable())}` ];
  const codeLine = fr ? `N° de commande : ${code}` : `رقم الطلب: ${code}`;
  const who = [
    (fr ? "Nom : " : "الاسم: ") + v.name,
    (fr ? "Téléphone : " : "الهاتف: ") + v.phone,
    (fr ? "Ville : " : "المدينة: ") + v.city,
    (fr ? "Adresse : " : "العنوان: ") + v.addr
  ];
  const note = String(v.note || "").trim();
  if (note) who.push((fr ? "Note : " : "ملاحظة: ") + note);
  return [
    fr ? "Nouvelle commande depuis le site" : "طلب جديد من الموقع",
    "",
    ...items,
    "",
    ...totalLines,
    codeLine,
    "",
    ...who
  ].join("\n");
}

function waOpen(msg){
  window.open(`https://wa.me/${CONFIG.wa}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
}

function submitOrder(e){
  e.preventDefault();
  if (storeClosed()){ toast("المتجر مغلق مؤقتًا — لا تُقبل طلبات جديدة الآن."); return; }
  const v = validateCo();
  if (!v){ toast("يرجى إدخال المعلومات المطلوبة"); $(".fld.is-bad input")?.focus(); return; }
  const code = nextCode();
  const items = cartLines().map(([id, q]) => {
    const p = byId(id);
    return { id, name: p.name, qty: q, unit: unitPrice(p, q), subtotal: lineTotal(p, q) };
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
  const all = readLS("ts-orders", []);
  writeLS("ts-orders", [order, ...(Array.isArray(all) ? all : [])].slice(0, 200));
  writeLS("ts-customer", { name: v.name, phone: v.phone, city: v.city, addr: v.addr });
  lastOrder = order;
  clearCart();
  location.hash = "#/done";
  waOpen(msg);
}

function renderDone(){
  const view = $("#view-done");
  const o = lastOrder || (readLS("ts-orders", []) || [])[0];
  view.innerHTML = `
    <div class="done">
      <div class="done-ico">${ico("check")}</div>
      <h1>${t("done.t", "رسالة الطلب جاهزة — أرسلها في واتساب")}</h1>
      <p>${t("done.d", "أنشأنا رسالة تحتوي طلبك كاملًا وفتحنا واتساب. الطلب لا يصل إلى المتجر حتى تضغط «إرسال» في واتساب.")}</p>
      ${o ? `<div class="code-chip">${ico("copy")}<span>${esc(o.code)}</span></div>` : ""}
      <div class="done-actions">
        <button class="btn btn-wa" type="button" id="doneWa">${ico("whatsapp")}<span>${t("done.wa", "افتح واتساب مرة أخرى")}</span></button>
        <button class="btn btn-ghost" type="button" id="doneCopy">${ico("copy")}<span>${t("done.copy", "انسخ الرسالة")}</span></button>
        <a class="btn btn-ghost" href="#/">${ico("arrow")}<span>${t("done.more", "عرض منتجات أخرى")}</span></a>
      </div>
      ${o ? `<p class="note" style="margin-top:22px;font-size:11.5px;color:var(--ink-3)">${t("afterSend", "بعد الإرسال، تابع الطلب برقم")} <b class="ltr">${esc(o.code)}</b></p>` : ""}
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
  if (window.LensTabs) window.LensTabs.scan($("#sheetBody"));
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
  const items = CATS.map(c => {
    const on = state.cat === c;
    const label = c === "الكل" ? t("filters.all", "الكل") : catLabel(c);
    return `<button type="button" data-cat-menu="${esc(c)}"${on ? ' aria-current="true"' : ""}>${ico(c === "الكل" ? "box" : (CAT_ICONS[c] || "box"))}<span>${esc(label)}</span></button>`;
  }).join("");
  openSheet(t("sheet.menu", "القائمة"), `
    <div class="menu-lens lens-host" data-lens=".menu-list" data-lens-active='[aria-current="true"]' data-lens-inset="0,4" data-lens-mag="1.06">
    <div class="menu-list">
      <a href="#/">${ico("arrow")}<span>${t("ftr.home", "الرئيسية")}</span></a>
      ${items}
      <button type="button" data-open-wish>${ico("heart")}<span>${t("wish", "المفضلة")} · ${readWish().length}</span></button>
      <button type="button" data-open-track>${ico("parcel")}<span>${t("menu.track", "تتبّع الطلب")}</span></button>
      <button type="button" data-install>${ico("download")}<span>تنزيل التطبيق</span></button>
      <a href="https://wa.me/${CONFIG.wa}" target="_blank" rel="noopener noreferrer">${ico("whatsapp")}<span>${t("menu.wa", "واتساب المتجر")} · <span class="ltr">${CONFIG.phoneDisplay}</span></span></a>
    </div>
    </div>
    <p class="note" style="margin-top:16px;font-size:11.5px;color:var(--ink-3)">${t("menu.note", "الطلب عبر واتساب المتجر · الدفع عند الاستلام")}</p>`);
  $("#menuBtn")?.setAttribute("aria-expanded", "true");
}

function orderStage(o){
  const k = String(o && o.status || "new");
  if (k === "cancel") return "cancel";
  if (k === "done") return "done";
  if (k === "way") return "way";
  return "new";
}
function trackSteps(o){
  const st = orderStage(o);
  const reached = { new: 0, way: 1, done: 2, cancel: 0 }[st];
  const labels = [
    { label: "تم استلام طلبك", icon: "boxParcel" },
    { label: "طلبك في الطريق", icon: "truckGo" },
    { label: "تم توصيل الطلب", icon: "check" }
  ];
  return labels.map(({ label, icon }, i) => ({
    icon,
    label,
    state: st === "cancel" ? (i === 0 ? "is-cancelled" : "is-off") : (i < reached ? "is-done" : i === reached ? "is-now" : "is-next")
  }));
}

function trackOrderHtml(o){
  const dt = new Date(o.ts).toLocaleString("ar-MA", { dateStyle:"short", timeStyle:"short" });
  const sent = o.waSent === true;
  const st = orderStage(o);
  const steps = trackSteps(o);
  const waHref = `https://wa.me/${CONFIG.wa}?text=${encodeURIComponent("السلام عليكم، أرغب في متابعة الطلب رقم " + o.code)}`;
  const head = st === "cancel"
    ? `<p class="track-state is-cancel">${ico("alert")}<span>تم إلغاء الطلب</span></p>`
    : "";
  return `<div class="track-res">
    <div class="track-head"><b>${esc(o.code)}</b><span style="font-size:11px;color:var(--ink-3)">${esc(dt)}</span></div>
    <div style="font-size:12.5px;margin-top:4px">${esc(o.name)} · ${esc(o.city)}</div>
    ${head}
    <ol class="track-steps">
      ${steps.map(x => `<li class="ts ${x.state}"><span class="ts-ico">${ico(x.icon)}</span><span class="ts-lbl">${esc(x.label)}</span></li>`).join("")}
    </ol>
    <div class="track-items">
      ${o.items.map(i => `<div class="co-item"><span>${esc(i.name)} × ${i.qty}</span><b>${money(i.subtotal)}</b></div>`).join("")}
      <div class="co-item" style="border-top:1px solid var(--line);margin-top:6px;padding-top:8px"><span>${t("tr.total", "المجموع")}</span><b>${money(o.total)}</b></div>
    </div>
    ${sent
      ? `<p class="track-note" style="color:var(--ok)">${t("tr.marked", "سجّلت أن الرسالة أُرسلت. المتجر يؤكد الطلب والتوصيل عبر واتساب.")}</p>`
      : `<button class="btn btn-primary btn-block" type="button" style="margin-top:12px" data-mark-sent="${esc(o.code)}">${ico("check")}<span>${t("tr.mark", "أرسلتُ الرسالة في واتساب")}</span></button>
         <p class="track-note">${t("tr.markNote", "لا يصل الطلب إلى المتجر حتى ترسل الرسالة في واتساب.")}</p>`}
    <p class="track-note">${t("tr.local", "هذه الحالة محفوظة في هذا المتصفح وحده، وتتبع حالة الطلب التي يسجّلها المتجر على هذا الجهاز.")}</p>
    <a class="btn btn-wa btn-block" style="margin-top:12px" href="${waHref}" target="_blank" rel="noopener noreferrer">${ico("whatsapp")}<span>${t("tr.follow", "تابع عبر واتساب")}</span></a>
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
      <a class="wish-thumb" href="#/p/${p.id}"><span class="ph-glyph" aria-hidden="true">${esc(phChar(p))}</span><img src="${imgUrl(p)}" alt="" width="64" height="64" data-ph></a>
      <div class="wish-main">
        <a class="wish-name" href="#/p/${p.id}">${esc(p.name)}</a>
        <b>${money(unitPrice(p, p.min))}</b>
      </div>
      <div class="wish-acts">
        ${out ? `<span class="wish-out">نفدت الكمية</span>` : `<button type="button" class="btn btn-ghost btn-sm" data-wish-add="${p.id}">${t("wish.add", "أضف إلى السلة")}</button>`}
        <button type="button" class="wish-rm" data-wish-rm="${p.id}" aria-label="إزالة من المفضلة">${ico("trash")}</button>
      </div>
    </div>`;
  }).join("")}</div>`
  : `<p class="track-note" style="margin:0">${t("wish.empty", "لا توجد منتجات محفوظة بعد. اضغط القلب على أي منتج لحفظه هنا.")}</p>`;
  openSheet(t("wish", "المفضلة"), body, () => {
    $("#sheetBody").addEventListener("click", e => {
      const add = e.target.closest("[data-wish-add]");
      if (add){ addToCart(add.getAttribute("data-wish-add"), byId(add.getAttribute("data-wish-add")).min); closeSheet(); return; }
      const rm = e.target.closest("[data-wish-rm]");
      if (rm){ toggleWish(rm.getAttribute("data-wish-rm")); closeSheet(); openWish(); }
    });
  });
}

function openTrack(){
  const orders = readLS("ts-orders", []);
  const list = Array.isArray(orders) ? orders : [];
  const last = list[0];
  openSheet(t("tr.title", "تتبّع الطلب"), `
    <p class="track-note" style="margin:0 0 14px;font-size:11.5px;color:var(--ink-2)">${t("tr.intro", "هذا التتبّع يقرأ الطلبات المحفوظة في هذا المتصفح فقط، لذلك يعمل على نفس الجهاز ونفس المتصفح الذي أُنشئ فيه الطلب. من جهاز آخر، تابع الطلب مع المتجر عبر واتساب.")}</p>
    <form class="track-form" id="trackForm" novalidate>
      <div class="fld"><label for="tCode">${t("tr.code", "رقم الطلب")}</label><input id="tCode" placeholder="TS-2026-0001" value="${last ? esc(last.code) : ""}"></div>
      <div class="fld"><label for="tPhone">${t("tr.phone", "رقم الهاتف الذي طلبت به")}</label><input id="tPhone" inputmode="tel" placeholder="06XXXXXXXX" dir="ltr" value="${last ? esc(last.phone) : ""}"></div>
      <button class="btn btn-primary btn-block" type="submit">${ico("search")}<span>${t("tr.search", "ابحث عن الطلب")}</span></button>
    </form>
    <div id="trackOut"></div>`,
    () => {
      $("#trackForm").addEventListener("submit", e => {
        e.preventDefault();
        const code = $("#tCode").value.trim().toUpperCase();
        const ph = digits($("#tPhone").value).slice(-8);
        const out = $("#trackOut");
        if (!code || ph.length < 8){
          out.innerHTML = `<p class="note" style="color:var(--bad);margin-top:12px;font-size:12px">${t("tr.enter", "أدخل رقم الطلب ورقم الهاتف.")}</p>`;
          return;
        }
        const found = list.find(o => String(o.code).toUpperCase() === code && digits(o.phone).slice(-8) === ph);
        if (!found){
          out.innerHTML = `<div class="track-res">
            <p style="font-size:12.5px;color:var(--ink-2)">${t("tr.none", "لم نجد طلبًا بهذا الرقم والهاتف في هذا المتصفح.")}</p>
            <p class="track-note">${t("tr.none.d", "إن أنشأت الطلب من جهاز أو متصفح آخر فلن يظهر هنا. تابع الطلب مع المتجر عبر واتساب برقم الطلب.")}</p>
            <a class="btn btn-wa btn-block" style="margin-top:12px" href="https://wa.me/${CONFIG.wa}?text=${encodeURIComponent("السلام عليكم، أرغب في الاستفسار عن الطلب رقم " + code)}" target="_blank" rel="noopener noreferrer">${ico("whatsapp")}<span>${t("tr.follow", "تابع عبر واتساب")}</span></a>
          </div>`;
          return;
        }
        paintTrack(found);
      });
      $("#trackOut").addEventListener("click", e => {
        const btn = e.target.closest("[data-mark-sent]");
        if (!btn) return;
        const code = btn.getAttribute("data-mark-sent");
        const all = readLS("ts-orders", []);
        const arr = Array.isArray(all) ? all : [];
        const idx = arr.findIndex(o => String(o.code) === code);
        if (idx < 0) return;
        arr[idx] = Object.assign({}, arr[idx], { waSent: true, waSentAt: Date.now() });
        writeLS("ts-orders", arr);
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
/* ---------------- sort + price sheet ----------------
   One control for ordering and price: the sheet holds the four
   choices, the من / إلى fields, one تطبيق and a clear link. The
   button carries the chosen sort, and a lime dot marks an active
   price range so the filter is visible without opening it. */
const SORT_KEYS = ["featured", "price-asc", "price-desc", "newest"];
const SORT_LABELS = {
  ar: { featured: "المقترح", "price-asc": "الثمن من الأرخص", "price-desc": "الثمن من الأغلى", newest: "الأحدث" },
  fr: { featured: "Recommandé", "price-asc": "Prix croissant", "price-desc": "Prix décroissant", newest: "Nouveautés" }
};
const sortLabel = k => (SORT_LABELS[lang] || SORT_LABELS.ar)[k] || k;
const priceActive = () => state.min !== null || state.max !== null;

function paintSortBtn(){
  const lbl = $("#sortLabel"), dot = $("#sortDot");
  if (!lbl) return;
  lbl.textContent = state.sort === "featured" ? t("sort", "ترتيب") : sortLabel(state.sort);
  if (dot) dot.hidden = !priceActive();
}

function closeSortSheet(){
  const sheet = $("#sheet");
  closeSheet();
  sheet.classList.remove("sheet--bottom");
  $("#sortBtn")?.setAttribute("aria-expanded", "false");
}

function openSortSheet(){
  const sheet = $("#sheet");
  const btn = $("#sortBtn");
  sheet.classList.add("sheet--bottom");
  btn?.setAttribute("aria-expanded", "true");
  const rows = SORT_KEYS.map(k =>
    `<button type="button" class="opt" data-sort="${k}" aria-pressed="${state.sort === k}"><span>${esc(sortLabel(k))}</span>${ico("check")}</button>`).join("");
  openSheet(t("sort", "ترتيب"), `
    <div class="opt-lens lens-host" data-lens=".opt-list" data-lens-active='.opt[aria-pressed="true"]' data-lens-mag="1.06">
      <div class="opt-list">${rows}</div>
    </div>
    <div class="sheet-sep"></div>
    <div class="pf-fields">
      <div class="fld"><label for="mMin">${t("price.min", "من (د.م)")}</label><input id="mMin" type="number" inputmode="numeric" min="0" placeholder="0" value="${state.min === null ? "" : state.min}"></div>
      <div class="fld"><label for="mMax">${t("price.max", "إلى (د.م)")}</label><input id="mMax" type="number" inputmode="numeric" min="0" placeholder="500" value="${state.max === null ? "" : state.max}"></div>
    </div>
    <button class="btn btn-primary btn-block" type="button" id="mApply">${t("apply", "تطبيق")}</button>
    <button type="button" class="sheet-clear" id="mClear">${t("clearAll", "حيد الفلاتر")}</button>
  `, () => {
    setTimeout(() => { const c = document.querySelector(".sheet-head [data-close-sheet]"); if (c) c.focus({ preventScroll: true }); }, 40);
    $$("#sheetBody .opt").forEach(o => o.addEventListener("click", () => {
      $$("#sheetBody .opt").forEach(x => x.setAttribute("aria-pressed", x === o ? "true" : "false"));
      $("#sortSel").value = o.getAttribute("data-sort");
    }));
    $("#mApply").addEventListener("click", () => {
      const mn = $("#mMin").value.trim(), mx = $("#mMax").value.trim();
      const nMin = Number(mn), nMax = Number(mx);
      state.min = mn !== "" && Number.isFinite(nMin) ? nMin : null;
      state.max = mx !== "" && Number.isFinite(nMax) ? nMax : null;
      state.sort = $("#sortSel").value || "featured";
      closeSortSheet();
      renderGrid(); paintSortBtn();
    });
    $("#mClear").addEventListener("click", () => {
      state.min = null; state.max = null; state.sort = "featured";
      $("#sortSel").value = "featured";
      closeSortSheet();
      renderGrid(); paintSortBtn();
    });
  });
}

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
    if (t.closest("[data-summary-open]")){ cartSummaryOpen = true; renderCart(); focusCartSummary(); return; }
    if (t.closest("[data-summary-close]")){ cartSummaryOpen = false; renderCart(); return; }

    const go = t.closest("[data-go]");
    if (go){ location.hash = go.getAttribute("data-go"); return; }

    const waOne = t.closest("[data-wa-one]");
    if (waOne){
      const id = waOne.getAttribute("data-wa-one");
      const p = byId(id);
      const qEl = $(`[data-stp="${id}"] .q`);
      const q = qEl ? Number(qEl.textContent) : p.min;
      const msg = [
        t("msg.quick", "*طلب سريع من موقع ") + `${CONFIG.name}*`, "",
        `• ${p.name} × ${q} = ${money(lineTotal(p, q))}`, "",
        t("msg.total", "المجموع: ") + money(lineTotal(p, q)),
        t("msg.deliv", "التوصيل: يُؤكَّد عبر واتساب"), "",
        t("msg.foot", "— من موقع المتجر")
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
    if (gal){ setGallery(Number(gal.getAttribute("data-gal")) || 0); return; }
    const galStep = t.closest("[data-gal-step]");
    if (galStep){ stepGallery(Number(galStep.getAttribute("data-gal-step")) || 0); return; }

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
  /* swipe the product gallery */
  let gsx = null;
  document.addEventListener("touchstart", e => {
    const st = e.target && e.target.closest ? e.target.closest(".pv-stage") : null;
    gsx = st ? e.touches[0].clientX : null;
  }, { passive: true });
  document.addEventListener("touchend", e => {
    if (gsx === null) return;
    const dx = (e.changedTouches[0] ? e.changedTouches[0].clientX : gsx) - gsx;
    gsx = null;
    if (Math.abs(dx) < 40) return;
    const rtl = document.documentElement.dir === "rtl";
    stepGallery((rtl ? dx > 0 : dx < 0) ? 1 : -1);
  }, { passive: true });

  $("#langBtn").addEventListener("click", () => {
    lang = lang === "fr" ? "ar" : "fr";
    writeLS(LANG_KEY, lang);
    applyLang();
    route();
    toast(lang === "fr" ? "Interface en français" : "الواجهة بالعربية");
  });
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
    renderCats(); renderBrands(); renderGrid(); paintSortBtn();
  });

  const sortBtn = $("#sortBtn");
  if (sortBtn) sortBtn.addEventListener("click", openSortSheet);
  const brandsEl = $("#brands");
  if (brandsEl) brandsEl.addEventListener("click", e => {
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
function paintClosedBanner(){
  const host = document.querySelector("main") || document.body;
  if (!storeClosed()){ document.querySelectorAll(".shop-closed").forEach(n => n.remove()); return; }
  if (document.querySelector(".shop-closed")) return;
  const wrap = document.createElement("div");
  wrap.innerHTML = closedNotice();
  const first = host.firstElementChild;
  if (first) host.insertBefore(wrap.firstElementChild, first); else host.appendChild(wrap.firstElementChild);
}

function boot(){
  applyIdentity();
  paintClosedBanner();
  $("#year").textContent = String(new Date().getFullYear());
  paintIcons();
  loadCart();
  ensureCartBar();
  renderCats();
  renderBrands();
  renderGrid();
  applyLang();
  syncCart();
  syncFacts();
  route();
  wireEvents();
}
boot();

/* ---------------- install the store as an app ---------------- */
let storeInstall = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); storeInstall = e; });
function storeIsIos(){
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
function storeIsStandalone(){
  return window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
}
async function installStore(){
  if (storeIsStandalone()){ toast("التطبيق مثبَّت على هذا الجهاز بالفعل."); return; }
  if (storeInstall){
    try {
      storeInstall.prompt();
      const res = await storeInstall.userChoice.catch(() => ({ outcome: "dismissed" }));
      storeInstall = null;
      if (res && res.outcome === "accepted") toast("جارٍ تثبيت التطبيق…");
      return;
    } catch { storeInstall = null; }
  }
  if (storeIsIos()){
    openSheet("تنزيل التطبيق", `<div class="install-help">
      <p>في سفاري على الآيفون أو الآيباد:</p>
      <ol>
        <li>اضغط زر المشاركة (المربع الذي يخرج منه سهم).</li>
        <li>اختر <b>«إضافة إلى الشاشة الرئيسية»</b>.</li>
        <li>اضغط <b>«إضافة»</b>.</li>
      </ol>
      <p>يظهر المتجر بعدها كتطبيق مستقل على شاشتك.</p></div>`);
    return;
  }
  openSheet("تنزيل التطبيق", `<div class="install-help">
    <p>افتح قائمة المتصفح (⋮) ثم اختر:</p>
    <ol><li><b>«تثبيت التطبيق»</b> أو <b>«إضافة إلى الشاشة الرئيسية»</b>.</li><li>أكّد التثبيت.</li></ol>
    <p>يظهر المتجر بعدها كتطبيق مستقل على شاشتك.</p></div>`);
}
document.addEventListener("click", e => {
  if (e.target.closest("[data-install]")){ e.preventDefault(); installStore(); }
});

/* ============================================================
   ELECTRO TISSA — store #2 · admin, the product picker
   The native <select> a phone shows for a long product list is a bright
   system sheet with one huge line per row. This replaces it, for the three
   product lists in the panel, with a dark sheet that matches the admin:
   name first, price and stock smaller under it, a clear mark on the chosen
   row, a search field, and a height that does not fill the screen.

   The <select> stays in the page (hidden) and keeps the value, so every
   screen that reads it or listens to its "change" works unchanged.
   ============================================================ */

const PICK_SELECTS = ["saleProduct", "iProduct", "purProduct"];
let pickTarget = null;

function pickRows(sel){
  return Array.from(sel.options).map(o => {
    const raw = (o.textContent || "").trim();
    const at = raw.indexOf(" — ");
    return {
      value: o.value,
      name: at > -1 ? raw.slice(0, at).trim() : raw,
      meta: at > -1 ? raw.slice(at + 3).trim() : ""
    };
  });
}

function pickLabel(sel){
  const o = sel.options[sel.selectedIndex];
  if (!o) return "اختر منتجًا";
  const raw = (o.textContent || "").trim();
  const at = raw.indexOf(" — ");
  return at > -1 ? raw.slice(0, at).trim() : raw;
}

function pickSync(id){
  const sel = $(`#${id}`);
  if (!sel) return;
  const btn = $(`#${id}Btn`);
  if (!btn) return;
  const lbl = btn.querySelector(".pick-txt");
  if (lbl) lbl.textContent = pickLabel(sel);
  btn.classList.toggle("is-empty", !sel.value);
}

function pickRender(query){
  const sel = $(`#${pickTarget}`);
  const box = $("#pickList");
  if (!sel || !box) return;
  const q = (query || "").trim().toLowerCase();
  const rows = pickRows(sel).filter(r => !q || (r.name + " " + r.meta).toLowerCase().includes(q));
  if (!rows.length){
    box.innerHTML = `<p class="pick-none">لا يوجد منتج بهذا الاسم.</p>`;
    return;
  }
  box.innerHTML = rows.map(r => `
    <button type="button" class="pick-row${r.value === sel.value ? " is-on" : ""}" data-v="${esc(r.value)}" role="option" aria-selected="${r.value === sel.value}">
      <span class="pick-nm">${esc(r.name)}</span>
      ${r.meta ? `<span class="pick-mt">${esc(r.meta)}</span>` : ""}
      <span class="pick-ck" aria-hidden="true">${r.value === sel.value ? ico("check") : ""}</span>
    </button>`).join("");
  paintIcons(box);
}

function openPick(id){
  const sel = $(`#${id}`);
  if (!sel || !sel.options.length){
    toast("لا توجد منتجات بعد.");
    return;
  }
  pickTarget = id;
  const title = $("#pickTitle");
  if (title) title.textContent = id === "purProduct" ? "اختر منتجًا للشراء" : id === "iProduct" ? "اختر منتجًا للتقسيط" : "اختر منتجًا للبيع";
  const search = $("#pickSearch");
  if (search) search.value = "";
  pickRender("");
  $("#pickSheet").hidden = false;
  document.body.style.overflow = "hidden";
  setTimeout(() => { if (search && sel.options.length > 6) search.focus(); }, 80);
}

function closePick(){
  const sheet = $("#pickSheet");
  if (sheet) sheet.hidden = true;
  document.body.style.overflow = "";
  pickTarget = null;
}

function pickChoose(value){
  const sel = $(`#${pickTarget}`);
  if (!sel) return;
  sel.value = value;
  sel.dispatchEvent(new Event("change", { bubbles: true }));
  pickSync(pickTarget);
  closePick();
}

function pickEnhance(id){
  const sel = $(`#${id}`);
  if (!sel || sel.dataset.enhanced === "1") return;
  sel.dataset.enhanced = "1";
  sel.classList.add("pick-native");

  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = `${id}Btn`;
  btn.className = "pick-btn";
  btn.setAttribute("aria-haspopup", "dialog");
  btn.innerHTML = `<span class="pick-txt"></span><span class="pick-cv" aria-hidden="true">${ico("chevron")}</span>`;
  sel.parentNode.insertBefore(btn, sel.nextSibling);
  btn.addEventListener("click", () => openPick(id));

  const obs = new MutationObserver(() => pickSync(id));
  obs.observe(sel, { childList: true, subtree: true, characterData: true });
  sel.addEventListener("change", () => pickSync(id));
  pickSync(id);
}

function pickerWire(){
  PICK_SELECTS.forEach(pickEnhance);

  const sheet = $("#pickSheet");
  if (!sheet) return;

  sheet.addEventListener("click", e => {
    if (e.target.closest("[data-close-pick]")){ closePick(); return; }
    const row = e.target.closest(".pick-row");
    if (row) pickChoose(row.dataset.v);
  });

  const search = $("#pickSearch");
  if (search) search.addEventListener("input", () => pickRender(search.value));

  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !sheet.hidden) closePick();
  });

}

if (document.readyState === "loading"){
  document.addEventListener("DOMContentLoaded", pickerWire);
} else {
  pickerWire();
}

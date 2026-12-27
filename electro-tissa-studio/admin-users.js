/* ============================================================
   ELECTRO TISSA — store #2 · admin, the team
   The owner's code opens everything. From here the owner adds a
   seller, gives them a code, and ticks exactly which screens they
   open and what they may change.

   Honest about what this is: the panel runs as static files on the
   visitor's own device, so these codes are a lock on the door, not
   accounts on a server. Anyone who can open this browser's storage
   can read the data. Real, enforced accounts need a database.

   Loaded last; admin.js calls into it by name.
   ============================================================ */

const USERS_KEY = "et3-users";
const OWNER_CODE_KEY = "et3-owner-code";
const USER_SESSION = "et3-admin-user";
const DEFAULT_OWNER_CODE = "1234";

const TABS = [
  { k: "stats", t: "الإحصاءات" },
  { k: "orders", t: "الطلبات" },
  { k: "sales", t: "المبيعات" },
  { k: "installments", t: "التقسيط" },
  { k: "products", t: "المنتجات" },
  { k: "inventory", t: "المخزون" },
  { k: "customers", t: "العملاء" },
  { k: "codes", t: "الخصومات" },
  { k: "settings", t: "الإعدادات" }
];

const CAPS = [
  { k: "editProducts", t: "إضافة المنتجات وتعديلها وأسعارها وحذفها", s: "المنتجات والأسعار" },
  { k: "editStock", t: "تغيير المخزون والأرقام التسلسلية والضمان والمشتريات", s: "المخزون والمشتريات" },
  { k: "sell", t: "تسجيل المبيعات وتغيير حالة الطلبات وتسجيل الدفعات", s: "البيع والدفعات" },
  { k: "money", t: "رؤية الأرباح والتكاليف ومبالغ التقسيط", s: "الأرباح والتكاليف" },
  { k: "delete", t: "حذف السجلات (طلبات، مبيعات، دفعات)", s: "حذف السجلات" }
];

const OWNER = {
  id: "owner", name: "المالك", owner: true,
  tabs: TABS.map(t => t.k).concat("team"),
  caps: { editProducts: true, editStock: true, sell: true, money: true, delete: true }
};

function ownerCode(){
  const v = String(readLS(OWNER_CODE_KEY, "") || "").trim();
  return v || DEFAULT_OWNER_CODE;
}

function readUsers(){
  const raw = readLS(USERS_KEY, []);
  return (Array.isArray(raw) ? raw : [])
    .filter(u => u && u.id && u.code)
    .map(u => ({
      id: String(u.id),
      name: String(u.name || "").trim() || "بائع",
      code: String(u.code).replace(/\D/g, "").slice(0, 8),
      tabs: (Array.isArray(u.tabs) ? u.tabs : []).filter(k => TABS.some(t => t.k === k)),
      caps: CAPS.reduce((a, c) => { a[c.k] = !!(u.caps && u.caps[c.k]); return a; }, {}),
      on: u.on !== false,
      createdAt: Number(u.createdAt) || Date.now()
    }));
}
function saveUsers(list){
  try { writeLS(USERS_KEY, list); return true; }
  catch { toast("تعذّر حفظ المستخدمين في هذا المتصفح."); return false; }
}

let activeUser = null;

function authenticate(code){
  const c = String(code || "").trim();
  if (!c) return null;
  if (c === ownerCode()) return OWNER;
  const u = readUsers().find(x => x.code === c && x.on);
  return u || null;
}
function rememberUser(u){
  activeUser = u;
  try { sessionStorage.setItem(USER_SESSION, u.id); } catch {}
}
function forgetUser(){
  activeUser = null;
  try { sessionStorage.removeItem(USER_SESSION); } catch {}
}
function me(){
  if (activeUser) return activeUser;
  let id = "";
  try { id = sessionStorage.getItem(USER_SESSION) || ""; } catch {}
  if (!id) return OWNER;
  if (id === "owner"){ activeUser = OWNER; return OWNER; }
  const u = readUsers().find(x => x.id === id && x.on);
  activeUser = u || OWNER;
  return activeUser;
}
function can(cap){
  const u = me();
  return !!u.owner || !!(u.caps && u.caps[cap]);
}
function canOpen(tab){
  const u = me();
  if (u.owner) return true;
  if (tab === "team") return false;
  return u.tabs.includes(tab);
}
function firstAllowed(){
  const u = me();
  if (u.owner) return "stats";
  const t = TABS.find(x => u.tabs.includes(x.k));
  return t ? t.k : "orders";
}

function applyPermissions(){
  const u = me();
  $$(".adm-tab").forEach(b => { b.hidden = !canOpen(b.dataset.tab); });
  document.body.classList.toggle("perm-no-products", !can("editProducts"));
  document.body.classList.toggle("perm-no-stock", !can("editStock"));
  document.body.classList.toggle("perm-no-money", !can("money"));
  document.body.classList.toggle("perm-no-sell", !can("sell"));
  document.body.classList.toggle("perm-no-delete", !can("delete"));
  const w = $("#whoami");
  if (w){
    w.hidden = false;
    w.innerHTML = `${ico("user")}<span>${esc(u.name)}${u.owner ? "" : " · صلاحيات محدودة"}</span>`;
  }
  const pc = $("#statProfitCard");
  if (pc) pc.hidden = !can("money");
  const dc = $("#statDebtCard");
  if (dc) dc.hidden = !can("money");
  const hint = $("#gateHint");
  if (hint) hint.hidden = ownerCode() !== DEFAULT_OWNER_CODE;
  if (typeof renderSales === "function") renderSales();
  if (typeof renderInstallments === "function") renderInstallments();
  if (typeof renderInventory === "function") renderInventory();
}

/* ---------------- team screen ---------------- */
function capTags(u){
  const on = CAPS.filter(c => u.caps[c.k]).map(c => `<span class="inv-tag ok">${esc(c.s)}</span>`);
  return on.length
    ? `<span class="team-cap-lbl">يغيّر:</span>${on.join("")}`
    : `<span class="inv-tag none">لا يغيّر شيئًا</span>`;
}

function renderTeam(){
  const box = $("#teamList");
  if (!box) return;
  if (typeof canOpen === "function" && !canOpen("team")) return;   /* codes stay with the owner */
  const users = readUsers();
  const codeEl = $("#ownerCodeNow");
  if (codeEl) codeEl.textContent = ownerCode();
  if (!users.length){
    box.innerHTML = `<div class="adm-empty">${ico("users")}<b>لا يوجد بائع مسجّل</b><p>أضف بائعًا وحدّد ما يفتحه وما يغيّره. يدخل برمزه من نفس شاشة الدخول.</p></div>`;
    paintIcons(box);
    return;
  }
  box.innerHTML = users.map(u => `
    <article class="team-row" data-user="${esc(u.id)}">
      <div class="team-head">
        <div class="team-who">
          <b>${esc(u.name)}</b>
          <span>الرمز <b class="ltr">${esc(u.code)}</b></span>
        </div>
        <span class="sb ${u.on ? "sb-done" : "sb-cancel"}">${u.on ? "مُفعّل" : "موقوف"}</span>
      </div>
      <div class="team-tabs">
        ${u.tabs.length ? u.tabs.map(k => `<span class="inv-tag ok">${esc((TABS.find(t => t.k === k) || {}).t || k)}</span>`).join("") : `<span class="inv-tag none">لا يفتح أي شاشة</span>`}
      </div>
      <div class="team-caps">${capTags(u)}</div>
      <div class="team-acts">
        <button type="button" class="mini" data-uedit>${ico("edit")}<span>تعديل</span></button>
        <button type="button" class="mini" data-utoggle>${u.on ? "إيقاف" : "تفعيل"}</button>
        <button type="button" class="mini danger" data-udel>${ico("trash")}<span>حذف</span></button>
      </div>
    </article>`).join("");
  paintIcons(box);
}

let editingUser = null;

function openUserModal(u){
  editingUser = u ? u.id : null;
  $("#uTitle").textContent = u ? "تعديل مستخدم" : "مستخدم جديد";
  $("#uName").value = u ? u.name : "";
  $("#uCode").value = u ? u.code : "";
  $("#uErr").hidden = true;
  $("#uTabs").innerHTML = TABS.map(t => `<label class="chk">
    <input type="checkbox" value="${t.k}"${u && u.tabs.includes(t.k) ? " checked" : ""}${!u && ["orders", "sales", "installments", "customers"].includes(t.k) ? " checked" : ""}>
    <span>${t.t}</span>
  </label>`).join("");
  $("#uCaps").innerHTML = CAPS.map(c => `<label class="chk">
    <input type="checkbox" value="${c.k}"${u && u.caps[c.k] ? " checked" : ""}${!u && c.k === "sell" ? " checked" : ""}>
    <span>${c.t}</span>
  </label>`).join("");
  $("#userModal").hidden = false;
  document.body.style.overflow = "hidden";
  setTimeout(() => $("#uName").focus(), 60);
}
function closeUserModal(){
  $("#userModal").hidden = true;
  document.body.style.overflow = "";
  editingUser = null;
}

function submitUser(e){
  e.preventDefault();
  const err = $("#uErr");
  err.hidden = true;
  const name = $("#uName").value.trim();
  const code = $("#uCode").value.replace(/\D/g, "");
  const tabs = $$("#uTabs input:checked").map(i => i.value);
  const caps = CAPS.reduce((a, c) => { a[c.k] = !!$(`#uCaps input[value="${c.k}"]:checked`); return a; }, {});
  const fail = (m, sel) => { err.textContent = m; err.hidden = false; if (sel) $(sel).focus(); };
  if (!name) return fail("اكتب اسم المستخدم.", "#uName");
  if (code.length < 4) return fail("الرمز 4 أرقام على الأقل.", "#uCode");
  if (code === ownerCode()) return fail("هذا رمز المالك. اختر رمزًا آخر.", "#uCode");
  const list = readUsers();
  if (list.some(u => u.code === code && u.id !== editingUser)) return fail("الرمز مستعمل من مستخدم آخر.", "#uCode");
  if (!tabs.length) return fail("اختر شاشة واحدة على الأقل يفتحها.");

  if (editingUser){
    const i = list.findIndex(u => u.id === editingUser);
    if (i >= 0) list[i] = Object.assign({}, list[i], { name, code, tabs, caps });
  } else {
    list.push({ id: "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, code, tabs, caps, on: true, createdAt: Date.now() });
  }
  if (!saveUsers(list)) return;
  renderTeam();
  closeUserModal();
  toast(editingUser ? "حُفظ المستخدم." : "أُضيف المستخدم. يدخل برمزه من شاشة الدخول.");
}

function toggleUser(id){
  const list = readUsers().map(u => u.id === id ? Object.assign({}, u, { on: !u.on }) : u);
  if (!saveUsers(list)) return;
  renderTeam();
}

async function deleteUser(id){
  const u = readUsers().find(x => x.id === id);
  if (!u) return;
  const ok = await askConfirm("حذف مستخدم", `سيُحذف «${u.name}» ولن يعمل رمزه بعد الآن.`, "حذف المستخدم");
  if (!ok) return;
  if (!saveUsers(readUsers().filter(x => x.id !== id))) return;
  renderTeam();
  toast("حُذف المستخدم.");
}

/* ---------------- wiring ---------------- */
function usersWire(){
  const on = (sel, ev, fn) => { const el = $(sel); if (el) el.addEventListener(ev, fn); };

  on("#userAddBtn", "click", () => openUserModal(null));
  on("#userForm", "submit", submitUser);
  $$("[data-close-user]").forEach(el => el.addEventListener("click", closeUserModal));
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && $("#userModal") && !$("#userModal").hidden) closeUserModal();
  });

  on("#teamList", "click", e => {
    const row = e.target.closest("[data-user]");
    if (!row) return;
    const id = row.getAttribute("data-user");
    if (e.target.closest("[data-uedit]")){
      const u = readUsers().find(x => x.id === id);
      if (u) openUserModal(u);
      return;
    }
    if (e.target.closest("[data-utoggle]")){ toggleUser(id); return; }
    if (e.target.closest("[data-udel]")) deleteUser(id);
  });

  on("#ownerCodeSave", "click", () => {
    const v = String($("#ownerCodeInput").value || "").replace(/\D/g, "");
    if (v.length < 4){ toast("رمز المالك 4 أرقام على الأقل."); return; }
    if (readUsers().some(u => u.code === v)){ toast("هذا الرمز مستعمل من بائع. اختر غيره."); return; }
    try { writeLS(OWNER_CODE_KEY, v); } catch { toast("تعذّر الحفظ."); return; }
    $("#ownerCodeInput").value = "";
    renderTeam();
    applyPermissions();
    toast("تغيّر رمز المالك. استعمله في الدخول القادم.");
  });

  renderTeam();
  paintIcons();
}
usersWire();

/* a session restored before this file loaded: re-apply what it allows */
if ($("#panel") && !$("#panel").hidden){
  applyPermissions();
  if (typeof renderAll === "function") renderAll();
  if (typeof switchTab === "function") switchTab(typeof tab === "string" ? tab : "stats");
}

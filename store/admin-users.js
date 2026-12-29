/* ============================================================
   تكنو ستور — store #2 · admin, the team
   The panel is opened with an email and a password. The first time it runs
   on a device it asks for the owner's account; after that the owner can add
   a person with an email, a password, the screens they open and what they
   may change — and remove them again.

   What this is, honestly: the panel is static files, so the accounts live in
   this browser's storage next to the rest of the data. The password is never
   written as typed — only a PBKDF2-SHA256 hash with a random salt — but
   anyone who can open this browser's storage can read the shop's data.
   Real accounts need a database.

   Loaded last; admin.js calls into it by name.
   ============================================================ */

const ACCOUNTS_KEY = "ts-accounts";
const SESSION_USER = "ts-admin-user";
const OLD_USERS_KEY = "ts-users";
const OLD_CODE_KEY = "ts-owner-code";
const PBKDF2_ITERS = 120000;

const TABS = [
  { k: "stats", t: "الإحصاءات" },
  { k: "orders", t: "الطلبات" },
  { k: "sales", t: "المبيعات" },
  { k: "installments", t: "الديون" },
  { k: "products", t: "المنتجات" },
  { k: "customers", t: "العملاء" },
  { k: "codes", t: "الخصومات" },
  { k: "design", t: "الديزاين" },
  { k: "fonts", t: "الخطوط" },
  { k: "settings", t: "الإعدادات" }
];

const CAPS = [
  { k: "editProducts", t: "إضافة المنتجات وتعديلها وأسعارها وحذفها", s: "المنتجات والأسعار" },
  { k: "editStock", t: "تغيير المخزون والضمان", s: "المخزون" },
  { k: "sell", t: "تسجيل المبيعات وتغيير حالة الطلبات وتسجيل الدفعات", s: "البيع والدفعات" },
  { k: "money", t: "رؤية الأرباح والتكاليف ومبالغ التقسيط", s: "الأرباح والتكاليف" },
  { k: "delete", t: "حذف السجلات (طلبات، مبيعات، دفعات)", s: "حذف السجلات" }
];

const ALL_TABS = TABS.map(t => t.k);
const ALL_CAPS = CAPS.reduce((a, c) => { a[c.k] = true; return a; }, {});
const GUEST = { id: "", name: "", email: "", owner: false, tabs: [], caps: {} };

/* ---------------- passwords ---------------- */
const enc = new TextEncoder();
const bytesToHex = b => Array.from(b).map(x => x.toString(16).padStart(2, "0")).join("");
function hexToBytes(h){
  const a = new Uint8Array(h.length / 2);
  for (let i = 0; i < a.length; i++) a[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
  return a;
}
function cryptoReady(){
  return !!(window.crypto && window.crypto.subtle && typeof window.crypto.subtle.deriveBits === "function");
}
async function derive(password, saltHex){
  const salt = saltHex ? hexToBytes(saltHex) : window.crypto.getRandomValues(new Uint8Array(16));
  const key = await window.crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await window.crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: PBKDF2_ITERS, hash: "SHA-256" }, key, 256
  );
  return { salt: bytesToHex(salt), hash: bytesToHex(new Uint8Array(bits)) };
}
async function checkPassword(acc, password){
  if (!acc || !acc.pass || !acc.pass.salt) return false;
  const { hash } = await derive(password, acc.pass.salt);
  return hash === acc.pass.hash;
}

/* ---------------- accounts ---------------- */
function readAccounts(){
  const raw = readLS(ACCOUNTS_KEY, []);
  return (Array.isArray(raw) ? raw : [])
    .filter(a => a && a.id && a.email && a.pass && a.pass.hash)
    .map(a => ({
      id: String(a.id),
      email: String(a.email).trim().toLowerCase(),
      name: String(a.name || "").trim(),
      pass: { salt: String(a.pass.salt || ""), hash: String(a.pass.hash || ""), iters: Number(a.pass.iters) || PBKDF2_ITERS },
      owner: a.owner === true,
      /* المخزون folded into المنتجات: an account that could only see the
         stock screen keeps its access, on the screen that now holds it */
      tabs: [...new Set((Array.isArray(a.tabs) ? a.tabs : [])
        .map(k => k === "inventory" ? "products" : k))]
        .filter(k => ALL_TABS.includes(k)),
      caps: CAPS.reduce((m, c) => { m[c.k] = !!(a.caps && a.caps[c.k]); return m; }, {}),
      on: a.on !== false,
      createdAt: Number(a.createdAt) || Date.now()
    }));
}
function saveAccounts(list){
  try { writeLS(ACCOUNTS_KEY, list); return true; }
  catch { toast("تعذّر حفظ الحسابات في هذا المتصفح."); return false; }
}
const validEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || "").trim());
const ownerAccount = () => readAccounts().find(a => a.owner) || null;

/* ---------------- access log: who came in, who went out ---------------- */
const LOG_KEY = "ts-access-log";
const LOG_MAX = 80;

function readLog(){
  const raw = readLS(LOG_KEY, []);
  return Array.isArray(raw) ? raw.filter(e => e && e.ts && e.email) : [];
}
function logAccess(acc, action){
  if (!acc || !acc.email) return;
  const list = readLog();
  list.push({
    id: "l" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4),
    email: acc.email, name: acc.name || acc.email, owner: !!acc.owner,
    action: action === "out" ? "out" : "in", ts: Date.now()
  });
  try { writeLS(LOG_KEY, list.slice(-LOG_MAX)); } catch {}
}
function lastIn(email){
  const list = readLog();
  for (let i = list.length - 1; i >= 0; i--) if (list[i].email === email && list[i].action === "in") return list[i].ts;
  return 0;
}
function logTime(ts){
  const d = new Date(ts);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const y = new Date(now.getTime() - 86400000);
  const hh = String(d.getHours()).padStart(2, "0"), mm = String(d.getMinutes()).padStart(2, "0");
  if (sameDay) return `اليوم ${hh}:${mm}`;
  if (d.toDateString() === y.toDateString()) return `أمس ${hh}:${mm}`;
  return `${d.getDate()}/${d.getMonth() + 1} ${hh}:${mm}`;
}
function logSignOut(){
  const u = me();
  if (u && u.email) logAccess(u, "out");
}

/* ---------------- session ---------------- */
let activeUser = null;

function rememberUser(acc){
  activeUser = acc;
  try { sessionStorage.setItem(SESSION_USER, acc.id); } catch {}
}
function forgetUser(){
  activeUser = null;
  try { sessionStorage.removeItem(SESSION_USER); } catch {}
}
function me(){
  if (activeUser) return activeUser;
  let id = "";
  try { id = sessionStorage.getItem(SESSION_USER) || ""; } catch {}
  if (!id) return GUEST;
  const acc = readAccounts().find(a => a.id === id && a.on);
  activeUser = acc || GUEST;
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
    w.innerHTML = `${ico("user")}<span>${esc(u.name || u.email || "المالك")}</span>${ico("chevron", "who-cv")}`;
  }
  const mn = $("#userMenuName"), mm = $("#userMenuMail");
  if (mn) mn.textContent = u.name || "المالك";
  if (mm) mm.textContent = u.email || "";
  const mt = $("#menuTeam");
  if (mt) mt.hidden = !canOpen("team");
  const pc = $("#statProfitCard");
  if (pc) pc.hidden = !can("money");
  const dc = $("#statDebtCard");
  if (dc) dc.hidden = !can("money");
  if (typeof renderSales === "function") renderSales();
  if (typeof renderInstallments === "function") renderInstallments();
  if (typeof renderInventory === "function") renderInventory();
}

/* ---------------- the gate: one access code ----------------
   The panel opens with a code (1234 until the owner changes it in
   Settings). The code signs in the owner's account, so the tabs and
   permissions the rest of the panel already understands keep working.
   A team member can still sign in with an email and password.        */
const CODE_KEY = "ts-gate";
const CODE_DEFAULT = "1234";

function readGateCode(){
  let v = null;
  try { v = localStorage.getItem(CODE_KEY); } catch {}
  v = (v || "").trim();
  return v || CODE_DEFAULT;
}
function writeGateCode(v){
  try { localStorage.setItem(CODE_KEY, String(v).trim()); return true; } catch { return false; }
}

function ensureOwnerAccount(){
  const list = readAccounts();
  const found = list.find(a => a.owner);
  if (found) return found;
  const acc = {
    id: "owner",
    email: "owner@local",
    name: "المالك",
    owner: true,
    tabs: ALL_TABS.slice(),
    caps: Object.assign({}, ALL_CAPS),
    on: true,
    createdAt: Date.now()
  };
  list.push(acc);
  saveAccounts(list);
  return acc;
}

function gateTeamMode(){
  const wrap = $("#gateTeamWrap");
  return !!(wrap && !wrap.hidden);
}

function renderGate(){
  const team = gateTeamMode();
  const t = $("#gateTitle"), sub = $("#gateSub"), btn = $("#gateSubmit");
  if (t) t.textContent = "لوحة تحكم المتجر";
  if (sub) sub.textContent = team
    ? "دخول عضو من الفريق: البريد الإلكتروني وكلمة المرور."
    : "أدخل كود الدخول.";
  if (btn) btn.textContent = "دخول";

  const code = $("#authCode");
  if (code) code.hidden = team;
  const codeLbl = document.querySelector('label[for="authCode"]');
  if (codeLbl) codeLbl.hidden = team;
  const teamBtn = $("#gateTeamBtn");
  if (teamBtn) teamBtn.textContent = team ? "رجوع إلى كود الدخول" : "الدخول بحساب فريق";
  const wrap2 = $("#authPass2Wrap");
  if (wrap2) wrap2.hidden = true;

  const hint = $("#gateHint");
  if (hint){
    const plain = !team && readGateCode() === CODE_DEFAULT;
    hint.hidden = !plain;
    hint.textContent = plain ? "الكود الافتراضي 1234، وتغييره من الإعدادات." : "";
  }
  const err = $("#gateErr");
  if (err) err.hidden = true;
}

function gateError(msg, sel){
  const err = $("#gateErr");
  if (err){ err.textContent = msg; err.hidden = false; }
  if (sel && $(sel)) $(sel).focus();
  return false;
}

async function gateSubmit(){
  if (!gateTeamMode()){
    const field = $("#authCode");
    const code = ((field && field.value) || "").trim();
    if (!code) return gateError("اكتب كود الدخول.", "#authCode");
    if (code !== readGateCode()) return gateError("كود الدخول غير صحيح.", "#authCode");
    const acc = ensureOwnerAccount();
    rememberUser(acc);
    logAccess(acc, "in");
    return true;
  }

  /* a team member signs in with the account the owner gave them */
  const email = ($("#authEmail").value || "").trim().toLowerCase();
  const pass = $("#authPass").value || "";
  if (!cryptoReady()) return gateError("هذا المتصفح لا يدعم تسجيل الدخول هنا. افتح اللوحة على https.");
  if (!validEmail(email)) return gateError("اكتب بريدًا إلكترونيًا صحيحًا.", "#authEmail");
  if (pass.length < 6) return gateError("كلمة المرور 6 أحرف على الأقل.", "#authPass");
  const acc = readAccounts().find(a => a.email === email);
  if (!acc) return gateError("لا يوجد حساب بهذا البريد.");
  if (!acc.on) return gateError("هذا الحساب موقوف. اطلب من المدير تفعيله.");
  const ok = await checkPassword(acc, pass);
  if (!ok) return gateError("كلمة المرور غير صحيحة.", "#authPass");
  rememberUser(acc);
  logAccess(acc, "in");
  return true;
}

/* the gate's own wiring: the code / team switch, and the code field in Settings */
document.addEventListener("DOMContentLoaded", function () {
  const teamBtn = $("#gateTeamBtn");
  if (teamBtn) teamBtn.addEventListener("click", function () {
    const wrap = $("#gateTeamWrap");
    if (wrap) wrap.hidden = !wrap.hidden;
    renderGate();
    const code = $("#authCode");
    if (code && !wrap.hidden) { /* team mode */ }
    const first = wrap && wrap.hidden ? $("#authCode") : $("#authEmail");
    if (first && first.focus) first.focus();
  });

  const codeInput = $("#setGateCode");
  if (codeInput) codeInput.value = readGateCode();

  const save = $("#setGateSave");
  if (save) save.addEventListener("click", function () {
    const v = ((codeInput && codeInput.value) || "").trim();
    const hint = $("#setGateHint");
    if (!/^[0-9]{3,12}$/.test(v)){
      if (hint) hint.textContent = "الكود من 3 إلى 12 رقمًا.";
      return;
    }
    if (!writeGateCode(v)){
      if (hint) hint.textContent = "تعذّر الحفظ في هذا المتصفح.";
      return;
    }
    if (hint) hint.textContent = "حُفظ الكود. استعمله في الدخول القادم.";
    if (typeof toast === "function") toast("حُفظ كود الدخول.");
  });

  renderGate();
});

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
  if (typeof canOpen === "function" && !canOpen("team")) return;
  const owner = ownerAccount();
  const ownerEmail = $("#ownerEmailNow");
  if (ownerEmail) ownerEmail.textContent = owner ? owner.email : "—";
  const ownerSeen = $("#ownerLastSeen");
  if (ownerSeen) ownerSeen.textContent = owner && lastIn(owner.email)
    ? `آخر ظهور: ${logTime(lastIn(owner.email))}`
    : "آخر ظهور: لم يدخل بعد";
  /* the access log is not part of the member list: draw it even when the owner is alone */
  renderLog();
  const users = readAccounts().filter(a => !a.owner);
  if (!users.length){
    box.innerHTML = `<div class="adm-empty">${ico("users")}<b>لا يوجد أحد غيرك</b><p>أضف شخصًا ببريده وكلمة مروره، وحدّد ما يفتحه وما يغيّره.</p></div>`;
    paintIcons(box);
    return;
  }
  box.innerHTML = users.map(u => `
    <article class="team-row" data-user="${esc(u.id)}">
      <div class="team-head">
        <div class="team-who">
          <b>${esc(u.name || "بدون اسم")}</b>
          <span dir="ltr">${esc(u.email)}</span>
        </div>
        <span class="sb ${u.on ? "sb-done" : "sb-cancel"}">${u.on ? "مُفعّل" : "موقوف"}</span>
      </div>
      <div class="team-tabs">
        ${u.tabs.length ? u.tabs.map(k => `<span class="inv-tag ok">${esc((TABS.find(t => t.k === k) || {}).t || k)}</span>`).join("") : `<span class="inv-tag none">لا يفتح أي شاشة</span>`}
      </div>
      <div class="team-caps">${capTags(u)}</div>
      <div class="team-acts">
        <span class="team-last">آخر ظهور: ${lastIn(u.email) ? esc(logTime(lastIn(u.email))) : "لم يدخل بعد"}</span>
        <button type="button" class="mini" data-uedit>${ico("edit")}<span>تعديل</span></button>
        <button type="button" class="mini" data-utoggle>${u.on ? "إيقاف" : "تفعيل"}</button>
        <button type="button" class="mini danger" data-udel>${ico("trash")}<span>حذف</span></button>
      </div>
    </article>`).join("");
  paintIcons(box);
  renderLog();
}

function renderLog(){
  if (typeof renderActivity === "function"){ renderActivity(); return; }
  const box = $("#teamLog");
  if (!box) return;
  const list = readLog().slice().reverse();
  if (!list.length){
    box.innerHTML = `<p class="hint">لم يُسجَّل دخول بعد. يظهر هنا كل من يدخل اللوحة ويخرج منها، بالاسم والوقت.</p>`;
    return;
  }
  box.innerHTML = `<div class="log-list">${list.map(e => `
    <div class="log-row">
      <span class="log-who">${esc(e.name || e.email)}${e.owner && e.name !== "المالك" ? " · مالك" : ""}</span>
      <span class="log-act ${e.action === "out" ? "out" : "in"}">${e.action === "out" ? "خرج" : "دخل"}</span>
      <span class="log-when">${esc(logTime(e.ts))}</span>
    </div>`).join("")}</div>`;
}

let editingUser = null;

function openUserModal(u){
  editingUser = u ? u.id : null;
  $("#uTitle").textContent = u ? "تعديل مستخدم" : "مستخدم جديد";
  $("#uName").value = u ? u.name : "";
  $("#uEmail").value = u ? u.email : "";
  $("#uPass").value = "";
  $("#uPassHint").textContent = u ? "اتركها فارغة لتبقى كلمة المرور كما هي." : "6 أحرف على الأقل.";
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

async function submitUser(e){
  e.preventDefault();
  const err = $("#uErr");
  err.hidden = true;
  const name = $("#uName").value.trim();
  const email = $("#uEmail").value.trim().toLowerCase();
  const pass = $("#uPass").value || "";
  const tabs = $$("#uTabs input:checked").map(i => i.value);
  const caps = CAPS.reduce((a, c) => { a[c.k] = !!$(`#uCaps input[value="${c.k}"]:checked`); return a; }, {});
  const fail = (m, sel) => { err.textContent = m; err.hidden = false; if (sel) $(sel).focus(); };

  if (!name) return fail("اكتب اسم المستخدم.", "#uName");
  if (!validEmail(email)) return fail("اكتب بريدًا إلكترونيًا صحيحًا.", "#uEmail");
  const list = readAccounts();
  if (list.some(a => a.email === email && a.id !== editingUser)) return fail("هذا البريد مستعمل في حساب آخر.", "#uEmail");
  if (!editingUser && pass.length < 6) return fail("كلمة المرور 6 أحرف على الأقل.", "#uPass");
  if (pass && pass.length < 6) return fail("كلمة المرور 6 أحرف على الأقل.", "#uPass");
  if (!tabs.length) return fail("اختر شاشة واحدة على الأقل يفتحها.");

  if (editingUser){
    const i = list.findIndex(a => a.id === editingUser);
    if (i < 0) return fail("لم نجد المستخدم. أغلق النافذة وأعد المحاولة.");
    const next = Object.assign({}, list[i], { name, email, tabs, caps });
    if (pass){
      const { salt, hash } = await derive(pass);
      next.pass = { salt, hash, iters: PBKDF2_ITERS };
    }
    list[i] = next;
  } else {
    const { salt, hash } = await derive(pass);
    list.push({
      id: "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      email, name, pass: { salt, hash, iters: PBKDF2_ITERS },
      owner: false, tabs, caps, on: true, createdAt: Date.now()
    });
  }
  if (!saveAccounts(list)) return;
  renderTeam();
  closeUserModal();
  toast(editingUser ? "حُفظ المستخدم." : "أُضيف المستخدم. يدخل ببريده وكلمة مروره.");
  if (typeof actLog === "function"){
    const shown = TABS.filter(t => tabs.includes(t.k)).map(t => t.t).join(" · ");
    actLog({ act: editingUser ? "عدّل حساب عضو" : "أضاف عضوًا للفريق", label: `${name} (${email})`, detail: shown });
  }
}

function toggleUser(id){
  const before = readAccounts().find(a => a.id === id);
  const list = readAccounts().map(a => a.id === id ? Object.assign({}, a, { on: !a.on }) : a);
  if (!saveAccounts(list)) return;
  renderTeam();
  if (typeof actLog === "function" && before){
    actLog({ act: before.on ? "أوقف حساب عضو" : "فعّل حساب عضو", label: `${before.name || before.email}` });
  }
}

async function deleteUser(id){
  const u = readAccounts().find(a => a.id === id);
  if (!u) return;
  if (u.owner){ toast("لا يمكن حذف حساب المدير."); return; }
  const ok = await askConfirm("حذف مستخدم", `سيُحذف «${u.name || u.email}» ولن يستطيع الدخول بعد الآن.`, "حذف المستخدم");
  if (!ok) return;
  if (!saveAccounts(readAccounts().filter(a => a.id !== id))) return;
  renderTeam();
  toast("حُذف المستخدم.");
  if (typeof actLog === "function") actLog({ act: "حذف عضوًا من الفريق", label: `${u.name || u.email} (${u.email})` });
}

async function saveOwnPassword(){
  const acc = me();
  if (!acc || !acc.id){ toast("أعد الدخول أولًا."); return; }
  const cur = $("#ownPassNow").value || "";
  const next = $("#ownPassNew").value || "";
  const err = $("#ownPassErr");
  err.hidden = true;
  if (!await checkPassword(acc, cur)){ err.textContent = "كلمة المرور الحالية غير صحيحة."; err.hidden = false; return; }
  if (next.length < 6){ err.textContent = "كلمة المرور الجديدة 6 أحرف على الأقل."; err.hidden = false; return; }
  const { salt, hash } = await derive(next);
  const list = readAccounts().map(a => a.id === acc.id ? Object.assign({}, a, { pass: { salt, hash, iters: PBKDF2_ITERS } }) : a);
  if (!saveAccounts(list)) return;
  activeUser = readAccounts().find(a => a.id === acc.id) || acc;
  $("#ownPassNow").value = "";
  $("#ownPassNew").value = "";
  toast("تغيّرت كلمة المرور.");
}

/* ---------------- wiring ---------------- */
function wireUserMenu(){
  const btn = $("#whoami"), menu = $("#userMenu");
  if (!btn || !menu) return;
  const close = () => { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); };
  btn.addEventListener("click", e => {
    e.stopPropagation();
    const open = menu.hidden;
    menu.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  document.addEventListener("click", e => {
    if (!menu.hidden && !e.target.closest(".adm-user")) close();
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !menu.hidden) close(); });
  $("#signOutBtn")?.addEventListener("click", () => {
    close();
    if (typeof lock === "function") lock();
  });
  $("#menuTeam")?.addEventListener("click", () => {
    close();
    if (typeof switchTab === "function") switchTab("team");
  });
}

function usersWire(){
  const on = (sel, ev, fn) => { const el = $(sel); if (el) el.addEventListener(ev, fn); };
  wireUserMenu();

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
      const u = readAccounts().find(a => a.id === id);
      if (u) openUserModal(u);
      return;
    }
    if (e.target.closest("[data-utoggle]")){ toggleUser(id); return; }
    if (e.target.closest("[data-udel]")) deleteUser(id);
  });

  on("#ownPassSave", "click", saveOwnPassword);

  renderGate();
  renderTeam();
  renderLog();
  paintIcons();
}
usersWire();

/* a session restored before this file loaded: re-apply what it allows */
if ($("#panel") && !$("#panel").hidden){
  applyPermissions();
  if (typeof renderAll === "function") renderAll();
  if (typeof switchTab === "function") switchTab(typeof tab === "string" ? tab : "stats");
}

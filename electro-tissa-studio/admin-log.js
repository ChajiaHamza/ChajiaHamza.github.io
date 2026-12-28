/* ============================================================
   ELECTRO TISSA — store #2 · admin, the activity log
   «من فعل ماذا» — every change made from the panel, with the member's
   name, the time, the action, and the before → after where it matters.

   It lives on top of the old access log: signing in and out is the same
   list. Stored in this browser next to the rest of the shop's data,
   capped at ACT_MAX entries so the panel stays light.

   Loaded last; admin-users.js calls renderActivity() through renderLog().
   ============================================================ */

const ACT_KEY = "et3-activity";
const ACT_MAX = 300;
const ACT_SHOW = 60;          /* rows drawn at once; the filter narrows the rest */

/* Only changes. Signing in and out is not kept here — «آخر ظهور» on the
   member cards answers that from the access log. */
function readActivity(){
  const raw = readLS(ACT_KEY, []);
  return (Array.isArray(raw) ? raw : []).filter(e => e && e.ts && e.kind !== "in" && e.kind !== "out");
}
function actLog(entry){
  if (!entry) return;
  const u = (typeof me === "function") ? me() : null;
  const list = readActivity();
  list.push({
    id: "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4),
    ts: Date.now(),
    name: (u && (u.name || u.email)) || "المالك",
    email: (u && u.email) || "",
    owner: !!(u && u.owner),
    kind: entry.kind || "change",
    act: String(entry.act || ""),
    label: String(entry.label || ""),
    detail: String(entry.detail || "")
  });
  /* old rows that still carry a sign-in are dropped as the list is rewritten */
  const clean = list.filter(e => e.kind !== "in" && e.kind !== "out");
  try { writeLS(ACT_KEY, clean.slice(-ACT_MAX)); } catch {}
}

function actDayKey(ts){
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function actDayLabel(key){
  const today = actDayKey(Date.now());
  const y = new Date(); y.setDate(y.getDate() - 1);
  if (key === today) return "اليوم";
  if (key === actDayKey(y.getTime())) return "أمس";
  const d = new Date(key + "T00:00:00");
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}
function actTime(ts){
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

let actWho = "", actDay = "";

function renderActivity(){
  const box = $("#teamLog");
  if (!box) return;
  const all = readActivity().slice().reverse();

  /* the two filters, rebuilt only when their choices changed */
  const whoSel = $("#logWho"), daySel = $("#logDay");
  if (whoSel){
    const names = [...new Set(all.map(e => e.name).filter(Boolean))];
    const html = `<option value="">كل الأعضاء</option>` + names.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join("");
    if (whoSel.innerHTML !== html){ whoSel.innerHTML = html; whoSel.value = actWho; }
    if (whoSel.value !== actWho) whoSel.value = actWho;
  }
  if (daySel){
    const days = [...new Set(all.map(e => actDayKey(e.ts)))].sort().reverse().slice(0, 40);
    const html = `<option value="">كل الأيام</option>` + days.map(d => `<option value="${d}">${actDayLabel(d)}</option>`).join("");
    if (daySel.innerHTML !== html){ daySel.innerHTML = html; daySel.value = actDay; }
    if (daySel.value !== actDay) daySel.value = actDay;
  }

  const list = all.filter(e => (!actWho || e.name === actWho) && (!actDay || actDayKey(e.ts) === actDay));

  const range = $("#logRange");
  if (range){
    range.textContent = all.length
      ? `آخر ${ACT_MAX} حدث · الأقدم هنا ${actDayLabel(actDayKey(all[all.length - 1].ts))}`
      : "لا حركة بعد";
  }

  if (!list.length){
    box.innerHTML = all.length
      ? `<p class="hint">لا يوجد حدث بهذا الوصف. جرّب عضوًا آخر أو يومًا آخر.</p>`
      : `<p class="hint">لا يوجد حدث بعد. كل تعديل تقوم به في اللوحة — منتج، طلبية، بيع، دفعة، إعداد — يُكتب هنا بالاسم والوقت. الدخول والخروج لا يُسجَّل هنا.</p>`;
    return;
  }

  box.innerHTML = `<div class="log-list">${list.slice(0, ACT_SHOW).map(e => `
    <div class="log-row">
      <div class="log-line">
        <span class="log-who">${esc(e.name)}${e.owner && e.name !== "المالك" ? " · مالك" : ""}</span>
        <span class="log-when">${esc(actDayLabel(actDayKey(e.ts)))} ${esc(actTime(e.ts))}</span>
      </div>
      <div class="log-line">
        <span class="log-act chg">${esc(e.act)}</span>
        ${e.label ? `<b class="log-target">${esc(e.label)}</b>` : ""}
      </div>
      ${e.detail ? `<div class="log-detail">${esc(e.detail)}</div>` : ""}
    </div>`).join("")}</div>${list.length > ACT_SHOW ? `<p class="hint">تظهر هنا أحدث ${ACT_SHOW} حركة. ضيّق البحث بالعضو أو باليوم لترى الباقي.</p>` : ""}`;
}

function actWire(){
  const on = (sel, ev, fn) => { const el = $(sel); if (el) el.addEventListener(ev, fn); };
  on("#logWho", "change", e => { actWho = e.target.value; renderActivity(); });
  on("#logDay", "change", e => { actDay = e.target.value; renderActivity(); });
  on("#logClear", "click", () => { actWho = ""; actDay = ""; renderActivity(); });
}
actWire();

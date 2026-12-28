/* ============================================================
   ELECTRO TISSA — store #2 · admin, the day's cash
   One screen that answers "how much is in the drawer today":

     counter sales  +  installment payments received
     +  received store orders  −  purchases paid

   Everything comes from what the panel already stores — المبيعات,
   الديون, الطلبات and المخزون. Nothing new is recorded here.

   A store order is settled money the day it is marked «تم الاستلام»,
   not the day it was placed: that is the order's statusAt. Orders saved
   before the panel wrote statusAt fall back to the order's own date.

   Loaded after admin-sales.js; shares its state and helpers.
   ============================================================ */

let cashISO = "";            /* the day being looked at; empty means today */

function cashDayOf(iso){
  const d = parseISO(iso);
  if (!d) return null;
  const from = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const to = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
  return { from, to };
}
function cashLabel(iso){
  if (iso === isoToday()) return "اليوم";
  const y = new Date();
  y.setDate(y.getDate() - 1);
  if (iso === isoDate(y)) return "أمس";
  return fmtISO(iso);
}
function cashTime(ts){
  const d = new Date(ts);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/* every movement the panel holds for that day, newest first */
function cashMovements(iso){
  const span = cashDayOf(iso);
  if (!span) return [];
  const inDay = ts => ts >= span.from && ts < span.to;
  const rows = [];

  if (typeof readSales === "function"){
    readSales().forEach(s => {
      if (!inDay(s.ts)) return;
      rows.push({ grp: "counter", ts: s.ts, label: `بيع في المحل · ${s.code || "بدون رقم"}`, who: s.customer || "", amount: Number(s.total) || 0 });
    });
  }
  if (typeof readInstallments === "function"){
    readInstallments().forEach(s => {
      (s.payments || []).forEach(p => {
        if (!inDay(p.ts)) return;
        rows.push({ grp: "debt", ts: p.ts, label: `دفعة على دين ${s.name || "بلا اسم"}`, who: p.note || "", amount: Number(p.amount) || 0 });
      });
    });
  }
  if (typeof readPurchases === "function"){
    readPurchases().forEach(x => {
      if (!inDay(x.ts)) return;
      rows.push({ grp: "buy", ts: x.ts, label: `شراء من ${x.supplier || "موزّع"}`, who: countOf(x.lines.length, "سطر واحد", "سطران", "أسطر", "سطرًا"), amount: -(Number(x.total) || 0) });
    });
  }
  loadOrders().forEach(o => {
    const key = stKey(o);
    if (key === "cancel") return;
    if (key === "done"){
      /* the day it became «تم الاستلام»; older orders only have their own date */
      const ts = Number(o.statusAt) || Number(o.ts) || 0;
      if (!inDay(ts)) return;
      rows.push({ grp: "order", ts, label: `طلب مستلم · ${o.code}`, who: o.name || "", amount: Number(o.total) || 0 });
      return;
    }
    /* still on its way: shown, never counted */
    const ts = Number(o.ts) || 0;
    if (!inDay(ts)) return;
    rows.push({ grp: "orderWait", ts, label: `طلب لم يُستلم بعد · ${o.code}`, who: o.name || "", amount: 0 });
  });

  return rows.sort((a, b) => b.ts - a.ts);
}

function cashTotals(rows){
  const sum = g => rows.filter(r => r.grp === g).reduce((a, r) => a + r.amount, 0);
  const counter = sum("counter"), debt = sum("debt"), order = sum("order");
  /* purchases are stored as a negative movement; the cost itself is positive */
  const buy = rows.filter(r => r.grp === "buy").reduce((a, r) => a - r.amount, 0);
  return { counter, debt, buy, order, drawer: counter + debt + order - buy };
}

const CASH_GRP = {
  counter: { t: "وارد بيع المحل", ic: "bag", sign: "+" },
  debt:    { t: "دفعات الديون المستلمة", ic: "wallet", sign: "+" },
  buy:     { t: "مشتريات مدفوعة", ic: "box", sign: "−" },
  order:   { t: "طلبات المتجر المستلمة", ic: "truck", sign: "+" },
  orderWait: { t: "طلبات لم تُستلم بعد", ic: "bag", sign: "" }
};

function renderCash(){
  const box = $("#cashBody");
  if (!box) return;
  if (!cashISO) cashISO = isoToday();
  const dateEl = $("#cashDate");
  if (dateEl && dateEl.value !== cashISO) dateEl.value = cashISO;

  const showMoney = (typeof can !== "function") || can("money");
  const rows = cashMovements(cashISO);
  const t = cashTotals(rows);
  const label = cashLabel(cashISO);
  const dayName = fmtISO(cashISO);

  if (!rows.length){
    box.innerHTML = `
    <div class="cash-hero">
      <span class="cash-hero-lbl">صندوق ${esc(label)}</span>
      <b class="cash-hero-val is-zero">${showMoney ? money(0) : "—"}</b>
      <span class="cash-hero-day">${esc(dayName)}</span>
    </div>
    <div class="adm-empty">${ico("cash")}<b>لا حركة في هذا اليوم</b><p>لم يُسجَّل في ${esc(dayName)} بيع في المحل، ولا دفعة على دين، ولا طلب مستلم، ولا شراء. اختر يومًا آخر أو بدّل التاريخ من الأعلى.</p></div>`;
    paintIcons(box);
    return;
  }

  const line = (g, v) => `
    <div class="cash-line">
      <span class="cash-ic">${ico(CASH_GRP[g].ic)}</span>
      <span class="cash-line-t">${CASH_GRP[g].t}</span>
      <b class="cash-line-v ${g === "buy" ? "is-out" : "is-in"}">${showMoney ? `${CASH_GRP[g].sign} ${money(v)}` : "—"}</b>
    </div>`;

  const detail = rows.map(r => `
    <div class="cash-row">
      <span class="cash-when">${esc(cashTime(r.ts))}</span>
      <span class="cash-what">
        <b>${esc(r.label)}</b>
        ${r.who ? `<span>${esc(r.who)}</span>` : ""}
        ${r.grp === "orderWait" ? `<span class="cash-tag">لم تُستلم بعد · لا تُحسب</span>` : ""}
      </span>
      <b class="cash-amt ${r.amount < 0 ? "is-out" : "is-in"}">${r.grp === "orderWait" || !showMoney ? "—" : `${r.amount < 0 ? "−" : "+"} ${money(Math.abs(r.amount))}`}</b>
    </div>`).join("");

  box.innerHTML = `
  <div class="cash-card">
    ${line("counter", t.counter)}
    ${line("debt", t.debt)}
    ${line("order", t.order)}
    ${line("buy", t.buy)}
    <div class="cash-split"></div>
    <div class="cash-hero">
      <span class="cash-hero-lbl">صندوق ${esc(label)}</span>
      <b class="cash-hero-val${t.drawer < 0 ? " is-bad" : ""}">${showMoney ? money(t.drawer) : "—"}</b>
      <span class="cash-hero-day">${esc(dayName)}</span>
    </div>
    ${showMoney ? `<p class="cash-calc" dir="ltr">${t.counter} + ${t.debt} + ${t.order} − ${t.buy} = ${t.drawer}</p>` : ""}
    ${t.drawer < 0 ? `<p class="cash-warn">${ico("alert")}<span>الصندوق سالب في هذا اليوم: المشتريات المدفوعة أكبر من الوارد.</span></p>` : ""}
  </div>

  <div class="cash-sec">
    <div class="cash-sec-h"><b>حركة اليوم</b><span>${countOf(rows.length, "حركة واحدة", "حركتان", "حركات", "حركة")}</span></div>
    <div class="cash-rows">${detail}</div>
  </div>`;
  paintIcons(box);
}

function cashShift(days){
  const base = parseISO(cashISO || isoToday()) || new Date();
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  cashISO = isoDate(d);
  renderCash();
}

function cashWire(){
  const on = (sel, ev, fn) => { const el = $(sel); if (el) el.addEventListener(ev, fn); };
  on("#cashDate", "change", e => {
    cashISO = e.target.value || isoToday();
    renderCash();
  });
  $$("[data-cashmove]").forEach(b => b.addEventListener("click", () => cashShift(Number(b.getAttribute("data-cashmove")) || 0)));
  on("#cashToday", "click", () => { cashISO = isoToday(); renderCash(); });
}
cashWire();

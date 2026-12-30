/* ==========================================================================
   لوحة إدارة مركز الشفاء الطبي
   ========================================================================== */
(function () {
  'use strict';
  var C = window.Clinic;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var site = C.loadSite();
  var appts = C.loadAppts();
  var filter = 'all';
  var AUTH_KEY = 'shifa.auth';

  var ICONS = [
    { v: 'steth', t: 'سماعة طبية' }, { v: 'pulse', t: 'نبض' }, { v: 'child', t: 'طفل' },
    { v: 'heart', t: 'قلب' }, { v: 'tooth', t: 'سن' }, { v: 'tube', t: 'تحليل دم' },
    { v: 'shield', t: 'وقاية وتطعيم' }, { v: 'pill', t: 'دواء' }, { v: 'lungs', t: 'تنفس' }
  ];
  var STATUS = {
    new: { label: 'جديد', cls: 'pill-new' },
    confirmed: { label: 'مؤكد', cls: 'pill-confirmed' },
    done: { label: 'منجز', cls: 'pill-done' },
    canceled: { label: 'ملغى', cls: 'pill-canceled' }
  };

  /* ------------------------------ أدوات ------------------------------ */
  var toastEl = $('#toast'), toastTimer;
  function toast(msg, isErr) {
    toastEl.textContent = msg;
    toastEl.classList.toggle('err', !!isErr);
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2400);
  }
  function save(msg) {
    C.saveSite(site);
    if (msg !== false) toast(msg || 'تم الحفظ');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function icon(name) { return '<svg class="ic"><use href="#i-' + name + '"/></svg>'; }

  /* ------------------------------ الدخول ------------------------------ */
  function showApp() {
    $('#loginView').hidden = true;
    $('#appView').hidden = false;
    renderAll();
  }
  $('#loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('#code').value.trim();
    if (v === C.getCode()) {
      sessionStorage.setItem(AUTH_KEY, '1');
      showApp();
    } else {
      $('#code').classList.add('is-bad');
      toast('الرمز غير صحيح', true);
      $('#code').select();
    }
  });
  $('#logoutBtn').addEventListener('click', function () {
    sessionStorage.removeItem(AUTH_KEY);
    location.reload();
  });
  if (sessionStorage.getItem(AUTH_KEY) === '1') showApp();

  /* ------------------------------ التنقل ------------------------------ */
  var TITLES = {
    overview: ['نظرة عامة', 'ملخص سريع لحالة العيادة اليوم.'],
    appts: ['المواعيد', 'طلبات الحجز الواردة من الموقع.'],
    services: ['الخدمات', 'الخدمات والأسعار الظاهرة للزوار.'],
    doctors: ['الفريق الطبي', 'الأطباء المعروضون في الموقع.'],
    hours: ['أوقات العمل', 'أيام وساعات استقبال المرضى.'],
    info: ['معلومات العيادة', 'الاسم، التواصل، العنوان والأرقام.'],
    design: ['التصميم والألوان', 'اختر شكل الموقع من المعرض.'],
    fonts: ['الخطوط', 'خط عربي وخط لاتيني مستقلان، يُطبّقان فوراً.'],
    settings: ['الإعدادات', 'رمز الدخول والنسخ الاحتياطي.']
  };
  function goTab(id) {
    $$('.tab').forEach(function (t) { t.classList.toggle('is-on', t.id === 'tab-' + id); });
    $$('#sideNav button').forEach(function (b) { b.classList.toggle('is-active', b.dataset.tab === id); });
    $('#tabTitle').textContent = TITLES[id][0];
    $('#tabSub').textContent = TITLES[id][1];
    closeDrawer();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- درج الأقسام على الهاتف ---------- */
  function openDrawer() {
    $('#side').classList.add('is-open');
    $('#sideBg').hidden = false;
    $('#sideBtn').setAttribute('aria-expanded', 'true');
    document.body.classList.add('is-locked');
  }
  function closeDrawer() {
    var side = $('#side');
    if (!side.classList.contains('is-open')) return;
    side.classList.remove('is-open');
    $('#sideBg').hidden = true;
    $('#sideBtn').setAttribute('aria-expanded', 'false');
    if ($('#modal').hidden) document.body.classList.remove('is-locked');
  }
  var sideBtn = $('#sideBtn');
  if (sideBtn) sideBtn.addEventListener('click', function () {
    if ($('#side').classList.contains('is-open')) closeDrawer(); else openDrawer();
  });
  $('#sideBg').addEventListener('click', closeDrawer);
  $$('#sideNav button').forEach(function (b) {
    b.addEventListener('click', function () { goTab(b.dataset.tab); });
  });
  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-goto]');
    if (g) goTab(g.dataset.goto);
  });

  /* ------------------------------ نظرة عامة ------------------------------ */
  function renderStats() {
    var today = new Date().toISOString().slice(0, 10);
    var newCount = appts.filter(function (a) { return a.status === 'new'; }).length;
    var todayCount = appts.filter(function (a) { return a.date === today && a.status !== 'canceled'; }).length;
    var weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
    var weekCount = appts.filter(function (a) { return a.createdAt >= weekAgo; }).length;

    var data = [
      { lbl: 'طلبات جديدة', val: newCount, hint: 'بانتظار التأكيد', ic: 'bell' },
      { lbl: 'مواعيد اليوم', val: todayCount, hint: C.dayName(new Date().getDay()) + ' ' + new Date().getDate() + '/' + (new Date().getMonth() + 1), ic: 'cal' },
      { lbl: 'طلبات هذا الأسبوع', val: weekCount, hint: 'آخر 7 أيام', ic: 'dash' },
      { lbl: 'الخدمات المنشورة', val: site.services.length, hint: 'في الموقع', ic: 'steth' }
    ];
    $('#stats').innerHTML = data.map(function (d) {
      return '<div class="stat"><span class="lbl">' + icon(d.ic) + esc(d.lbl) + '</span><b>' + d.val + '</b><span class="hint">' + esc(d.hint) + '</span></div>';
    }).join('');
    $('#badgeNew').textContent = newCount;
  }

  function apptRow(a, compact) {
    var d = a.date ? new Date(a.date + 'T00:00:00') : null;
    var st = STATUS[a.status] || STATUS.new;
    var waText = 'مرحباً ' + a.name + '، بخصوص طلب موعدكم في ' + site.clinic.name +
      ' — ' + a.service + ' يوم ' + C.arDate(a.date) + ' على الساعة ' + a.time + '.';
    var wrap = el('div', compact ? 'row' : 'appt');

    if (compact) {
      wrap.innerHTML =
        '<span class="lead-ic">' + icon('cal') + '</span>' +
        '<div class="grow"><b>' + esc(a.name) + ' — ' + esc(a.service) + '</b>' +
        '<span class="meta">' + esc(C.arDate(a.date)) + ' · ' + esc(a.time) + '</span></div>' +
        '<span class="pill ' + st.cls + '">' + st.label + '</span>';
      return wrap;
    }

    wrap.innerHTML =
      '<div class="appt-date"><b>' + (d ? d.getDate() : '—') + '</b><span>' + (d ? (d.getMonth() + 1) + '/' + d.getFullYear() : '') + '</span></div>' +
      '<div class="appt-main">' +
        '<div class="top"><b>' + esc(a.name) + '</b><span class="pill ' + st.cls + '">' + st.label + '</span>' +
          '<a class="meta" href="tel:' + esc(a.phone) + '" dir="ltr">' + esc(a.phone) + '</a></div>' +
        '<span class="line">' + esc(a.service) + ' · ' + esc(C.arDate(a.date)) + ' · <b>' + esc(a.time) + '</b></span>' +
        (a.note ? '<span class="note">' + esc(a.note) + '</span>' : '') +
      '</div>' +
      '<div class="appt-act">' +
        (a.status === 'new' ? '<button class="btn btn-primary btn-sm" data-act="confirmed" data-id="' + a.id + '">' + icon('check') + ' تأكيد</button>' : '') +
        (a.status !== 'done' && a.status !== 'canceled' ? '<button class="btn btn-ghost btn-sm" data-act="done" data-id="' + a.id + '">منجز</button>' : '') +
        (a.status !== 'canceled' ? '<button class="btn btn-danger btn-sm" data-act="canceled" data-id="' + a.id + '">إلغاء</button>' : '') +
        '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + C.waHref(a.phone, waText) + '">' + icon('wa') + ' رد</a>' +
        '<button class="btn btn-ghost btn-sm" data-del="' + a.id + '" aria-label="حذف">' + icon('trash') + '</button>' +
      '</div>';
    return wrap;
  }

  function renderOverview() {
    var latest = appts.slice(0, 5);
    var box = $('#latestAppts');
    box.innerHTML = '';
    if (!latest.length) {
      box.innerHTML = '<div class="empty">' + icon('cal') + 'لا توجد طلبات مواعيد بعد. ستظهر هنا مباشرة بعد أول حجز من الموقع.</div>';
    } else {
      latest.forEach(function (a) { box.appendChild(apptRow(a, true)); });
    }

    var st = C.openState(site);
    var row = st.today;
    var next = C.nextOpening(site);
    $('#todayBox').innerHTML =
      '<div class="list">' +
        '<div class="row"><span class="lead-ic">' + icon('clock') + '</span><div class="grow"><b>' +
          (st.open ? 'مفتوح الآن' : 'مغلق الآن') + '</b><span class="meta">' + C.dayName(new Date().getDay()) + ' · ' +
          (row.closed ? 'مغلق طوال اليوم' : row.open + ' — ' + row.close) + '</span></div>' +
          '<span class="pill ' + (st.open ? 'pill-confirmed' : 'pill-done') + '">' + (st.open ? 'يستقبل' : 'مغلق') + '</span></div>' +
        (next ? '<div class="row"><span class="lead-ic">' + icon('cal') + '</span><div class="grow"><b>الفتح القادم</b><span class="meta">' +
          (next.inDays === 0 ? 'اليوم' : next.inDays === 1 ? 'غداً' : C.dayName(next.day)) + ' على الساعة ' + next.at + '</span></div></div>' : '') +
        '<div class="row"><span class="lead-ic">' + icon('user') + '</span><div class="grow"><b>' + site.doctors.length + ' أطباء</b><span class="meta">' +
          site.doctors.map(function (d) { return d.spec; }).join(' · ') + '</span></div></div>' +
        '<div class="row"><span class="lead-ic">' + icon('steth') + '</span><div class="grow"><b>تصميم: ' + esc(C.getDesign(site.design).name) + '</b><span class="meta">يمكن تغييره من «التصميم والألوان»</span></div></div>' +
      '</div>';
  }

  /* ------------------------------ المواعيد ------------------------------ */
  function renderAppts() {
    var list = appts.filter(function (a) { return filter === 'all' || a.status === filter; });
    var box = $('#apptList');
    box.innerHTML = '';
    if (!list.length) {
      box.innerHTML = '<div class="empty">' + icon('cal') + (appts.length ? 'لا توجد مواعيد بهذه الحالة.' : 'لا توجد طلبات مواعيد بعد.') + '</div>';
      return;
    }
    list.forEach(function (a) { box.appendChild(apptRow(a)); });
  }

  $('#apptFilters').addEventListener('click', function (e) {
    var c = e.target.closest('.chip'); if (!c) return;
    filter = c.dataset.status;
    $$('.chip', $('#apptFilters')).forEach(function (x) { x.classList.toggle('is-on', x === c); });
    renderAppts();
  });

  document.addEventListener('click', function (e) {
    var act = e.target.closest('[data-act]');
    if (act) {
      var id = act.dataset.id, status = act.dataset.act;
      C.updateAppt(id, { status: status });
      appts = C.loadAppts();
      renderAppts(); renderOverview(); renderStats();
      toast(status === 'confirmed' ? 'تم تأكيد الموعد' : status === 'done' ? 'تم وسم الموعد كمنجز' : 'تم إلغاء الموعد');
      return;
    }
    var del = e.target.closest('[data-del]');
    if (del) {
      if (confirm('حذف هذا الطلب نهائياً؟')) {
        C.deleteAppt(del.dataset.del);
        appts = C.loadAppts();
        renderAppts(); renderOverview(); renderStats();
        toast('تم الحذف');
      }
    }
  });

  $('#exportAppts').addEventListener('click', function () {
    if (!appts.length) { toast('لا توجد مواعيد للتصدير', true); return; }
    var rows = [['الاسم', 'الهاتف', 'الخدمة', 'التاريخ', 'الوقت', 'الحالة', 'ملاحظة', 'تاريخ الطلب']];
    appts.forEach(function (a) {
      rows.push([a.name, a.phone, a.service, a.date, a.time, (STATUS[a.status] || STATUS.new).label, a.note || '', (a.createdAt || '').slice(0, 16).replace('T', ' ')]);
    });
    var csv = '\uFEFF' + rows.map(function (r) {
      return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(',');
    }).join('\r\n');
    download('مواعيد-' + new Date().toISOString().slice(0, 10) + '.csv', csv, 'text/csv;charset=utf-8');
    toast('تم تصدير الملف');
  });

  function download(name, content, type) {
    var blob = new Blob([content], { type: type || 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
  }

  /* ------------------------------ الخدمات ------------------------------ */
  function renderServices() {
    var box = $('#serviceList');
    box.innerHTML = '';
    if (!site.services.length) { box.innerHTML = '<div class="empty">' + icon('steth') + 'لا توجد خدمات. أضف أول خدمة.</div>'; return; }
    site.services.forEach(function (s) {
      var row = el('div', 'row');
      row.innerHTML =
        '<span class="lead-ic">' + icon(s.icon || 'steth') + '</span>' +
        '<div class="grow"><b>' + esc(s.name) + '</b><span class="meta">' + esc(C.money(s.price)) +
          '<span class="dot">·</span>' + esc(s.dur) + ' دقيقة<span class="dot">·</span>' + esc(s.desc || '') + '</span></div>' +
        '<div class="act">' +
          '<button class="btn btn-ghost btn-sm" data-edit-svc="' + s.id + '">' + icon('edit') + '</button>' +
          '<button class="btn btn-danger btn-sm" data-del-svc="' + s.id + '">' + icon('trash') + '</button>' +
        '</div>';
      box.appendChild(row);
    });
  }

  $('#addService').addEventListener('click', function () { openService(null); });
  document.addEventListener('click', function (e) {
    var ed = e.target.closest('[data-edit-svc]');
    if (ed) { openService(site.services.filter(function (s) { return s.id === ed.dataset.editSvc; })[0]); return; }
    var dl = e.target.closest('[data-del-svc]');
    if (dl) {
      if (confirm('حذف هذه الخدمة؟')) {
        site.services = site.services.filter(function (s) { return s.id !== dl.dataset.delSvc; });
        save('تم حذف الخدمة'); renderServices(); renderOverview(); renderStats();
      }
    }
  });

  function openService(s) {
    var isNew = !s;
    s = s || { id: C.uid('s'), name: '', desc: '', price: 150, dur: 20, icon: 'steth' };
    var f = $('#modalForm');
    f.innerHTML =
      '<div class="field"><label>اسم الخدمة</label><input name="name" required value="' + esc(s.name) + '"></div>' +
      '<div class="field"><label>وصف قصير</label><textarea name="desc" rows="2">' + esc(s.desc) + '</textarea></div>' +
      '<div class="field-row">' +
        '<div class="field"><label>السعر (درهم)</label><input name="price" type="number" min="0" step="10" value="' + s.price + '"></div>' +
        '<div class="field"><label>المدة (دقيقة)</label><input name="dur" type="number" min="5" step="5" value="' + s.dur + '"></div>' +
      '</div>' +
      '<div class="field"><label>الأيقونة</label><select name="icon">' +
        ICONS.map(function (i) { return '<option value="' + i.v + '"' + (i.v === s.icon ? ' selected' : '') + '>' + i.t + '</option>'; }).join('') +
      '</select></div>';
    $('#modalTitle').textContent = isNew ? 'خدمة جديدة' : 'تعديل الخدمة';
    openModal(function (data) {
      var item = { id: s.id, name: data.name.trim(), desc: data.desc.trim(), price: Number(data.price) || 0, dur: Number(data.dur) || 15, icon: data.icon };
      if (isNew) site.services.push(item);
      else site.services = site.services.map(function (x) { return x.id === item.id ? item : x; });
      save(isNew ? 'تمت إضافة الخدمة' : 'تم تحديث الخدمة');
      renderServices(); renderOverview(); renderStats();
    });
  }

  /* ------------------------------ الأطباء ------------------------------ */
  function renderDoctors() {
    var box = $('#doctorList');
    box.innerHTML = '';
    if (!site.doctors.length) { box.innerHTML = '<div class="empty">' + icon('user') + 'لا يوجد أطباء بعد.</div>'; return; }
    site.doctors.forEach(function (d) {
      var row = el('div', 'row');
      row.innerHTML =
        '<span class="lead-ic">' + icon('user') + '</span>' +
        '<div class="grow"><b>' + esc(d.name) + '</b><span class="meta">' + esc(d.spec) +
          '<span class="dot">·</span>' + esc(d.years) + ' سنة خبرة' +
          (d.tags && d.tags.length ? '<span class="dot">·</span>' + esc(d.tags.join(' / ')) : '') + '</span></div>' +
        '<div class="act">' +
          '<button class="btn btn-ghost btn-sm" data-edit-doc="' + d.id + '">' + icon('edit') + '</button>' +
          '<button class="btn btn-danger btn-sm" data-del-doc="' + d.id + '">' + icon('trash') + '</button>' +
        '</div>';
      box.appendChild(row);
    });
  }
  $('#addDoctor').addEventListener('click', function () { openDoctor(null); });
  document.addEventListener('click', function (e) {
    var ed = e.target.closest('[data-edit-doc]');
    if (ed) { openDoctor(site.doctors.filter(function (d) { return d.id === ed.dataset.editDoc; })[0]); return; }
    var dl = e.target.closest('[data-del-doc]');
    if (dl) {
      if (confirm('حذف هذا الطبيب من الموقع؟')) {
        site.doctors = site.doctors.filter(function (d) { return d.id !== dl.dataset.delDoc; });
        save('تم الحذف'); renderDoctors(); renderOverview();
      }
    }
  });

  function openDoctor(d) {
    var isNew = !d;
    d = d || { id: C.uid('d'), name: '', spec: '', years: 5, bio: '', tags: [], photo: '' };
    var f = $('#modalForm');
    f.innerHTML =
      '<div class="field"><label>الاسم</label><input name="name" required value="' + esc(d.name) + '" placeholder="اسم الطبيب أو التخصص"></div>' +
      '<div class="field-row">' +
        '<div class="field"><label>التخصص</label><input name="spec" value="' + esc(d.spec) + '"></div>' +
        '<div class="field"><label>سنوات الخبرة</label><input name="years" type="number" min="0" max="60" value="' + d.years + '"></div>' +
      '</div>' +
      '<div class="field"><label>نبذة</label><textarea name="bio" rows="2">' + esc(d.bio) + '</textarea></div>' +
      '<div class="field"><label>وسوم (مفصولة بفاصلة)</label><input name="tags" value="' + esc((d.tags || []).join(', ')) + '"></div>' +
      '<div class="field"><label>رابط الصورة (اختياري)</label><input name="photo" dir="ltr" value="' + esc(d.photo || '') + '" placeholder="https://..."><small class="hint">يمكنك تحويل صورتك إلى رابط <a href="https://imageurlconverter.com/" target="_blank" rel="noopener noreferrer">من هنا</a></small></div>';
    $('#modalTitle').textContent = isNew ? 'طبيب جديد' : 'تعديل بيانات الطبيب';
    openModal(function (data) {
      var item = {
        id: d.id, name: data.name.trim(), spec: data.spec.trim(), years: Number(data.years) || 0,
        bio: data.bio.trim(), photo: data.photo.trim(),
        tags: data.tags.split(',').map(function (t) { return t.trim(); }).filter(Boolean)
      };
      if (isNew) site.doctors.push(item);
      else site.doctors = site.doctors.map(function (x) { return x.id === item.id ? item : x; });
      save(isNew ? 'تمت إضافة الطبيب' : 'تم التحديث');
      renderDoctors(); renderOverview();
    });
  }

  /* ------------------------------ نافذة ------------------------------ */
  var modalSubmit = null;
  function openModal(onSubmit) {
    modalSubmit = onSubmit;
    closeDrawer();
    $('#modal').hidden = false;
    document.body.classList.add('is-locked');
    setTimeout(function () { var i = $('#modalForm input'); if (i) i.focus({ preventScroll: true }); }, 40);
  }
  function closeModal() {
    $('#modal').hidden = true;
    modalSubmit = null;
    if (!$('#side').classList.contains('is-open')) document.body.classList.remove('is-locked');
  }
  $$('[data-close]').forEach(function (b) { b.addEventListener('click', closeModal); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!$('#modal').hidden) closeModal(); else closeDrawer();
  });
  $('#modalForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var data = {};
    new FormData(e.target).forEach(function (v, k) { data[k] = v; });
    if (modalSubmit) modalSubmit(data);
    closeModal();
  });

  /* ------------------------------ أوقات العمل ------------------------------ */
  var ORDER = [1, 2, 3, 4, 5, 6, 0];
  function renderHours() {
    var box = $('#hoursEdit');
    box.innerHTML = '';
    ORDER.forEach(function (d) {
      var row = C.hoursFor(site, d);
      var wrap = el('div', 'hrow' + (row.closed ? ' is-off' : ''));
      wrap.innerHTML =
        '<span class="day">' + C.dayName(d) + '</span>' +
        '<input type="time" value="' + row.open + '" data-day="' + d + '" data-k="open"' + (row.closed ? ' disabled' : '') + '>' +
        '<input type="time" value="' + row.close + '" data-day="' + d + '" data-k="close"' + (row.closed ? ' disabled' : '') + '>' +
        '<label class="switch"><input type="checkbox" data-day="' + d + '" data-k="closed"' + (row.closed ? ' checked' : '') + '> مغلق</label>';
      box.appendChild(wrap);
    });
  }
  $('#hoursEdit').addEventListener('change', function (e) {
    var t = e.target;
    var day = Number(t.dataset.day), k = t.dataset.k;
    if (!t.dataset.k) return;
    site.hours = (site.hours || []).map(function (h) {
      if (Number(h.day) !== day) return h;
      var copy = Object.assign({}, h);
      copy[k] = k === 'closed' ? t.checked : t.value;
      return copy;
    });
    // تأكد من وجود الصف
    if (!site.hours.some(function (h) { return Number(h.day) === day; })) {
      site.hours.push({ day: day, open: '09:00', close: '18:00', closed: k === 'closed' ? t.checked : false });
    }
    save('تم تحديث أوقات العمل');
    renderHours();
    renderOverview();
  });

  /* ------------------------------ معلومات العيادة ------------------------------ */
  var infoTimer;
  function fillInfo() {
    var f = $('#infoForm');
    f.name.value = site.clinic.name;
    f.taglineShort.value = site.clinic.taglineShort;
    f.heroBadge.value = site.clinic.heroBadge;
    f.about.value = site.clinic.about;
    f.aboutShort.value = site.clinic.aboutShort;
    f.phone.value = site.clinic.phone;
    f.email.value = site.clinic.email || '';
    f.address.value = site.clinic.address;
    f.mapUrl.value = site.clinic.mapUrl || '';
    f.mapLat.value = site.clinic.mapLat || '';
    f.mapLng.value = site.clinic.mapLng || '';
    f.years.value = site.stats.years;
    f.specialties.value = site.stats.specialties;
    f.days.value = site.stats.days;
    $('#iCredit').checked = !!site.showCredit;
    $('#sideName').textContent = site.clinic.name;
  }
  $('#infoForm').addEventListener('input', function (e) {
    var f = e.target.form;
    clearTimeout(infoTimer);
    infoTimer = setTimeout(function () {
      site.clinic = {
        name: f.name.value.trim() || 'عيادة',
        taglineShort: f.taglineShort.value.trim(),
        heroBadge: f.heroBadge.value.trim(),
        about: f.about.value.trim(),
        aboutShort: f.aboutShort.value.trim(),
        phone: f.phone.value.trim(),
        email: f.email.value.trim(),
        address: f.address.value.trim(),
        mapUrl: f.mapUrl.value.trim(),
        mapLat: f.mapLat.value.trim(),
        mapLng: f.mapLng.value.trim()
      };
      site.stats = { years: Number(f.years.value) || 0, specialties: Number(f.specialties.value) || 1, days: Number(f.days.value) || 6 };
      site.showCredit = $('#iCredit').checked;
      $('#sideName').textContent = site.clinic.name;
      save('تم حفظ المعلومات');
      renderOverview();
    }, 500);
  });
  $('#iCredit').addEventListener('change', function () {
    site.showCredit = this.checked;
    save();
  });

  /* ------------------------------ التصميم ------------------------------ */
  function miniPreview(t) {
    return '<div class="mini" style="background:' + t.bg + '">' +
      '<div class="mini-top">' +
        '<span class="mini-logo" style="background:' + t.accent + '"></span>' +
        '<span class="mini-line" style="width:38px;background:' + t.text + ';opacity:.55"></span>' +
        '<span class="mini-btn" style="background:' + t.accent + '"></span>' +
      '</div>' +
      '<div class="mini-hero" style="background:' + t.surface + ';border:1px solid ' + t.line + '">' +
        '<span class="mini-line" style="width:74%;height:7px;background:' + t.text + '"></span>' +
        '<span class="mini-line" style="width:48%;background:' + t.muted + '"></span>' +
        '<span class="mini-btn" style="background:' + t.accent + '"></span>' +
      '</div>' +
      '<div class="mini-cards">' +
        [0, 1, 2].map(function () {
          return '<span class="mini-card" style="background:' + t.surface + ';border:1px solid ' + t.line + '"></span>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderDesigns() {
    var grid = $('#designGrid');
    grid.innerHTML = '';
    C.DESIGNS.forEach(function (d) {
      var card = el('button', 'design-card' + (d.id === site.design ? ' is-on' : ''));
      card.type = 'button';
      card.setAttribute('aria-pressed', d.id === site.design ? 'true' : 'false');
      card.setAttribute('data-design', d.id);
      card.innerHTML = miniPreview(d.t) +
        '<div class="info"><b>' + esc(d.name) + '</b><span>' + esc(d.note) + '</span></div>' +
        (d.id === site.design ? '<span class="check">✓</span>' : '');
      card.addEventListener('click', function () {
        site.design = d.id;
        save('تم تطبيق تصميم «' + d.name + '»');
        renderDesigns();
        C.applyTheme(d, site); // معاينة فورية
        renderPalettes();
        syncColorInputs();
        document.documentElement.style.setProperty('--x', '0');
      });
      grid.appendChild(card);
    });
  }

  /* ------------------------------ الإعدادات ------------------------------ */
  $('#codeForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var a = $('#newCode').value.trim(), b = $('#newCode2').value.trim();
    if (a.length < 4) { toast('الرمز قصير جداً', true); return; }
    if (a !== b) { toast('الرمزان غير متطابقين', true); return; }
    C.setCode(a);
    $('#newCode').value = ''; $('#newCode2').value = '';
    toast('تم تغيير رمز الدخول');
  });

  $('#exportAll').addEventListener('click', function () {
    var data = { site: site, appointments: C.loadAppts(), exportedAt: new Date().toISOString(), version: 2 };
    download('نسخة-العيادة-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(data, null, 2));
    toast('تم تنزيل النسخة');
  });

  $('#importFile').addEventListener('change', function (e) {
    var file = e.target.files[0]; if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        if (!data.site) throw new Error('bad');
        site = data.site;
        C.saveSite(site);
        if (Array.isArray(data.appointments)) C.saveAppts(data.appointments);
        appts = C.loadAppts();
        renderAll();
        toast('تم استيراد النسخة');
      } catch (err) { toast('الملف غير صالح', true); }
      e.target.value = '';
    };
    reader.readAsText(file);
  });

  $('#resetAll').addEventListener('click', function () {
    if (!confirm('استعادة الإعدادات الافتراضية؟ سيتم حذف التعديلات (المواعيد تبقى).')) return;
    site = C.resetSite();
    renderAll();
    toast('تمت استعادة الإعدادات');
  });


  /* ------------------------------ الخطوط ------------------------------ */
  var fontObs = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var f = e.target._font;
      if (f) C.loadFont(f.id, f.key + '-' + f.slug, f.w);
      fontObs.unobserve(e.target);
    });
  }, { rootMargin: '300px' }) : null;

  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-'); }

  function previewLine(key) {
    return key === 'ar' ? 'عيادة الشفاء الطبي — 0123' : 'Clinic 0123 — Aa Bb';
  }

  function renderFontList(key, list, box, query) {
    var sel = (site.fonts || {})[key] || C.DEFAULTS.fonts[key];
    var q = String(query || '').trim().toLowerCase();
    box.innerHTML = '';
    var shown = list.filter(function (f) {
      return !q || f.id.toLowerCase().indexOf(q) > -1 || f.name.toLowerCase().indexOf(q) > -1 || f.cat.toLowerCase().indexOf(q) > -1;
    });
    if (!shown.length) { box.appendChild(el('div', 'font-empty', 'لا يوجد خط بهذا الاسم')); return; }
    var lastCat = null;
    shown.forEach(function (f) {
      if (f.cat !== lastCat) { box.appendChild(el('div', 'font-group', f.cat)); lastCat = f.cat; }
      var on = f.id === sel;
      var row = el('button', 'font-row' + (on ? ' is-on' : ''));
      row.type = 'button';
      row.setAttribute('aria-pressed', on ? 'true' : 'false');
      row.innerHTML =
        '<span class="fname" style="font-family:\'' + f.id + '\', sans-serif">' + esc(f.name) + '</span>' +
        '<span class="fprev" style="font-family:\'' + f.id + '\', sans-serif">' + esc(previewLine(key)) + '</span>' +
        (on ? '<span class="ftick">✓</span>' : '');
      row.addEventListener('click', function () {
        site.fonts = site.fonts || { ar: C.DEFAULTS.fonts.ar, lat: C.DEFAULTS.fonts.lat };
        site.fonts[key] = f.id;
        save('تم تطبيق خط «' + f.name + '»');
        C.applyTheme(C.getDesign(site.design), site);
        renderFonts();
      });
      box.appendChild(row);
      row._font = { id: f.id, w: f.w, key: key, slug: slug(f.id) };
      if (on) C.loadFont(f.id, key + '-' + slug(f.id), f.w);
      if (fontObs) fontObs.observe(row); else C.loadFont(f.id, key + '-' + slug(f.id), f.w);
    });
  }

  function renderFonts() {
    renderFontList('ar', C.FONTS_AR, $('#fontListAr'), $('#fontSearchAr').value);
    renderFontList('lat', C.FONTS_LAT, $('#fontListLat'), $('#fontSearchLat').value);
  }

  $('#fontSearchAr').addEventListener('input', renderFonts);
  $('#fontSearchLat').addEventListener('input', renderFonts);

  /* ------------------------------ الألوان ------------------------------ */
  function designColors() {
    var t = C.getDesign(site.design).t;
    return { accent: t.accent, accent2: t.accent, bg: t.bg };
  }
  function currentColors() {
    var d = designColors(), c = site.colors || {};
    return {
      accent: c.accent || d.accent,
      accent2: c.accent2 || d.accent2,
      bg: c.bg || d.bg
    };
  }
  function applyColors() {
    C.applyTheme(C.getDesign(site.design), site);
  }
  function syncColorInputs() {
    var c = currentColors();
    $('#colAccent').value = c.accent; $('#colAccentHex').textContent = c.accent.toUpperCase();
    $('#colAccent2').value = c.accent2; $('#colAccent2Hex').textContent = c.accent2.toUpperCase();
    $('#colBg').value = c.bg; $('#colBgHex').textContent = c.bg.toUpperCase();
  }
  function renderPalettes() {
    var grid = $('#paletteGrid');
    var cur = site.colors || {};
    grid.innerHTML = '';
    C.PALETTES.forEach(function (p) {
      var on = cur.palette === p.id;
      var card = el('button', 'pal-card' + (on ? ' is-on' : ''));
      card.type = 'button';
      card.setAttribute('aria-pressed', on ? 'true' : 'false');
      card.innerHTML =
        '<span class="pal-swatches">' +
          '<span style="background:' + p.accent + '"></span>' +
          '<span style="background:' + p.accent2 + '"></span>' +
          '<span style="background:' + p.bg + '"></span>' +
        '</span><b>' + esc(p.name) + '</b>';
      card.addEventListener('click', function () {
        site.colors = { accent: p.accent, accent2: p.accent2, bg: p.bg, palette: p.id };
        save('تم تطبيق لوحة «' + p.name + '»');
        applyColors();
        renderPalettes();
        syncColorInputs();
      });
      grid.appendChild(card);
    });
  }

  [['colAccent', 'accent', 'colAccentHex'], ['colAccent2', 'accent2', 'colAccent2Hex'], ['colBg', 'bg', 'colBgHex']].forEach(function (t) {
    var input = $('#' + t[0]);
    input.addEventListener('input', function () {
      site.colors = site.colors || { accent: '', accent2: '', bg: '', palette: '' };
      site.colors[t[1]] = input.value;
      site.colors.palette = '';
      $('#' + t[2]).textContent = input.value.toUpperCase();
      C.saveSite(site);
      applyColors();
      renderPalettes();
    });
    input.addEventListener('change', function () { toast('تم حفظ الألوان'); });
  });

  $('#colorsReset').addEventListener('click', function () {
    site.colors = { accent: '', accent2: '', bg: '', palette: '' };
    save('رجعت ألوان التصميم الأصلية');
    applyColors();
    renderPalettes();
    syncColorInputs();
  });

  /* ------------------------------ التشغيل ------------------------------ */
  function renderAll() {
    fillInfo();
    renderStats();
    renderOverview();
    renderAppts();
    renderServices();
    renderDoctors();
    renderHours();
    renderDesigns();
    renderFonts();
    renderPalettes();
    syncColorInputs();
    C.applyTheme(C.getDesign(site.design), site);
  }
})();

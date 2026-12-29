/* ============================================================
   app.js — the gallery
   data -> skeleton -> cards -> bottom sheet -> pick (optimistic)
   ============================================================ */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var grid = $('#grid'), chips = $('#chips'), q = $('#q'), stateBlock = $('#stateBlock');
  var sheetEl = $('#sheet'), sheetBody = $('#sheetBody'), scrim = $('#scrim'), toastEl = $('#toast');
  var pickedBtn = $('#pickedBtn'), pickedCount = $('#pickedCount');

  var PICK_KEY = 'hzm.designs.picks.v1';
  var CACHE_KEY = 'hzm.designs.cache.v1';

  var CATS = [
    { id: 'all', label: 'الكل' },
    { id: 'store', label: 'متاجر' },
    { id: 'clinic', label: 'عيادات' },
    { id: 'food', label: 'مطاعم' },
    { id: 'service', label: 'خدمات' },
    { id: 'portfolio', label: 'بورتفوليو' },
    { id: 'landing', label: 'هبوط' }
  ];
  var CATNAME = {};
  CATS.forEach(function (c) { CATNAME[c.id] = c.label; });

  var FONTS = {
    sans: "'Cairo',system-ui,-apple-system,sans-serif",
    display: "'Reem Kufi','Cairo',sans-serif",
    serif: "'Amiri',Georgia,serif",
    tech: "'Almarai','Cairo',sans-serif"
  };

  /* Sample content per business type, so every preview reads like a real page. */
  var CONTENT = {
    store: {
      sub: 'أسعار الجملة، توصيل لجميع المدن',
      cta: 'تسوّق الآن',
      items: [['سماعات لاسلكية', '249'], ['شاحن سريع', '89'], ['كابل Type-C', '35'], ['بطارية متنقلة', '199'], ['حافظة جلدية', '69'], ['حامل سيارة', '45']]
    },
    clinic: {
      sub: 'أطباء متخصصون، حجز في نفس اليوم',
      cta: 'احجز موعد',
      items: [['تقويم الأسنان', '45 د'], ['تنظيف وتبييض', '30 د'], ['زراعة', '60 د'], ['حشو تجميلي', '30 د'], ['خلع جراحي', '40 د'], ['أشعة بانورامية', '20 د']]
    },
    food: {
      sub: 'مفتوح من 8:00 حتى 23:00',
      cta: 'اطلب الآن',
      items: [['إسبريسو مزدوج', '18'], ['لاتيه', '24'], ['كرواسان', '15'], ['شاي بالنعناع', '12'], ['كابتشينو', '22'], ['تشيز كيك', '28']]
    },
    service: {
      sub: 'مواعيد من الاثنين إلى السبت',
      cta: 'احجز موعد',
      items: [['حلاقة كاملة', '60'], ['تحديد اللحية', '30'], ['عناية بالوجه', '90'], ['صبغة', '120'], ['تنظيف بشرة', '70'], ['مساج', '100']]
    },
    portfolio: {
      sub: 'مواقع للمهنيين والمحلات',
      cta: 'تواصل معي',
      items: [['متجر إلكتروني', '2026'], ['موقع عيادة', '2026'], ['صفحة هبوط', '2025'], ['لوحة تحكم', '2025'], ['موقع مختبر', '2025'], ['متجر أزياء', '2025']]
    },
    landing: {
      sub: 'كلشي فبلاصة وحدة، بلا تعقيد',
      cta: 'ابدأ الآن',
      items: [['سهل الاستعمال', ''], ['سريع على الموبايل', ''], ['دعم بالعربية', ''], ['بلا اشتراك', ''], ['نسخة تجريبية', ''], ['تركيب فوري', '']]
    }
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------------- the ten layouts ---------------- */
  var LAYOUTS = {
    editorial: function (c) {
      return '<span class="top"><b>' + esc(c.brand) + '</b><span class="pill">السلة · 2</span></span>' +
        '<span class="ed-h">' + esc(c.title) + '</span>' +
        '<span class="ed-rule"></span>' +
        '<span class="ed-row">' + c.items.slice(0, 3).map(function (it) {
          return '<span class="ed-item"><span class="art"></span><span class="ed-n">' + esc(it[0]) + '</span><b class="ed-p">' + (it[1] ? esc(it[1]) + ' د.م' : '') + '</b></span>';
        }).join('') + '</span>' +
        '<span class="ed-banner art"></span>' +
        '<span class="ed-cta">' + esc(c.cta) + '</span>';
    },
    split: function (c) {
      return '<span class="top"><b>' + esc(c.brand) + '</b><span class="pill">اطلب</span></span>' +
        '<span class="sp-hero"><span class="sp-txt"><span class="sp-h">' + esc(c.title) + '</span><span class="sp-sub">' + esc(c.sub) + '</span><span class="btn-fill">' + esc(c.cta) + '</span></span><span class="sp-art art"></span></span>' +
        '<span class="sp-cards">' + c.items.slice(0, 2).map(function (it) {
          return '<span class="sp-card"><span>' + esc(it[0]) + '</span><b>' + (it[1] ? esc(it[1]) + ' د.م' : '—') + '</b></span>';
        }).join('') + '</span>';
    },
    grid: function (c) {
      return '<span class="top"><b>' + esc(c.brand) + '</b><span class="gr-search">ابحث عن منتج…</span></span>' +
        '<span class="gr-chips"><span class="on">الكل</span><span>جديد</span><span>عروض</span></span>' +
        '<span class="gr-grid">' + c.items.slice(0, 6).map(function (it) {
          return '<span class="gr-card"><span class="art"><i>+</i></span><span class="gr-name">' + esc(it[0]) + '</span><span class="gr-price">' + (it[1] ? esc(it[1]) + ' د.م' : '') + '</span></span>';
        }).join('') + '</span>';
    },
    glass: function (c) {
      return '<span class="gl-bg"></span>' +
        '<span class="gl-nav"><b>' + esc(c.brand) + '</b><span>القائمة</span></span>' +
        '<span class="gl-sp"></span>' +
        '<span class="gl-hero"><span class="gl-h">' + esc(c.title) + '</span><span class="gl-sub">' + esc(c.sub) + '</span><span class="gl-btn">' + esc(c.cta) + '</span></span>' +
        '<span class="gl-cards"><span class="gl-c"><b>4.9</b><span>تقييم</span></span><span class="gl-c"><b>24h</b><span>توصيل</span></span></span>';
    },
    brutal: function (c) {
      return '<span class="top"><b>' + esc(c.brand) + '</b><span class="br-tag">جديد</span></span>' +
        '<span class="br-h">' + esc(c.title) + '</span>' +
        '<span class="br-cards">' + c.items.slice(0, 2).map(function (it) {
          return '<span class="br-c"><span class="art"></span><span>' + esc(it[0]) + '</span><b>' + (it[1] ? esc(it[1]) + ' د.م' : '') + '</b></span>';
        }).join('') + '</span>' +
        '<span class="br-wide art"></span>' +
        '<span class="br-strip">اطلب فواتساب</span>';
    },
    lux: function (c) {
      return '<span class="lx-frame"><span class="lx-brand">' + esc(c.brand) + '</span><span class="lx-rule"></span>' +
        '<span class="lx-h">' + esc(c.title) + '</span>' +
        '<span class="lx-list">' + c.items.slice(0, 3).map(function (it) {
          return '<span class="lx-row"><span>' + esc(it[0]) + '</span><b>' + (it[1] ? esc(it[1]) + ' د.م' : '—') + '</b></span>';
        }).join('') + '</span>' +
        '<span class="lx-cta">' + esc(c.cta) + '</span></span>';
    },
    clinic: function (c) {
      return '<span class="top"><b>' + esc(c.brand) + '</b><span class="cl-tel">اتصال</span></span>' +
        '<span class="cl-hero"><span class="cl-art"></span><span class="cl-txt"><span class="cl-h">' + esc(c.title) + '</span><span class="cl-sub">' + esc(c.sub) + '</span></span></span>' +
        '<span class="cl-list">' + c.items.slice(0, 3).map(function (it) {
          return '<span class="cl-row"><span class="cl-dot"></span><b>' + esc(it[0]) + '</b><i>›</i></span>';
        }).join('') + '</span>' +
        '<span class="cl-cta">' + esc(c.cta) + '</span>';
    },
    menu: function (c) {
      return '<span class="mn-hero"><span class="mn-brand">' + esc(c.brand) + '</span><span class="mn-sub">' + esc(c.sub) + '</span></span>' +
        '<span class="mn-list">' + c.items.slice(0, 3).map(function (it) {
          return '<span class="mn-row"><span>' + esc(it[0]) + '</span><span class="dots"></span><b>' + (it[1] ? esc(it[1]) + ' د.م' : '') + '</b></span>';
        }).join('') + '</span>' +
        '<span class="mn-foot">اطلب عبر واتساب</span>';
    },
    poster: function (c) {
      return '<span class="ps-shape"></span>' +
        '<span class="ps-kicker">' + esc(c.title) + '</span>' +
        '<span class="ps-big">' + esc(c.brand) + '</span>' +
        '<span class="ps-foot"><b>' + esc(c.cta) + '</b><span>2026</span></span>';
    },
    minimal: function (c) {
      return '<span class="mi-kicker">' + esc(c.brand) + '</span>' +
        '<span class="mi-h">' + esc(c.title) + '</span>' +
        '<span class="mi-rows">' + c.items.slice(0, 3).map(function (it) {
          return '<span class="mi-row"><span>' + esc(it[0]) + '</span><i>' + (it[1] ? esc(it[1]) + ' د.م' : '›') + '</i></span>';
        }).join('') + '</span>' +
        '<span class="mi-foot"><span>' + esc(c.brand) + '</span><span>اتصال</span></span>';
    }
  };

  var LAYOUT_CLASS = { editorial: 'ed', split: 'sp', grid: 'gr', glass: 'gl', brutal: 'br', lux: 'lx', clinic: 'cl', menu: 'mn', poster: 'ps', minimal: 'mi' };

  function tokens(d) {
    var t = d.t || {};
    return '--bg:' + t.bg + ';--surface:' + t.surface + ';--text:' + t.text + ';--muted:' + t.muted +
      ';--accent:' + t.accent + ';--accentText:' + t.accentText + ';--line:' + t.line +
      ';--radius:' + t.radius + ';--ff:' + (FONTS[t.font] || FONTS.sans);
  }

  function mockHTML(d) {
    var base = CONTENT[d.cat] || CONTENT.landing;
    var c = {
      brand: d.brand || base.brand || '',
      title: d.title || base.title || '',
      sub: base.sub, cta: base.cta, items: base.items
    };
    var fn = LAYOUTS[d.layout] || LAYOUTS.minimal;
    return '<span class="shot" style="' + tokens(d) + '"><span class="m m-' + (LAYOUT_CLASS[d.layout] || 'mi') + '">' + fn(c) + '</span></span>';
  }

  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.5 5.4 5.9.8-4.3 4.1 1.1 5.8L12 16.9l-5.2 2.8 1.1-5.8L3.6 9.8l5.9-.8z"/></svg>';
  var SKELETON = '<div class="card skcard" aria-hidden="true"><div class="shotwrap"><div class="sk shot-sk"></div></div><div class="meta"><div class="sk line w70"></div><div class="sk line w40"></div></div></div>';

  /* ---------------- state ---------------- */
  var state = {
    designs: [],
    filter: 'all',
    query: '',
    onlyPicked: false,
    loading: true,
    error: null,
    picked: new Set()
  };

  try {
    var savedPicks = JSON.parse(localStorage.getItem(PICK_KEY) || '[]');
    if (Array.isArray(savedPicks)) savedPicks.forEach(function (id) { state.picked.add(id); });
  } catch (e) { /* ignore */ }

  function byId(id) {
    for (var i = 0; i < state.designs.length; i++) if (state.designs[i].id === id) return state.designs[i];
    return null;
  }

  function filtered() {
    var qq = state.query.trim().toLowerCase();
    return state.designs.filter(function (d) {
      if (state.onlyPicked && !state.picked.has(d.id)) return false;
      if (state.filter !== 'all' && d.cat !== state.filter) return false;
      if (!qq) return true;
      var hay = [d.name, d.note, CATNAME[d.cat], (d.tags || []).join(' '), d.brand, d.title].join(' ').toLowerCase();
      return hay.indexOf(qq) !== -1;
    });
  }

  /* ---------------- cards ---------------- */
  function cardHTML(d) {
    var picked = state.picked.has(d.id);
    return '<article class="card' + (picked ? ' picked' : '') + '" data-id="' + esc(d.id) + '">' +
      '<button class="shotwrap" type="button" data-open="' + esc(d.id) + '" aria-label="شوف تصميم ' + esc(d.name) + '">' + mockHTML(d) + '</button>' +
      '<div class="meta"><div class="metatxt"><h3>' + esc(d.name) + '</h3><p><span class="cat">' + esc(CATNAME[d.cat] || '') + '</span><span class="tags"> · ' + esc((d.tags || []).join(' · ')) + '</span></p></div>' +
      '<button class="pick" type="button" data-pick="' + esc(d.id) + '" aria-pressed="' + picked + '" aria-label="اختر ' + esc(d.name) + '">' + STAR + '</button></div>' +
      '</article>';
  }

  function showSkeleton() {
    grid.innerHTML = new Array(6).fill(SKELETON).join('');
    grid.setAttribute('aria-busy', 'true');
    stateBlock.hidden = true;
  }

  function showState(title, text, actionLabel, action) {
    stateBlock.hidden = false;
    stateBlock.innerHTML = '<h2>' + esc(title) + '</h2><p>' + esc(text) + '</p>' +
      '<button class="btn" type="button" id="stateAction">' + esc(actionLabel) + '</button>';
    var b = $('#stateAction');
    if (b && action) b.addEventListener('click', function () { HAPTICS.fire('light'); action(); });
  }

  function render() {
    if (state.loading) { showSkeleton(); return; }
    if (state.error && !state.designs.length) {
      grid.innerHTML = '';
      grid.setAttribute('aria-busy', 'false');
      showState('ما قدرتش نحمّل التصاميم', 'تحقق من الاتصال، ومن بعد عاود جرّب.', 'عاود', load);
      return;
    }
    var list = filtered();
    grid.setAttribute('aria-busy', 'false');
    if (!list.length) {
      grid.innerHTML = '';
      if (state.onlyPicked) showState('ما زال ما ختاريتي حتى تصميم', 'دوز على النجمة فوق أي تصميم باش تحفظو هنا.', 'شوف كل التصاميم', function () { setOnlyPicked(false); });
      else showState('ما لقيتش نتائج', 'ما كاينش تصميم بهاد الاسم ولا بهاد التصنيف.', 'حيد الفلتر', function () { q.value = ''; state.query = ''; state.filter = 'all'; paintChips(); render(); });
      return;
    }
    stateBlock.hidden = true;
    grid.innerHTML = list.map(cardHTML).join('');
    paintPicks();
  }

  function paintChips() {
    chips.innerHTML = CATS.map(function (c) {
      var n = c.id === 'all' ? state.designs.length : state.designs.filter(function (d) { return d.cat === c.id; }).length;
      var badge = state.designs.length ? '<b>' + n + '</b>' : '';
      return '<button class="chip" type="button" data-cat="' + c.id + '" aria-pressed="' + (state.filter === c.id) + '">' + esc(c.label) + badge + '</button>';
    }).join('');
  }

  /* ---------------- picks: optimistic ---------------- */
  function savePicks() {
    var arr = Array.from(state.picked);
    localStorage.setItem(PICK_KEY, JSON.stringify(arr));
    var back = JSON.parse(localStorage.getItem(PICK_KEY) || '[]');
    if (!Array.isArray(back) || back.length !== arr.length) throw new Error('verify failed');
  }

  function paintPicks() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-pick]'), function (b) {
      var on = state.picked.has(b.getAttribute('data-pick'));
      b.setAttribute('aria-pressed', String(on));
      if (b.classList.contains('pick')) b.setAttribute('aria-label', (on ? 'تحيد من المختارين: ' : 'اختر: ') + (byId(b.getAttribute('data-pick')) || {}).name);
      if (b.classList.contains('btn')) b.textContent = on ? 'مختار ✓' : 'اختر هاد الديزاين';
    });
    Array.prototype.forEach.call(document.querySelectorAll('.card[data-id]'), function (c) {
      c.classList.toggle('picked', state.picked.has(c.getAttribute('data-id')));
    });
    pickedCount.textContent = String(state.picked.size);
    pickedBtn.setAttribute('aria-pressed', String(state.onlyPicked));
  }

  function pop(el) {
    if (!el) return;
    MOTION.springTo({
      from: 0.7, to: 1, spring: MOTION.SPRINGS.pop,
      onUpdate: function (v) { el.style.transform = 'scale(' + v + ')'; },
      onDone: function () { el.style.transform = ''; }
    });
  }

  function togglePick(id, sourceEl) {
    var had = state.picked.has(id);
    if (had) state.picked.delete(id); else state.picked.add(id);
    paintPicks();                              /* instant, everywhere */
    HAPTICS.fire('light');                     /* at the moment of the visual change */
    pop(sourceEl && sourceEl.classList && sourceEl.classList.contains('pick') ? sourceEl : document.querySelector('.pick[data-pick="' + id + '"]'));
    try {
      savePicks();
    } catch (err) {
      if (had) state.picked.add(id); else state.picked.delete(id);
      paintPicks();                            /* rollback */
      HAPTICS.fire('warn');
      toast('ما قدرتش نحفظ الاختيار. عاود جرّب.');
      return;
    }
    toast(had ? 'تحيد من المختارين' : 'تزاد للمختارين');
    if (state.onlyPicked && had) render();
  }

  function setOnlyPicked(on) {
    state.onlyPicked = on;
    HAPTICS.fire('light');
    paintPicks();
    render();
    window.scrollTo({ top: 0, behavior: MOTION.reduced() ? 'auto' : 'smooth' });
  }

  /* ---------------- sheet ---------------- */
  var curY = 0, sheetH = 0, spring = null, open = false, dragStart = 0, dragT0 = 0, dragging = false;

  function setY(y) { sheetEl.style.transform = 'translateY(' + y + 'px)'; }

  function springSheet(to, velocity, done) {
    if (spring) spring.stop();
    spring = MOTION.springTo({
      from: curY, to: to, velocity: velocity || 0, spring: MOTION.SPRINGS.sheet,
      onUpdate: function (v) { curY = v; setY(v); },
      onDone: function () { curY = to; setY(to); if (done) done(); }
    });
  }

  function openSheet() {
    toastEl.classList.add('top');
    sheetEl.setAttribute('aria-hidden', 'false');
    scrim.classList.add('on');
    open = true;
    document.body.style.overflow = 'hidden';
    sheetH = sheetEl.getBoundingClientRect().height;
    curY = sheetH;
    setY(curY);
    requestAnimationFrame(function () {
      sheetH = sheetEl.getBoundingClientRect().height;
      curY = sheetH;
      setY(curY);
      springSheet(0, 0, function () { HAPTICS.fire('light'); });   /* snap into place */
    });
  }

  function closeSheet(velocity) {
    if (!open) return;
    open = false;
    toastEl.classList.remove('top');
    sheetEl.setAttribute('aria-hidden', 'true');
    scrim.classList.remove('on');
    document.body.style.overflow = '';
    springSheet(sheetH, velocity || 0, function () { sheetBody.innerHTML = ''; });
  }

  function openDesign(id) {
    var d = byId(id);
    if (!d) return;
    var picked = state.picked.has(d.id);
    var sw = [d.t.bg, d.t.accent, d.t.text].map(function (c) { return '<span class="sw" style="background:' + c + '"></span>'; }).join('');
    sheetBody.innerHTML =
      '<div class="sheet-shot">' + mockHTML(d) + '</div>' +
      '<div><h2 id="sheetTitle">' + esc(d.name) + '</h2><p class="sub">' + esc(CATNAME[d.cat] || '') + '</p></div>' +
      '<p class="note">' + esc(d.note) + '</p>' +
      '<div class="rowmeta"><span class="swatches">' + sw + '</span>' +
      (d.tags || []).map(function (t) { return '<span class="tagpill">' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<div class="actions"><button class="btn" type="button" data-pick="' + esc(d.id) + '" aria-pressed="' + picked + '">' + (picked ? 'مختار ✓' : 'اختر هاد الديزاين') + '</button>' +
      '<button class="btn ghost" type="button" data-copy="' + esc(d.id) + '">نسخ الرابط</button></div>';
    openSheet();
    if (history.replaceState) history.replaceState(null, '', '?d=' + encodeURIComponent(d.id));
  }

  function openSettings() {
    var on = HAPTICS.enabled();
    var supported = HAPTICS.supported;
    sheetBody.innerHTML =
      '<h2 id="sheetTitle">الإعدادات</h2>' +
      '<div class="setrow"><div><h3>الاهتزاز</h3><p>' +
      (supported ? 'اهتزاز خفيف عند الاختيار، ووقت ما الكارتيلا كتطيح فبلاصتها.' : 'المتصفح هذا ما كيدعمش الاهتزاز، والزر غادي يبقى بلا مفعول.') +
      '</p></div><button class="switch" type="button" data-toggle="haptics" aria-pressed="' + on + '" aria-label="تشغيل الاهتزاز"><i></i></button></div>' +
      (HAPTICS.blockedOnIOS ? '<div class="setrow"><div><h3>iPhone</h3><p>فمتصفحات iPhone (Safari وChrome) الاهتزاز ما كيخدمش أصلا. ما غاديش نفبرك ليك اهتزاز كاين.</p></div></div>' : '') +
      '<div class="setrow"><div><h3>الحركة</h3><p>' +
      (MOTION.reduced() ? 'الجهاز طالب تقليل الحركة، وكنحترمو: كلشي كيبان دغيا بلا أنيميشن.' : 'كل الحركات بنوابض فيزيائية. إلا شعلتي «تقليل الحركة» فالجهاز، كيتوقفوا بوحدهم.') +
      '</p></div></div>' +
      '<div class="setrow"><div><h3>المختارين</h3><p>' + state.picked.size + ' تصميم محفوظ فهاد الجهاز.</p></div>' +
      '<button class="btn ghost" type="button" data-clear="1" style="min-height:40px">مسح</button></div>';
    openSheet();
  }

  /* ---------------- toast ---------------- */
  var toastTimer = 0;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2200);
  }

  /* ---------------- data ---------------- */
  function cache(list) {
    try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ designs: list })); } catch (e) {}
  }

  function load() {
    var cached = null;
    try { cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null'); } catch (e) {}
    if (cached && cached.designs && cached.designs.length) {
      state.designs = cached.designs;          /* old data stays on screen */
      state.loading = false;
      state.error = null;
      paintChips();
      render();
    } else {
      state.loading = true;
      showSkeleton();
    }

    fetch('assets/designs.json', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!data || !Array.isArray(data.designs) || !data.designs.length) throw new Error('empty');
        state.designs = data.designs;
        state.error = null;
        state.loading = false;
        cache(data.designs);
        paintChips();
        render();
        deepLink();
      })
      .catch(function (err) {
        state.loading = false;
        state.error = err;
        if (state.designs.length) {
          toast('ما قدرتش نحدّث، كنعرض ليك النسخة اللي عندي.');
          render();
        } else {
          render();
        }
      });
  }

  function deepLink() {
    var m = location.search.match(/[?&]d=([^&]+)/);
    if (!m) return;
    var id = decodeURIComponent(m[1]);
    if (byId(id)) openDesign(id);
  }

  /* ---------------- events ---------------- */
  chips.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cat]');
    if (!b) return;
    state.filter = b.getAttribute('data-cat');
    HAPTICS.fire('light');
    paintChips();
    render();
  });

  var qTimer = 0;
  q.addEventListener('input', function () {
    clearTimeout(qTimer);
    qTimer = setTimeout(function () {
      state.query = q.value || '';
      render();
    }, 140);
  });

  grid.addEventListener('click', function (e) {
    var pick = e.target.closest('[data-pick]');
    if (pick) { e.preventDefault(); togglePick(pick.getAttribute('data-pick'), pick); return; }
    var openBtn = e.target.closest('[data-open]');
    if (openBtn) { HAPTICS.fire('light'); openDesign(openBtn.getAttribute('data-open')); }
  });

  sheetBody.addEventListener('click', function (e) {
    var pick = e.target.closest('[data-pick]');
    if (pick) { togglePick(pick.getAttribute('data-pick'), pick); return; }
    var copy = e.target.closest('[data-copy]');
    if (copy) {
      var id = copy.getAttribute('data-copy');
      var url = location.origin + location.pathname + '?d=' + encodeURIComponent(id);
      var done = function () { HAPTICS.fire('light'); toast('تنسخ الرابط'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { toast('ما قدرتش ننسخ'); });
      else { toast('ما قدرتش ننسخ'); }
      return;
    }
    var t = e.target.closest('[data-toggle]');
    if (t) {
      var next = !HAPTICS.enabled();
      HAPTICS.setEnabled(next);
      t.setAttribute('aria-pressed', String(next));
      if (next) HAPTICS.fire('light');
      toast(next ? 'الاهتزاز مشعل' : 'الاهتزاز مطفي');
      return;
    }
    var clear = e.target.closest('[data-clear]');
    if (clear) {
      if (clear.getAttribute('data-armed') === '1') {
        state.picked.clear();
        try { savePicks(); } catch (err) { toast('ما قدرتش نمسح'); return; }
        paintPicks();
        HAPTICS.fire('warn');
        toast('تمسح كلشي');
        openSettings();
      } else {
        clear.setAttribute('data-armed', '1');
        clear.textContent = 'متأكد؟';
        HAPTICS.fire('warn');
      }
    }
  });

  pickedBtn.addEventListener('click', function () { setOnlyPicked(!state.onlyPicked); });
  $('#settingsBtn').addEventListener('click', function () { HAPTICS.fire('light'); openSettings(); });
  $('#settingsBtn2').addEventListener('click', function () { HAPTICS.fire('light'); openSettings(); });

  scrim.addEventListener('click', function () { closeSheet(0); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && open) closeSheet(0);
  });

  /* drag the sheet down from its handle — the release keeps the finger's speed */
  var grab = $('#grab');
  grab.addEventListener('pointerdown', function (e) {
    dragging = true;
    dragStart = e.clientY;
    dragT0 = performance.now();
    grab.setPointerCapture(e.pointerId);
    if (spring) spring.stop();
  });
  grab.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var dy = Math.max(0, e.clientY - dragStart);
    curY = dy;
    setY(curY);
  });
  grab.addEventListener('pointerup', function (e) {
    if (!dragging) return;
    dragging = false;
    var dy = Math.max(0, e.clientY - dragStart);
    var v = dy / Math.max(1, performance.now() - dragT0) * 1000;   /* px/s, downward */
    if (v > 550 || dy > sheetH * 0.34) closeSheet(v / 1000);
    else { springSheet(0, -v / 1000, function () { HAPTICS.fire('light'); }); }
  });

  window.addEventListener('resize', function () {
    if (!open) return;
    sheetH = sheetEl.getBoundingClientRect().height;
    if (curY > 0) { curY = sheetH; setY(curY); springSheet(0, 0); }
  });

  /* ---------------- go ---------------- */
  paintChips();
  load();
})();

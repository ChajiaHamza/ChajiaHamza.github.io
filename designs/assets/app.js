/* ============================================================
   app.js — the gallery
   Every design is four swappable parts: header, hero, body, foot.
   That is what makes two designs combinable in one preview.
   ============================================================ */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var grid = $('#grid'), chips = $('#chips'), q = $('#q'), stateBlock = $('#stateBlock');
  var sheetEl = $('#sheet'), sheetBody = $('#sheetBody'), scrim = $('#scrim'), toastEl = $('#toast');
  var pickedBtn = $('#pickedBtn'), pickedCount = $('#pickedCount');

  var PICK_KEY = 'hzm.designs.picks.v2';
  var CACHE_KEY = 'hzm.designs.cache.v2';

  var CATS = [
    { id: 'all', label: 'الكل' },
    { id: 'store', label: 'متاجر' },
    { id: 'clinic', label: 'صحة' },
    { id: 'food', label: 'مطاعم' },
    { id: 'service', label: 'خدمات' },
    { id: 'property', label: 'عقار وسيارات' },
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

  /* one content block per trade: brand, line, call to action, six items */
  var T = {
    droguerie: { brand: 'دروغيري النور', title: 'مواد التنظيف', sub: 'كلشي للدار بالجملة', cta: 'اطلب الآن', items: [['صابون سائل 5 ل', '45'], ['جاول 1 ل', '18'], ['مسحوق غسيل 3 كغ', '55'], ['معطر أرضيات', '22'], ['إسفنج 6 حبات', '12'], ['قفاف بلاستيك', '35']] },
    quincaillerie: { brand: 'أدوات البناء', title: 'حديد وأدوات', sub: 'كل ما تحتاجه الورشة', cta: 'اطلب', items: [['براغي 100 حبة', '25'], ['قفل باب', '60'], ['مثقاب كهربائي', '320'], ['سلك 2.5 مم', '180'], ['مطرقة', '75'], ['شريط قياس 5 م', '30']] },
    electronics: { brand: 'إلكترو تيسة', title: 'هواتف وإكسسوارات', sub: 'أسعار الجملة، توصيل لجميع المدن', cta: 'تسوّق الآن', items: [['سماعات لاسلكية', '249'], ['شاحن سريع', '89'], ['كابل Type-C', '35'], ['بطارية متنقلة', '199'], ['حافظة جلدية', '69'], ['حامل سيارة', '45']] },
    clothing: { brand: 'دار الأناقة', title: 'ملابس نسائية', sub: 'تشكيلة جديدة كل أسبوع', cta: 'تسوّق', items: [['قفطان صيفي', '450'], ['جلابة مطرزة', '380'], ['فستان سهرة', '620'], ['قميص قطني', '120'], ['سروال واسع', '180'], ['شال حريري', '95']] },
    perfume: { brand: 'MAISON NOIR', title: 'عطور ومستحضرات', sub: 'عطور أصلية ومستحضرات عناية', cta: 'اكتشف', items: [['عطر 50 مل', '340'], ['كريم وجه', '180'], ['زيت أرغان', '120'], ['ماء ورد', '60'], ['ماسك طين', '85'], ['سيروم فيتامين C', '210']] },
    furniture: { brand: 'أثاث الأصالة', title: 'أثاث منزلي', sub: 'تفصيل حسب الطلب', cta: 'اطلب', items: [['كنبة 3 مقاعد', '3200'], ['طاولة قهوة', '850'], ['كرسي خشبي', '420'], ['خزانة 4 أبواب', '2600'], ['سرير 160', '2100'], ['مكتب دراسة', '780']] },
    phones: { brand: 'فون زون', title: 'هواتف جديدة ومستعملة', sub: 'ضمان 6 أشهر', cta: 'شوف المتوفر', items: [['iPhone 13', '5400'], ['Redmi Note 12', '1750'], ['شاشة اصلية', '450'], ['بطارية بديلة', '180'], ['حماية زجاج', '40'], ['شاحن 20W', '120']] },
    grocery: { brand: 'بقالة الحي', title: 'مواد غذائية', sub: 'توصيل مجاني فوق 200 د.م', cta: 'اطلب', items: [['زيت 5 ل', '95'], ['دقيق 10 كغ', '70'], ['سكر 5 كغ', '42'], ['شاي 500 غ', '38'], ['أرز 5 كغ', '65'], ['حليب 1 ل', '9']] },
    jewelry: { brand: 'ذهب وألماس', title: 'مجوهرات', sub: 'مصنوعة يدوياً', cta: 'شوف التشكيلة', items: [['خاتم فضة', '480'], ['سلسلة ذهب', '2400'], ['حلق', '650'], ['سوار', '890'], ['طقم عروس', '5600'], ['خاتم خطوبة', '3100']] },
    clinic: { brand: 'عيادة النخيل', title: 'طب الأسنان', sub: 'أطباء متخصصون، حجز في نفس اليوم', cta: 'احجز موعد', items: [['تقويم الأسنان', '45 د'], ['تنظيف وتبييض', '30 د'], ['زراعة', '60 د'], ['حشو تجميلي', '30 د'], ['خلع جراحي', '40 د'], ['أشعة بانورامية', '20 د']] },
    doctor: { brand: 'د. أمين العلوي', title: 'طب عام', sub: 'استشارات وفحوصات', cta: 'احجز', items: [['استشارة', '150'], ['فحص شامل', '400'], ['متابعة', '100'], ['شهادة طبية', '80'], ['تحليل دم', '120'], ['تخطيط قلب', '200']] },
    lab: { brand: 'OULMANE', title: 'مختبر تركيبات الأسنان', sub: 'دقة في التفاصيل، تسليم في الوقت', cta: 'تواصل', items: [['تركيبة زيركون', '—'], ['طقم كامل', '—'], ['إصلاح تركيبة', '—'], ['طقم سيليكون', '—'], ['جسر ثابت', '—'], ['شمع تشخيصي', '—']] },
    cafe: { brand: 'مقهى الأصيل', title: 'قهوة مختصة', sub: 'مفتوح من 8:00 حتى 23:00', cta: 'اطلب', items: [['إسبريسو مزدوج', '18'], ['لاتيه', '24'], ['كرواسان', '15'], ['شاي بالنعناع', '12'], ['كابتشينو', '22'], ['تشيز كيك', '28']] },
    restaurant: { brand: 'دار الطاجين', title: 'مطبخ مغربي', sub: 'طاجين على الفخار، كل يوم', cta: 'احجز طاولة', items: [['طاجين لحم', '85'], ['كسكس', '70'], ['حريرة', '20'], ['بستيلة', '90'], ['مشاوي مشكلة', '120'], ['شاي وحلوة', '35']] },
    fastfood: { brand: 'BOLD BURGER', title: 'برغر وساندويتش', sub: 'توصيل في 20 دقيقة', cta: 'اطلب الآن', items: [['دوبل برغر', '55'], ['تشيكن برغر', '45'], ['بطاطس كبيرة', '20'], ['مشروب', '12'], ['كومبو عائلي', '150'], ['إضافة جبن', '8']] },
    barber: { brand: 'BARBER', title: 'حلاقة وعناية', sub: 'مواعيد من الاثنين إلى السبت', cta: 'احجز', items: [['حلاقة كاملة', '60'], ['تحديد اللحية', '30'], ['عناية بالوجه', '90'], ['صبغة', '120'], ['تنظيف بشرة', '70'], ['مساج', '100']] },
    salon: { brand: 'LAMAR', title: 'صالون نسائي', sub: 'حجز مسبق، فضاء هادئ', cta: 'احجزي', items: [['قص وتصفيف', '150'], ['صبغة', '320'], ['بروتين', '600'], ['مكياج سهرة', '400'], ['مانيكير', '90'], ['حلاقة حواجب', '40']] },
    gym: { brand: 'IRON GYM', title: 'تدريب شخصي', sub: 'مفتوح 6:00 - 23:00', cta: 'اشترك', items: [['اشتراك شهري', '250'], ['تدريب شخصي', '120'], ['حصص جماعية', '60'], ['برنامج تغذية', '300'], ['قياس بدني', '50'], ['ساونا', '40']] },
    delivery: { brand: 'توصيل سريع', title: 'توصيل داخل المدينة', sub: 'من 30 دقيقة', cta: 'اطلب', items: [['توصيل عادي', '15'], ['توصيل سريع', '25'], ['طرود كبيرة', '40'], ['طلبات المطاعم', '12'], ['داخل المدينة', '15'], ['خارج المدينة', '35']] },
    realestate: { brand: 'عقار المدينة', title: 'شقق للبيع والكراء', sub: 'بني ملال والضواحي', cta: 'شوف العروض', items: [['شقة 90 م²', '620000'], ['شقة 60 م²', '420000'], ['فيلا 200 م²', '1400000'], ['محل تجاري', '3000/شهر'], ['أرض 120 م²', '380000'], ['مكتب 40 م²', '2500/شهر']] },
    cars: { brand: 'AUTO PLUS', title: 'سيارات مستعملة', sub: 'فحص تقني مع كل سيارة', cta: 'شوف السيارات', items: [['Dacia Logan 2019', '98000'], ['Renault Clio 2018', '112000'], ['Peugeot 208 2020', '145000'], ['Hyundai i10 2017', '78000'], ['VW Golf 2016', '135000'], ['Fiat Tipo 2019', '105000']] },
    rentcar: { brand: 'كراء السيارات', title: 'كراء يومي', sub: 'بلا سائق، تأمين شامل', cta: 'احجز', items: [['Dacia Logan', '250/يوم'], ['Clio 5', '300/يوم'], ['Duster', '450/يوم'], ['فان 7 مقاعد', '600/يوم'], ['بسائق', '+200'], ['توصيل المطار', '150']] },
    architect: { brand: 'مكتب العمران', title: 'تصميم معماري', sub: 'دراسات ورخص البناء', cta: 'تواصل', items: [['تصميم فيلا', '—'], ['دراسة رخصة', '—'], ['تصميم داخلي', '—'], ['مخطط تنفيذي', '—'], ['متابعة ورش', '—'], ['استشارة', '—']] },
    portfolio: { brand: 'حمزة', title: 'كنصايب مواقع', sub: 'مواقع للمهنيين والمحلات', cta: 'تواصل معي', items: [['متجر إلكتروني', '2026'], ['موقع عيادة', '2026'], ['صفحة هبوط', '2025'], ['لوحة تحكم', '2025'], ['موقع مختبر', '2025'], ['متجر أزياء', '2025']] },
    landing: { brand: 'تطبيق', title: 'كلشي فبلاصة وحدة', sub: 'بلا تعقيد، وبلا اشتراك', cta: 'ابدأ الآن', items: [['سهل الاستعمال', ''], ['سريع على الموبايل', ''], ['دعم بالعربية', ''], ['بلا اشتراك', ''], ['نسخة تجريبية', ''], ['تركيب فوري', '']] }
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------------- parts ---------------- */
  var HD = {
    plain: function (c) { return '<b class="brand">' + esc(c.brand) + '</b><span class="nav"><i></i><i></i><i></i></span>'; },
    search: function (c) { return '<b class="brand">' + esc(c.brand) + '</b><span class="search">ابحث عن منتج…</span>'; },
    chips: function (c) { return '<b class="brand">' + esc(c.brand) + '</b><span class="chiprow"><span class="on">الكل</span><span>جديد</span><span>عروض</span></span>'; },
    glass: function (c) { return '<span class="navpill"><b>' + esc(c.brand) + '</b><span>القائمة</span></span>'; },
    cta: function (c) { return '<b class="brand">' + esc(c.brand) + '</b><span class="pill fill">' + esc(c.cta) + '</span>'; },
    tel: function (c) { return '<b class="brand">' + esc(c.brand) + '</b><span class="pill">اتصال</span>'; },
    logo: function (c) { return '<span class="mark"></span><b class="brand">' + esc(c.brand) + '</b>'; },
    duo: function (c) { return '<b class="brand">' + esc(c.brand) + '</b><span class="nav"><span>الرئيسية</span><span>الخدمات</span></span>'; },
    frame: function (c) {
      var lat = /^[\x00-\x7F]+$/.test(c.brand || '') ? ' lat' : '';
      return '<b class="brand' + lat + '">' + esc(c.brand) + '</b>';
    }
  };

  var HR = {
    big: function (c) { return '<span class="h">' + esc(c.title) + '</span><span class="rule"></span>'; },
    split: function (c) {
      return '<span class="txt"><span class="h">' + esc(c.title) + '</span><span class="sub">' + esc(c.sub) + '</span><span class="btn">' + esc(c.cta) + '</span></span><span class="art"></span>';
    },
    card: function (c) {
      return '<span class="h">' + esc(c.title) + '</span><span class="sub">' + esc(c.sub) + '</span><span class="btn">' + esc(c.cta) + '</span>';
    },
    center: function (c) { return '<span class="kick">' + esc(c.sub) + '</span><span class="h">' + esc(c.title) + '</span><span class="rule"></span>'; },
    mark: function (c) { return '<span class="big">' + esc(c.brand) + '</span><span class="sub">' + esc(c.sub) + '</span><span class="rule"></span>'; },
    banner: function (c) { return '<span class="h">' + esc(c.title) + '</span><span class="sub">' + esc(c.sub) + '</span>'; },
    poster: function (c) { return '<span class="kick">' + esc(c.title) + '</span><span class="big">' + esc(c.brand) + '</span>'; },
    stat: function (c) {
      return '<span class="h">' + esc(c.title) + '</span><span class="sub">' + esc(c.sub) + '</span>' +
        '<span class="stats"><span class="st"><b>4.9</b>تقييم</span><span class="st"><b>24h</b>توصيل</span></span>';
    },
    none: function () { return ''; }
  };

  var BD = {
    cards3: function (c) {
      return c.items.slice(0, 3).map(function (it) {
        return '<span class="c"><span class="art"></span><span class="n">' + esc(it[0]) + '</span><b class="p">' + (it[1] ? esc(it[1]) + ' د.م' : '') + '</b></span>';
      }).join('');
    },
    grid6: function (c) {
      return c.items.slice(0, 6).map(function (it) {
        return '<span class="c"><span class="art"><i>+</i></span><span class="n">' + esc(it[0]) + '</span><b class="p">' + (it[1] ? esc(it[1]) + ' د.م' : '') + '</b></span>';
      }).join('');
    },
    list3: function (c) {
      return c.items.slice(0, 4).map(function (it) {
        return '<span class="row"><span>' + esc(it[0]) + '</span><span class="dots"></span><b>' + (it[1] ? esc(it[1]) + ' د.م' : '—') + '</b></span>';
      }).join('');
    },
    rows: function (c) {
      return c.items.slice(0, 4).map(function (it) {
        return '<span class="row"><span class="dot"></span><span>' + esc(it[0]) + '</span><i>›</i></span>';
      }).join('');
    },
    tiles2: function (c) {
      return c.items.slice(0, 2).map(function (it) {
        return '<span class="t"><span class="art"></span><b>' + esc(it[0]) + '</b><span>' + (it[1] ? esc(it[1]) + ' د.م' : 'متوفر') + '</span></span>';
      }).join('');
    },
    gallery: function (c) {
      return '<span class="art"></span><span class="art"></span><span class="art"></span>';
    },
    hours: function (c) {
      return '<span class="row"><span>الاثنين - الجمعة</span><span>9:00 - 19:00</span></span>' +
        '<span class="row"><span>السبت</span><span>9:00 - 14:00</span></span>' +
        '<span class="row"><span>الأحد</span><span>مغلق</span></span>' +
        '<span class="row"><span>العنوان</span><span>' + esc(c.brand) + '</span></span>';
    },
    quote: function (c) {
      return '<span class="stars">★★★★★</span><span class="q">«خدمة سريعة والجودة عالية. تعاملت معهم مرتين وكان كلشي مزيان.»</span><span class="who">— زبون من ' + esc(c.brand) + '</span>';
    },
    steps: function (c) {
      return '<span class="s"><span class="num">1</span><span>اختار اللي بغيتي</span></span>' +
        '<span class="s"><span class="num">2</span><span>صيفط الطلب فواتساب</span></span>' +
        '<span class="s"><span class="num">3</span><span>توصيل حتى للباب</span></span>';
    },
    price: function (c) {
      return '<span class="tier"><span>أساسي</span><b>' + esc(c.items[0][1] || '199') + ' د.م</b><span>شهر واحد</span></span>' +
        '<span class="tier hot"><span>كامل</span><b>' + esc(c.items[1][1] || '499') + ' د.م</b><span>3 أشهر</span></span>';
    }
  };

  var FT = {
    cta: function (c) { return esc(c.cta); },
    strip: function (c) { return 'اطلب فواتساب'; },
    line: function (c) { return '<span>' + esc(c.brand) + '</span><span>واتساب · 06 00 00 00 00</span>'; },
    bar: function (c) { return '<span class="b1">' + esc(c.cta) + '</span><span class="b2">اتصال</span>'; },
    none: function () { return ''; }
  };

  var PART_KEYS = { hd: HD, hr: HR, bd: BD, ft: FT };

  function tokens(t) {
    return '--bg:' + t.bg + ';--surface:' + t.surface + ';--text:' + t.text + ';--muted:' + t.muted +
      ';--accent:' + t.accent + ';--accentText:' + t.accentText + ';--line:' + t.line +
      ';--radius:' + t.radius + ';--ff:' + (FONTS[t.font] || FONTS.sans);
  }

  function content(d) {
    var t = T[d.trade] || T.landing;
    return { brand: d.brand || t.brand, title: d.title || t.title, sub: t.sub, cta: t.cta, items: t.items };
  }

  function mockHTML(d) {
    var c = content(d), p = d.parts || {};
    var cls = 'm' + (d.t.glow ? ' glassy' : '') + (d.t.hard ? ' hard' : '');
    return '<span class="shot" style="' + tokens(d.t) + '">' +
      (d.t.glow ? '<span class="gl-bg"></span>' : '') +
      '<span class="' + cls + '">' +
      '<span class="z z-hd h-' + p.hd + '">' + HD[p.hd](c) + '</span>' +
      (p.hr && p.hr !== 'none' ? '<span class="z z-hr v-' + p.hr + '">' + HR[p.hr](c) + '</span>' : '') +
      '<span class="z z-bd b-' + p.bd + '">' + BD[p.bd](c) + '</span>' +
      (p.ft && p.ft !== 'none' ? '<span class="z z-ft f-' + p.ft + '">' + FT[p.ft](c) + '</span>' : '') +
      '</span></span>';
  }

  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.5 5.4 5.9.8-4.3 4.1 1.1 5.8L12 16.9l-5.2 2.8 1.1-5.8L3.6 9.8l5.9-.8z"/></svg>';
  var SKELETON = '<div class="card skcard" aria-hidden="true"><div class="shotwrap"><div class="sk shot-sk"></div></div><div class="meta"><div class="metatxt"><div class="sk line w70"></div><div class="sk line w40"></div></div></div></div>';

  var state = { designs: [], filter: 'all', query: '', onlyPicked: false, loading: true, error: null, picked: new Set() };
  try {
    var saved = JSON.parse(localStorage.getItem(PICK_KEY) || '[]');
    if (Array.isArray(saved)) saved.forEach(function (id) { state.picked.add(id); });
  } catch (e) {}

  /* carry over picks made on the first version of the page */
  if (!state.picked.size) {
    try {
      var oldPicks = JSON.parse(localStorage.getItem('hzm.designs.picks.v1') || '[]');
      if (Array.isArray(oldPicks) && oldPicks.length) {
        oldPicks.forEach(function (id) { state.picked.add(id); });
        savePicks();
      }
    } catch (e) {}
  }

  function byId(id) {
    for (var i = 0; i < state.designs.length; i++) if (state.designs[i].id === id) return state.designs[i];
    return null;
  }

  /* a saved combination behaves like one design */
  function resolve(id) {
    if (id.indexOf('+') === -1) return byId(id);
    var parts = id.split('+');
    var a = byId(parts[0]), b = byId(parts[1]);
    if (!a || !b) return null;
    return {
      id: id, combo: true, name: a.name + ' + ' + b.name, cat: a.cat, trade: a.trade,
      tags: ['دمج'], t: a.t, brand: a.brand, title: a.title,
      note: 'دمج: الهيدر والهيرو من «' + a.name + '»، والكروت من «' + b.name + '».',
      parts: { hd: a.parts.hd, hr: a.parts.hr, bd: b.parts.bd, ft: a.parts.ft }
    };
  }

  function filtered() {
    var qq = state.query.trim().toLowerCase();
    return state.designs.filter(function (d) {
      if (state.onlyPicked && !state.picked.has(d.id)) return false;
      if (state.filter !== 'all' && d.cat !== state.filter) return false;
      if (!qq) return true;
      var hay = [d.name, d.note, CATNAME[d.cat], (d.tags || []).join(' '), d.brand, d.title, T[d.trade] ? T[d.trade].brand : ''].join(' ').toLowerCase();
      return hay.indexOf(qq) !== -1;
    });
  }

  function cardHTML(id) {
    var d = resolve(id);
    if (!d) return '';
    var picked = state.picked.has(id);
    return '<article class="card' + (picked ? ' picked' : '') + '" data-id="' + esc(id) + '">' +
      '<button class="shotwrap" type="button" data-open="' + esc(id) + '" aria-label="شوف ' + esc(d.name) + '">' + mockHTML(d) + '</button>' +
      '<div class="meta"><div class="metatxt"><h3>' + esc(d.name) + '</h3><p><span class="cat">' + esc(CATNAME[d.cat] || '') + '</span><span class="tags"> · ' + esc((d.tags || []).join(' · ')) + '</span></p></div>' +
      '<button class="pick" type="button" data-pick="' + esc(id) + '" aria-pressed="' + picked + '" aria-label="اختر ' + esc(d.name) + '">' + STAR + '</button></div>' +
      '</article>';
  }

  function showSkeleton() {
    grid.innerHTML = new Array(6).fill(SKELETON).join('');
    grid.setAttribute('aria-busy', 'true');
    stateBlock.hidden = true;
  }

  function showState(title, text, label, action) {
    stateBlock.hidden = false;
    stateBlock.innerHTML = '<h2>' + esc(title) + '</h2><p>' + esc(text) + '</p><button class="btn" type="button" id="stateAction">' + esc(label) + '</button>';
    var b = $('#stateAction');
    if (b && action) b.addEventListener('click', function () { HAPTICS.fire('light'); action(); });
  }

  function render() {
    if (state.loading) { showSkeleton(); return; }
    if (state.error && !state.designs.length) {
      grid.innerHTML = ''; grid.setAttribute('aria-busy', 'false');
      showState('ما قدرتش نحمّل التصاميم', 'تحقق من الاتصال، ومن بعد عاود جرّب.', 'عاود', load);
      return;
    }
    var ids = filtered().map(function (d) { return d.id; });
    if (state.onlyPicked) {
      Array.from(state.picked).forEach(function (id) { if (ids.indexOf(id) === -1 && resolve(id)) ids.push(id); });
    }
    grid.setAttribute('aria-busy', 'false');
    if (!ids.length) {
      grid.innerHTML = '';
      if (state.onlyPicked) showState('ما زال ما ختاريتي حتى تصميم', 'دوز على النجمة فوق أي تصميم باش تحفظو هنا.', 'شوف كل التصاميم', function () { setOnlyPicked(false); });
      else showState('ما لقيتش نتائج', 'ما كاينش تصميم بهاد الاسم ولا بهاد التصنيف.', 'حيد الفلتر', function () { q.value = ''; state.query = ''; state.filter = 'all'; paintChips(); render(); });
      return;
    }
    stateBlock.hidden = true;
    grid.innerHTML = ids.map(cardHTML).join('');
    paintPicks();
  }

  function paintChips() {
    chips.innerHTML = CATS.map(function (c) {
      var n = c.id === 'all' ? state.designs.length : state.designs.filter(function (d) { return d.cat === c.id; }).length;
      var badge = state.designs.length ? '<b>' + n + '</b>' : '';
      return '<button class="chip" type="button" data-cat="' + c.id + '" aria-pressed="' + (state.filter === c.id) + '">' + esc(c.label) + badge + '</button>';
    }).join('');
  }

  function savePicks() {
    var arr = Array.from(state.picked);
    localStorage.setItem(PICK_KEY, JSON.stringify(arr));
    var back = JSON.parse(localStorage.getItem(PICK_KEY) || '[]');
    if (!Array.isArray(back) || back.length !== arr.length) throw new Error('verify failed');
  }

  function paintPicks() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-pick]'), function (b) {
      var id = b.getAttribute('data-pick');
      var on = state.picked.has(id);
      b.setAttribute('aria-pressed', String(on));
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
    MOTION.springTo({ from: 0.7, to: 1, spring: MOTION.SPRINGS.pop,
      onUpdate: function (v) { el.style.transform = 'scale(' + v + ')'; },
      onDone: function () { el.style.transform = ''; } });
  }

  function togglePick(id, sourceEl) {
    var had = state.picked.has(id);
    if (had) state.picked.delete(id); else state.picked.add(id);
    paintPicks();
    HAPTICS.fire('light');
    pop(sourceEl && sourceEl.classList.contains('pick') ? sourceEl : document.querySelector('.pick[data-pick="' + id + '"]'));
    try { savePicks(); }
    catch (err) {
      if (had) state.picked.add(id); else state.picked.delete(id);
      paintPicks();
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
      springSheet(0, 0, function () { HAPTICS.fire('light'); });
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

  function swatches(t) {
    return [t.bg, t.accent, t.text].map(function (c) { return '<span class="sw" style="background:' + c + '"></span>'; }).join('');
  }

  function openDesign(id) {
    sheetBody.removeAttribute('data-a');
    var d = resolve(id);
    if (!d) return;
    var picked = state.picked.has(id);
    sheetBody.innerHTML =
      '<div class="sheet-shot">' + mockHTML(d) + '</div>' +
      '<div><h2 id="sheetTitle">' + esc(d.name) + '</h2><p class="sub">' + esc(CATNAME[d.cat] || '') + (d.combo ? ' · دمج' : '') + '</p></div>' +
      '<p class="note">' + esc(d.note) + '</p>' +
      '<div class="rowmeta"><span class="swatches">' + swatches(d.t) + '</span>' +
      (d.tags || []).map(function (t) { return '<span class="tagpill">' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<div class="actions"><button class="btn" type="button" data-pick="' + esc(id) + '" aria-pressed="' + picked + '">' + (picked ? 'مختار ✓' : 'اختر هاد الديزاين') + '</button></div>' +
      '<div class="actions2">' +
      '<button class="btn ghost" type="button" data-compose="' + esc(id) + '">دمج مع تصميم آخر</button>' +
      '<button class="btn ghost" type="button" data-copy="' + esc(id) + '">نسخ الرابط</button></div>';
    openSheet();
    if (history.replaceState) history.replaceState(null, '', '?d=' + encodeURIComponent(id));
  }

  function openCompose(aId) {
    var a = resolve(aId);
    if (!a) return;
    var rows = state.designs.filter(function (d) { return d.id !== aId; }).map(function (d) {
      return '<button class="pickrow" type="button" data-combine="' + esc(d.id) + '">' +
        '<span class="thumb">' + mockHTML(d) + '</span>' +
        '<span class="picktxt"><b>' + esc(d.name) + '</b><span>' + esc(CATNAME[d.cat] || '') + ' · ' + esc((d.tags || []).slice(0, 2).join(' · ')) + '</span></span>' +
        '</button>';
    }).join('');
    sheetBody.setAttribute('data-a', aId);
    sheetBody.innerHTML = '<h2 id="sheetTitle">دمج</h2>' +
      '<p class="note">اختار تصميم آخر: الكروت واللائحة كيجيو منو، والهيدر والألوان كيبقاو من «' + esc(a.name) + '».</p>' +
      '<div class="picklist">' + rows + '</div>';
    openSheet();
  }

  function showCombo(aId, bId) {
    sheetBody.removeAttribute('data-a');
    var id = aId + '+' + bId;
    var d = resolve(id);
    if (!d) return;
    var picked = state.picked.has(id);
    sheetBody.innerHTML =
      '<div class="sheet-shot">' + mockHTML(d) + '</div>' +
      '<div><h2 id="sheetTitle">' + esc(d.name) + '</h2><p class="sub">' + esc(CATNAME[d.cat] || '') + ' · دمج</p></div>' +
      '<p class="note">' + esc(d.note) + '</p>' +
      '<div class="actions"><button class="btn" type="button" data-pick="' + esc(id) + '" aria-pressed="' + picked + '">' + (picked ? 'مختار ✓' : 'اختر هاد الدمج') + '</button></div>' +
      '<div class="actions2"><button class="btn ghost" type="button" data-compose="' + esc(aId) + '">بدّل التصميم الثاني</button>' +
      '<button class="btn ghost" type="button" data-copy="' + esc(id) + '">نسخ الرابط</button></div>';
    if (history.replaceState) history.replaceState(null, '', '?d=' + encodeURIComponent(id));
  }

  function openSettings() {
    sheetBody.removeAttribute('data-a');
    var on = HAPTICS.enabled();
    sheetBody.innerHTML =
      '<h2 id="sheetTitle">الإعدادات</h2>' +
      '<div class="setrow"><div><h3>الاهتزاز</h3><p>' +
      (HAPTICS.supported ? 'اهتزاز خفيف عند الاختيار، ووقت ما الكارتيلا كتطيح فبلاصتها.' : 'المتصفح هذا ما كيدعمش الاهتزاز، والزر غادي يبقى بلا مفعول.') +
      '</p></div><button class="switch" type="button" data-toggle="haptics" aria-pressed="' + on + '" aria-label="تشغيل الاهتزاز"><i></i></button></div>' +
      (HAPTICS.blockedOnIOS ? '<div class="setrow"><div><h3>iPhone</h3><p>فمتصفحات iPhone (Safari وChrome) الاهتزاز ما كيخدمش أصلا. ما غاديش نفبرك ليك اهتزاز كاين.</p></div></div>' : '') +
      '<div class="setrow"><div><h3>الحركة</h3><p>' +
      (MOTION.reduced() ? 'الجهاز طالب تقليل الحركة، وكنحترمو: كلشي كيبان دغيا بلا أنيميشن.' : 'كل الحركات بنوابض فيزيائية. إلا شعلتي «تقليل الحركة» فالجهاز، كيتوقفوا بوحدهم.') +
      '</p></div></div>' +
      '<div class="setrow"><div><h3>المختارين</h3><p>' + state.picked.size + ' تصميم محفوظ فهاد الجهاز.</p></div>' +
      '<button class="btn ghost" type="button" data-clear="1" style="min-height:40px">مسح</button></div>';
    openSheet();
  }

  var toastTimer = 0;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2200);
  }

  function load() {
    var cached = null;
    try { cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null'); } catch (e) {}
    if (cached && cached.designs && cached.designs.length) {
      state.designs = cached.designs;
      state.loading = false; state.error = null;
      paintChips(); render();
    } else { state.loading = true; showSkeleton(); }

    fetch('assets/designs.json', { cache: 'no-store' })
      .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
      .then(function (data) {
        if (!data || !Array.isArray(data.designs) || !data.designs.length) throw new Error('empty');
        state.designs = data.designs;
        state.error = null; state.loading = false;
        try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ designs: data.designs })); } catch (e) {}
        paintChips(); render(); deepLink();
      })
      .catch(function (err) {
        state.loading = false; state.error = err;
        if (state.designs.length) { toast('ما قدرتش نحدّث، كنعرض ليك النسخة اللي عندي.'); render(); }
        else render();
      });
  }

  function deepLink() {
    var m = location.search.match(/[?&]d=([^&]+)/);
    if (!m) return;
    var id = decodeURIComponent(m[1]);
    if (resolve(id)) openDesign(id);
  }

  /* ---------------- events ---------------- */
  chips.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cat]');
    if (!b) return;
    state.filter = b.getAttribute('data-cat');
    HAPTICS.fire('light');
    paintChips(); render();
  });

  var qTimer = 0;
  q.addEventListener('input', function () {
    clearTimeout(qTimer);
    qTimer = setTimeout(function () { state.query = q.value || ''; render(); }, 140);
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
    var comp = e.target.closest('[data-compose]');
    if (comp) { HAPTICS.fire('light'); openCompose(comp.getAttribute('data-compose')); return; }
    var comb = e.target.closest('[data-combine]');
    if (comb) {
      var aId = sheetBody.getAttribute('data-a') || '';
      HAPTICS.fire('light');
      showCombo(aId, comb.getAttribute('data-combine'));
      return;
    }
    var copy = e.target.closest('[data-copy]');
    if (copy) {
      var id = copy.getAttribute('data-copy');
      var url = location.origin + location.pathname + '?d=' + encodeURIComponent(id);
      var done = function () { HAPTICS.fire('light'); toast('تنسخ الرابط'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { toast('ما قدرتش ننسخ'); });
      else toast('ما قدرتش ننسخ');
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
        paintPicks(); HAPTICS.fire('warn'); toast('تمسح كلشي'); openSettings();
      } else { clear.setAttribute('data-armed', '1'); clear.textContent = 'متأكد؟'; HAPTICS.fire('warn'); }
    }
  });

  pickedBtn.addEventListener('click', function () { setOnlyPicked(!state.onlyPicked); });
  $('#settingsBtn').addEventListener('click', function () { HAPTICS.fire('light'); openSettings(); });
  $('#settingsBtn2').addEventListener('click', function () { HAPTICS.fire('light'); openSettings(); });
  scrim.addEventListener('click', function () { closeSheet(0); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) closeSheet(0); });

  var grab = $('#grab');
  grab.addEventListener('pointerdown', function (e) {
    dragging = true; dragStart = e.clientY; dragT0 = performance.now();
    grab.setPointerCapture(e.pointerId);
    if (spring) spring.stop();
  });
  grab.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    curY = Math.max(0, e.clientY - dragStart);
    setY(curY);
  });
  grab.addEventListener('pointerup', function (e) {
    if (!dragging) return;
    dragging = false;
    var dy = Math.max(0, e.clientY - dragStart);
    var v = dy / Math.max(1, performance.now() - dragT0) * 1000;
    if (v > 550 || dy > sheetH * 0.34) closeSheet(v / 1000);
    else springSheet(0, -v / 1000, function () { HAPTICS.fire('light'); });
  });

  window.addEventListener('resize', function () {
    if (!open) return;
    sheetH = sheetEl.getBoundingClientRect().height;
    if (curY > 0) { curY = sheetH; setY(curY); springSheet(0, 0); }
  });

  paintChips();
  load();
})();

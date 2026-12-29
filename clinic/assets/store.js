/* ==========================================================================
   مركز الشفاء الطبي — طبقة البيانات المشتركة بين الموقع ولوحة الإدارة
   كل التعديلات تُحفظ في متصفح الجهاز (localStorage) وتُطبّق على الموقع فوراً.
   ========================================================================== */
(function (global) {
  'use strict';

  var SITE_KEY = 'shifa.site.v2';
  var APPTS_KEY = 'shifa.appts.v2';
  var CODE_KEY = 'shifa.code.v2';

  /* ------------------------------------------------------------------
     التصاميم — مأخوذة من معرض الديزاينات (designs.json) وموافقة للعيادات
     ------------------------------------------------------------------ */
  var DESIGNS = [
    {
      id: 'clinic-royal', name: 'ملكي هادئ', hero: 'soft',
      note: 'أزرق ملكي على أبيض، بطاقات ناعمة وأزرار كبيرة. الأنسب لعيادات الأسنان والمراكز الطبية.',
      t: { bg: '#F7F9FC', surface: '#FFFFFF', text: '#0F1B2D', muted: '#6B7A90', accent: '#1D4ED8', accentText: '#FFFFFF', line: 'rgba(15,27,45,.10)', radius: '20px', font: 'sans' }
    },
    {
      id: 'clinic-green', name: 'أخضر طبي', hero: 'soft',
      note: 'أخضر طبي عميق، هدوء وثقة. مناسب للعلاج الطبيعي والتغذية والطب العام.',
      t: { bg: '#F4FAF6', surface: '#FFFFFF', text: '#10231B', muted: '#5F7D6E', accent: '#0F766E', accentText: '#FFFFFF', line: 'rgba(16,35,27,.10)', radius: '18px', font: 'sans' }
    },
    {
      id: 'clinic-dark', name: 'داكن راقي', hero: 'glass',
      note: 'داكن مع سماوي فاتح، يبان غالي ومختلف على العيادات البيضاء. مناسب للجلدية والتجميل.',
      t: { bg: '#0E1418', surface: '#161E24', text: '#E8F1F6', muted: '#8FA3AE', accent: '#7DD3FC', accentText: '#06222E', line: 'rgba(232,241,246,.14)', radius: '16px', font: 'sans' }
    },
    {
      id: 'clinic-gold', name: 'ذهبي للمختبرات', hero: 'plain',
      note: 'ذهبي هادئ وخط نسخي أنيق، مناسب للمختبرات وخدمات الأسنان الدقيقة.',
      t: { bg: '#FBF8F2', surface: '#FFFDF9', text: '#2B241A', muted: '#8A7B62', accent: '#B08442', accentText: '#FFFFFF', line: 'rgba(176,132,66,.30)', radius: '4px', font: 'serif' }
    },
    {
      id: 'clinic-clean-teal', name: 'تركوازي نظيف', hero: 'soft',
      note: 'أبيض وتركوازي هادئ، أزرار واضحة وكاردات دائرية. مناسب لعيادة عامة أو مركز علاج طبيعي.',
      t: { bg: '#F4FBFA', surface: '#FFFFFF', text: '#0B2E2B', muted: '#5F7D79', accent: '#0F766E', accentText: '#FFFFFF', line: 'rgba(11,46,43,.12)', radius: '20px', font: 'sans' }
    },
    {
      id: 'clinic-dental-sky', name: 'سماوي الأسنان', hero: 'soft',
      note: 'أزرق سماوي فاتح وزوايا كبيرة، إحساس ناعم ومريح. مناسب لعيادات الأسنان والتجميل.',
      t: { bg: '#EFF7FF', surface: '#FFFFFF', text: '#102A43', muted: '#5B7A99', accent: '#0284C7', accentText: '#FFFFFF', line: 'rgba(16,42,67,.12)', radius: '22px', font: 'sans' }
    },
    {
      id: 'clinic-calm-sage', name: 'مريمية هادئة', hero: 'plain',
      note: 'أخضر مريمي وبيج مع مساحات واسعة. مناسب لعيادة متعددة التخصصات أو تغذية.',
      t: { bg: '#F6F7F1', surface: '#FFFFFF', text: '#24301F', muted: '#6B7A63', accent: '#4D7C0F', accentText: '#FFFFFF', line: 'rgba(36,48,31,.13)', radius: '18px', font: 'sans' }
    },
    {
      id: 'clinic-night-care', name: 'رعاية ليلية', hero: 'glass',
      note: 'كحلي داكن وأخضر نعناعي، رقم الهاتف بارز وحدود مضيئة. مناسب لخدمات الطوارئ والعيادات الليلية.',
      t: { bg: '#07111F', surface: '#0D1B2E', text: '#EDF6FF', muted: '#9AB2C8', accent: '#34D399', accentText: '#04150E', line: 'rgba(237,246,255,.14)', radius: '16px', font: 'sans' }
    },
    {
      id: 'landing-local', name: 'محلي بسيط', hero: 'plain',
      note: 'أبيض نظيف وأخضر زمردي، بسيط وسريع. مناسب لعيادة عامة أو مركز تحاليل.',
      t: { bg: '#FFFFFF', surface: '#F6F8F7', text: '#14201B', muted: '#6B7A73', accent: '#059669', accentText: '#FFFFFF', line: 'rgba(20,32,27,.12)', radius: '12px', font: 'sans' }
    },
    {
      id: 'store-warm', name: 'دافئ وبسيط', hero: 'plain',
      note: 'كريمي وبرتقالي محروق، قريب من الناس. مناسب لعيادات الأحياء والقاعات الصغيرة.',
      t: { bg: '#FBF7F1', surface: '#FFFFFF', text: '#2A211B', muted: '#8A7A6C', accent: '#C2410C', accentText: '#FFFFFF', line: 'rgba(42,33,27,.12)', radius: '14px', font: 'sans' }
    },
    {
      id: 'folio-sand', name: 'رملي', hero: 'plain',
      note: 'رملي هادئ بخط نسخي، طابع ورقي راقٍ. مناسب للمختبرات والاستشارات الخاصة.',
      t: { bg: '#F3EEE7', surface: '#FFFDFA', text: '#2A2320', muted: '#857A70', accent: '#A65A2E', accentText: '#FFFFFF', line: 'rgba(42,35,32,.14)', radius: '10px', font: 'serif' }
    },
    {
      id: 'store-glass-blue', name: 'زجاج أزرق', hero: 'glass',
      note: 'داكن أزرق بلمسة زجاجية، عصري وتقني. مناسب لمراكز الأشعة والتحاليل الحديثة.',
      t: { bg: '#0E1A2B', surface: '#16263C', text: '#EAF2FF', muted: '#9DB1C9', accent: '#3B82F6', accentText: '#06222F', line: 'rgba(234,242,255,.18)', radius: '18px', font: 'sans' }
    }
  ];


  /* ---------------- الخطوط (Google Fonts المجانية) ---------------- */
  var FONTS_AR = [
    { id: 'Alexandria', name: 'الإسكندرية', cat: 'حديث', w: '400;600;700' },
    { id: 'Cairo', name: 'القاهرة', cat: 'حديث', w: '400;600;700' },
    { id: 'Tajawal', name: 'تجوّل', cat: 'حديث', w: '400;500;700' },
    { id: 'Almarai', name: 'المراعي', cat: 'حديث', w: '400;700' },
    { id: 'IBM Plex Sans Arabic', name: 'IBM بلكس عربي', cat: 'حديث', w: '400;600;700' },
    { id: 'Noto Sans Arabic', name: 'نوتو سانس عربي', cat: 'حديث', w: '400;600;700' },
    { id: 'Readex Pro', name: 'ريدكس برو', cat: 'حديث', w: '400;600;700' },
    { id: 'Rubik', name: 'روبيك', cat: 'حديث', w: '400;600;700' },
    { id: 'Mada', name: 'مدى', cat: 'حديث', w: '400;600;700' },
    { id: 'Changa', name: 'شنقا', cat: 'حديث', w: '400;600;700' },
    { id: 'El Messiri', name: 'المسيري', cat: 'حديث', w: '400;600;700' },
    { id: 'Kufam', name: 'كوفام', cat: 'حديث', w: '400;600;700' },
    { id: 'Lemonada', name: 'ليموندا', cat: 'حديث', w: '400;600' },
    { id: 'Marhey', name: 'مرحّي', cat: 'حديث', w: '400;600' },
    { id: 'Baloo Bhaijaan 2', name: 'بالو بهيجان', cat: 'حديث', w: '400;600;700' },
    { id: 'Noto Kufi Arabic', name: 'نوتو كوفي', cat: 'كوفي', w: '400;600;700' },
    { id: 'Reem Kufi', name: 'ريم كوفي', cat: 'كوفي', w: '400;600;700' },
    { id: 'Noto Naskh Arabic', name: 'نوتو نسخ', cat: 'نسخ', w: '400;600;700' },
    { id: 'Amiri', name: 'أميري', cat: 'نسخ', w: '400;700' },
    { id: 'Scheherazade New', name: 'شهرزاد', cat: 'نسخ', w: '400;700' },
    { id: 'Lateef', name: 'لطيف', cat: 'نسخ', w: '400;700' },
    { id: 'Harmattan', name: 'هرمتان', cat: 'نسخ', w: '400;700' },
    { id: 'Markazi Text', name: 'مركزي', cat: 'نسخ', w: '400;600;700' },
    { id: 'Mirza', name: 'ميرزا', cat: 'نسخ', w: '400;700' },
    { id: 'Aref Ruqaa', name: 'عارف رقعة', cat: 'مزخرف', w: '400;700' },
    { id: 'Lalezar', name: 'لاله زار', cat: 'مزخرف', w: '400' },
    { id: 'Rakkas', name: 'رقّاص', cat: 'مزخرف', w: '400' },
    { id: 'Katibeh', name: 'كاتبه', cat: 'مزخرف', w: '400' },
    { id: 'Jomhuria', name: 'جمهورية', cat: 'مزخرف', w: '400' }
  ];
  var FONTS_LAT = [
    { id: 'Inter', name: 'Inter', cat: 'Sans', w: '400;500;600;700' },
    { id: 'Poppins', name: 'Poppins', cat: 'Sans', w: '400;500;600;700' },
    { id: 'Montserrat', name: 'Montserrat', cat: 'Sans', w: '400;500;600;700' },
    { id: 'Manrope', name: 'Manrope', cat: 'Sans', w: '400;500;600;700' },
    { id: 'Roboto', name: 'Roboto', cat: 'Sans', w: '400;500;700' },
    { id: 'Lato', name: 'Lato', cat: 'Sans', w: '400;700' },
    { id: 'Open Sans', name: 'Open Sans', cat: 'Sans', w: '400;600;700' },
    { id: 'Nunito Sans', name: 'Nunito Sans', cat: 'Sans', w: '400;600;700' },
    { id: 'Work Sans', name: 'Work Sans', cat: 'Sans', w: '400;500;600;700' },
    { id: 'DM Sans', name: 'DM Sans', cat: 'Sans', w: '400;500;700' },
    { id: 'Raleway', name: 'Raleway', cat: 'Sans', w: '400;500;600;700' },
    { id: 'Source Sans 3', name: 'Source Sans 3', cat: 'Sans', w: '400;600;700' },
    { id: 'Fira Sans', name: 'Fira Sans', cat: 'Sans', w: '400;500;600;700' },
    { id: 'Barlow', name: 'Barlow', cat: 'Sans', w: '400;500;600;700' },
    { id: 'Karla', name: 'Karla', cat: 'Sans', w: '400;500;700' },
    { id: 'Mulish', name: 'Mulish', cat: 'Sans', w: '400;600;700' },
    { id: 'Outfit', name: 'Outfit', cat: 'Sans', w: '400;500;600;700' },
    { id: 'Space Grotesk', name: 'Space Grotesk', cat: 'Sans', w: '400;500;700' },
    { id: 'Plus Jakarta Sans', name: 'Plus Jakarta Sans', cat: 'Sans', w: '400;500;600;700' },
    { id: 'Figtree', name: 'Figtree', cat: 'Sans', w: '400;600;700' },
    { id: 'Sora', name: 'Sora', cat: 'Sans', w: '400;600;700' },
    { id: 'Urbanist', name: 'Urbanist', cat: 'Sans', w: '400;600;700' },
    { id: 'Quicksand', name: 'Quicksand', cat: 'Sans', w: '400;500;600;700' },
    { id: 'Playfair Display', name: 'Playfair Display', cat: 'Serif', w: '400;600;700' },
    { id: 'Lora', name: 'Lora', cat: 'Serif', w: '400;600;700' },
    { id: 'Merriweather', name: 'Merriweather', cat: 'Serif', w: '400;700' },
    { id: 'Bitter', name: 'Bitter', cat: 'Serif', w: '400;600;700' },
    { id: 'Libre Baskerville', name: 'Libre Baskerville', cat: 'Serif', w: '400;700' },
    { id: 'Cormorant Garamond', name: 'Cormorant Garamond', cat: 'Serif', w: '400;600;700' }
  ];

  /* لوحات ألوان جاهزة: أساسية، ثانوية، خلفية */
  var PALETTES = [
    { id: 'royal', name: 'أزرق ملكي', accent: '#1D4ED8', accent2: '#0E7490', bg: '#F6F8FC' },
    { id: 'calm', name: 'أخضر هادئ', accent: '#0F766E', accent2: '#65A30D', bg: '#F5FAF8' },
    { id: 'sage', name: 'مريمي', accent: '#4D7C5F', accent2: '#A16207', bg: '#F7F6F1' },
    { id: 'sky', name: 'سماوي', accent: '#0284C7', accent2: '#4F46E5', bg: '#F3F9FE' },
    { id: 'plum', name: 'عنابي', accent: '#9D174D', accent2: '#7C3AED', bg: '#FDF6F9' },
    { id: 'sand', name: 'رملي', accent: '#A65A2E', accent2: '#0F766E', bg: '#FAF5EE' },
    { id: 'night', name: 'ليلي', accent: '#60A5FA', accent2: '#34D399', bg: '#0E1A2B' },
    { id: 'forest', name: 'غابة', accent: '#15803D', accent2: '#0E7490', bg: '#F4FAF5' },
    { id: 'ink', name: 'حبر', accent: '#334155', accent2: '#0EA5E9', bg: '#F7F8FA' },
    { id: 'gold', name: 'ذهبي', accent: '#B45309', accent2: '#1E3A8A', bg: '#FBF8F2' }
  ];

  /* يحمّل خطًّا واحدًا فقط عند اختياره */
  function loadFont(family, key, weights) {
    if (!family) return;
    var id = 'gf-' + key;
    var url = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(family).replace(/%20/g, '+') +
      (weights ? ':wght@' + weights : '') + '&display=swap';
    var el = document.getElementById(id);
    if (!el) { el = document.createElement('link'); el.id = id; el.rel = 'stylesheet'; document.head.appendChild(el); }
    if (el.getAttribute('href') !== url) el.setAttribute('href', url);
  }

  function applyFonts(fonts) {
    var f = fonts || DEFAULTS.fonts;
    var root = document.documentElement;
    root.style.setProperty('--font-ar', '"' + f.ar + '"');
    root.style.setProperty('--font-lat', '"' + f.lat + '"');
    var ar = null, lat = null;
    FONTS_AR.forEach(function (x) { if (x.id === f.ar) ar = x; });
    FONTS_LAT.forEach(function (x) { if (x.id === f.lat) lat = x; });
    loadFont(f.ar, 'ar', ar ? ar.w : '');
    loadFont(f.lat, 'lat', lat ? lat.w : '');
  }

  var DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  var DEFAULTS = {
    design: 'clinic-royal',
    fonts: { ar: 'Alexandria', lat: 'Inter' },
    colors: { accent: '', accent2: '', bg: '', palette: '' },
    showCredit: true,
    clinic: {
      name: 'مركز الشفاء الطبي',
      taglineShort: 'طب عام · أطفال · أسنان',
      heroBadge: 'مركز طبي متعدد التخصصات',
      about: 'مركز الشفاء الطبي يقدم استشارات الطب العام، طب الأطفال وطب الأسنان، بفريق طبي متمرس ومواعيد مرنة. نستقبلك في بيئة هادئة ومجهزة، ونرافقك من الاستشارة الأولى إلى المتابعة.',
      aboutShort: 'رعاية طبية شاملة لكل أفراد العائلة.',
      phone: '0635070498',
      address: 'شارع الحسن الثاني، إقامة النور، الطابق الأول، قرب المستشفى الكبير — بني ملال',
      mapUrl: 'https://maps.app.goo.gl/2QyM7NTYUTgRcqfR6',
      mapLat: '32.3289512',
      mapLng: '-6.3530208',
      email: ''
    },
    stats: { years: 14, specialties: 3, days: 6 },
    hours: [
      { day: 1, open: '09:00', close: '18:00', closed: false },
      { day: 2, open: '09:00', close: '18:00', closed: false },
      { day: 3, open: '09:00', close: '18:00', closed: false },
      { day: 4, open: '09:00', close: '18:00', closed: false },
      { day: 5, open: '09:00', close: '17:00', closed: false },
      { day: 6, open: '09:00', close: '13:00', closed: false },
      { day: 0, open: '09:00', close: '13:00', closed: true }
    ],
    services: [
      { id: 's1', name: 'استشارة طبية عامة', desc: 'فحص شامل، تشخيص ووصفة طبية مع نصائح المتابعة.', price: 150, dur: 20, icon: 'steth' },
      { id: 's2', name: 'متابعة حالة مزمنة', desc: 'مراقبة الضغط والسكري وضبط العلاج مع ملف طبي للمريض.', price: 100, dur: 15, icon: 'pulse' },
      { id: 's3', name: 'استشارة طب الأطفال', desc: 'فحص الطفل، متابعة النمو والتغذية ونصائح للأولياء.', price: 180, dur: 25, icon: 'child' },
      { id: 's4', name: 'تخطيط القلب (ECG)', desc: 'تخطيط سريع لضربات القلب مع قراءة الطبيب في نفس الزيارة.', price: 200, dur: 20, icon: 'heart' },
      { id: 's5', name: 'تنظيف وتلميع الأسنان', desc: 'إزالة الجير والتصبغات، وتلميع يحمي اللثة والمينا.', price: 300, dur: 30, icon: 'tooth' },
      { id: 's6', name: 'حشو الأسنان', desc: 'علاج التسوس بحشو تجميلي بلون السن مع تخدير موضعي.', price: 250, dur: 40, icon: 'tooth' },
      { id: 's7', name: 'تحليل دم شامل', desc: 'سحب العينة في المركز، والنتائج جاهزة في نفس اليوم.', price: 220, dur: 15, icon: 'tube' },
      { id: 's8', name: 'تطعيمات ومتابعة النمو', desc: 'جدول التطعيمات الوطني ومتابعة الوزن والطول لكل طفل.', price: 120, dur: 15, icon: 'shield' }
    ],
    doctors: [
      { id: 'd1', name: 'طبيب عام', spec: 'استشارات عامة وأمراض مزمنة', years: 14, bio: 'فحص شامل، تشخيص ومتابعة الحالات المزمنة بعد التحاليل.', tags: ['طب عام', 'أمراض مزمنة'], photo: '' },
      { id: 'd2', name: 'طبيبة أطفال', spec: 'متابعة النمو والتطعيمات', years: 9, bio: 'متابعة نمو الطفل والتغذية والتطعيمات، مع شرح واضح للأولياء.', tags: ['أطفال', 'تطعيمات'], photo: '' },
      { id: 'd3', name: 'طبيب أسنان', spec: 'علاج وتجميل الأسنان', years: 11, bio: 'علاج التسوس، الحشو التجميلي وتنظيف الأسنان.', tags: ['أسنان', 'تجميل'], photo: '' }
    ]
  };

  /* ---------------- أدوات مساعدة ---------------- */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function uid(p) { return (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function hexToRgb(hex) {
    var h = String(hex || '').trim().replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
  }
  function parseColor(c) {
    if (!c) return null;
    if (c.charAt(0) === '#') return hexToRgb(c);
    var m = String(c).match(/rgba?\(([^)]+)\)/);
    if (m) { var p = m[1].split(',').map(function (n) { return parseFloat(n); }); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
    return null;
  }
  function mix(a, b, w) {
    var A = parseColor(a), B = parseColor(b);
    if (!A || !B) return a;
    var r = Math.round(A.r * (1 - w) + B.r * w), g = Math.round(A.g * (1 - w) + B.g * w), bl = Math.round(A.b * (1 - w) + B.b * w);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }
  function rgba(c, a) {
    var C = parseColor(c);
    if (!C) return c;
    return 'rgba(' + C.r + ',' + C.g + ',' + C.b + ',' + a + ')';
  }
  function luminance(c) {
    var C = parseColor(c);
    if (!C) return 1;
    var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(C.r) + 0.7152 * f(C.g) + 0.0722 * f(C.b);
  }

  /* ---------------- الموقع ---------------- */
  function deepMerge(base, extra) {
    var out = clone(base);
    Object.keys(extra || {}).forEach(function (k) {
      var v = extra[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) {
        out[k] = deepMerge(base[k], v);
      } else { out[k] = v; }
    });
    return out;
  }

  function loadSite() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(SITE_KEY) || 'null'); } catch (e) { raw = null; }
    if (!raw) return clone(DEFAULTS);
    var merged = deepMerge(DEFAULTS, raw);
    // المصفوفات تُستبدل كما هي عند تعديلها من اللوحة
    ['hours', 'services', 'doctors'].forEach(function (k) { if (Array.isArray(raw[k])) merged[k] = raw[k]; });
    return merged;
  }
  function saveSite(site) { localStorage.setItem(SITE_KEY, JSON.stringify(site)); }
  function resetSite() { localStorage.removeItem(SITE_KEY); return clone(DEFAULTS); }

  /* ---------------- المواعيد ---------------- */
  function loadAppts() {
    try { return JSON.parse(localStorage.getItem(APPTS_KEY) || '[]'); } catch (e) { return []; }
  }
  function saveAppts(list) { localStorage.setItem(APPTS_KEY, JSON.stringify(list)); }
  function addAppt(a) {
    var list = loadAppts();
    a.id = a.id || uid('a');
    a.createdAt = a.createdAt || new Date().toISOString();
    a.status = a.status || 'new';
    list.unshift(a);
    saveAppts(list);
    return a;
  }
  function updateAppt(id, patch) {
    var list = loadAppts().map(function (a) { return a.id === id ? Object.assign({}, a, patch) : a; });
    saveAppts(list); return list;
  }
  function deleteAppt(id) { saveAppts(loadAppts().filter(function (a) { return a.id !== id; })); }

  /* ---------------- رمز الدخول ---------------- */
  function getCode() { return localStorage.getItem(CODE_KEY) || '1234'; }
  function setCode(c) { localStorage.setItem(CODE_KEY, c); }

  /* ---------------- التصميم ---------------- */
  function getDesign(id) {
    for (var i = 0; i < DESIGNS.length; i++) if (DESIGNS[i].id === id) return DESIGNS[i];
    return DESIGNS[0];
  }

  function applyTheme(design, site) {
    var t = design.t, root = document.documentElement;
    var cols = (site && site.colors) || {};
    var bg = cols.bg || t.bg;
    var dark = luminance(bg) < 0.35;
    var v = {
      '--bg': bg,
      '--surface': t.surface,
      '--text': t.text,
      '--muted': t.muted,
      '--line': t.line,
      '--accent': t.accent,
      '--accent-text': t.accentText,
      '--radius': t.radius,
      '--radius-sm': Math.max(6, parseInt(t.radius, 10) * 0.55) + 'px',
      '--radius-lg': (parseInt(t.radius, 10) * 1.5) + 'px',
      '--bg-alt': mix(bg, t.text, dark ? 0.05 : 0.035),
      '--surface-2': mix(t.surface, t.text, dark ? 0.06 : 0.03),
      '--tint': mix(t.surface, t.accent, dark ? 0.14 : 0.07),
      '--tint-2': mix(t.surface, t.accent, dark ? 0.24 : 0.13),
      '--accent-soft': rgba(t.accent, dark ? 0.22 : 0.12),
      '--shadow': dark ? '0 18px 40px -22px rgba(0,0,0,.85)' : '0 18px 40px -24px ' + rgba(t.text, 0.35),
      '--shadow-sm': dark ? '0 8px 20px -14px rgba(0,0,0,.8)' : '0 8px 20px -16px ' + rgba(t.text, 0.32),
      '--ring': rgba(t.accent, 0.32)
    };
    if (cols.accent) {
      v['--accent'] = cols.accent;
      v['--accent-soft'] = rgba(cols.accent, dark ? 0.22 : 0.12);
      v['--ring'] = rgba(cols.accent, 0.32);
      v['--tint'] = mix(t.surface, cols.accent, dark ? 0.14 : 0.07);
      v['--tint-2'] = mix(t.surface, cols.accent, dark ? 0.24 : 0.13);
    }
    if (cols.accent2) v['--accent-2'] = cols.accent2;
    if (cols.bg) {
      v['--surface'] = mix(bg, dark ? '#FFFFFF' : '#FFFFFF', dark ? 0.07 : 0.85);
      v['--surface-2'] = mix(bg, dark ? '#FFFFFF' : '#000000', dark ? 0.12 : 0.04);
      v['--text'] = dark ? '#F2F6FB' : '#1B2430';
      v['--muted'] = dark ? '#9FB0C4' : '#5C6B7A';
      v['--line'] = dark ? 'rgba(242,246,251,.16)' : 'rgba(27,36,48,.14)';
      v['--shadow'] = dark ? '0 18px 40px -22px rgba(0,0,0,.85)' : '0 18px 40px -24px rgba(27,36,48,.35)';
      v['--shadow-sm'] = dark ? '0 8px 20px -14px rgba(0,0,0,.8)' : '0 8px 20px -16px rgba(27,36,48,.32)';
    }
    Object.keys(v).forEach(function (k) { root.style.setProperty(k, v[k]); });
    root.setAttribute('data-hero', design.hero || 'soft');
    root.setAttribute('data-font', t.font || 'sans');
    root.setAttribute('data-theme', design.id);
    root.classList.toggle('is-dark', dark);
    applyFonts(site && site.fonts);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', bg);
  }

  /* ---------------- أدوات العرض ---------------- */
  function digits(s) { return String(s || '').replace(/[^\d]/g, ''); }
  function waNumber(phone) {
    var d = digits(phone);
    if (!d) return '';
    if (d.indexOf('212') === 0) return d;
    if (d.charAt(0) === '0') return '212' + d.slice(1);
    return d;
  }
  function telHref(phone) { var d = digits(phone); return d ? 'tel:+' + waNumber(d) : '#'; }
  function waHref(phone, text) {
    var n = waNumber(phone);
    if (!n) return '#';
    return 'https://wa.me/' + n + (text ? '?text=' + encodeURIComponent(text) : '');
  }
  function mapEmbed(site) {
    var c = site.clinic || {};
    var lat = String(c.mapLat || '').trim(), lng = String(c.mapLng || '').trim();
    var num = /^-?\d+(\.\d+)?$/;
    if (num.test(lat) && num.test(lng)) {
      return 'https://www.google.com/maps/embed?pb=!1m13!1m8!1m3!1d3371.36!2d' + lng + '!3d' + lat +
        '!3m2!1i1024!2i768!4f13.1!3m2!1m1!2s' + encodeURIComponent(lat + ',' + lng) +
        '!5e0!3m2!1sar!2sma!4v1798574933673!5m2!1sar!2sma';
    }
    var q = [c.address, c.name].filter(Boolean).join(' — ');
    if (!q) return '';
    return 'https://maps.google.com/maps?q=' + encodeURIComponent(q) + '&z=15&hl=ar&output=embed';
  }

  function mapHref(address, name) {
    var q = [name, address].filter(Boolean).join(' — ');
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
  }
  function money(n) {
    var v = Number(n) || 0;
    return v.toLocaleString('ar-MA', { maximumFractionDigits: 0 }) + ' درهم';
  }
  function toMin(hhmm) {
    var m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
  }
  function fromMin(min) {
    var h = Math.floor(min / 60), m = min % 60;
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }
  function hoursFor(site, dayIndex) {
    var row = (site.hours || []).filter(function (h) { return Number(h.day) === Number(dayIndex); })[0];
    return row || { day: dayIndex, open: '09:00', close: '18:00', closed: true };
  }
  function dayName(i) { return DAY_NAMES[Number(i)] || ''; }
  function nowMinutes(d) { d = d || new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function openState(site, date) {
    date = date || new Date();
    var row = hoursFor(site, date.getDay());
    var now = nowMinutes(date);
    if (row.closed) return { open: false, today: row, reason: 'closed-day' };
    var o = toMin(row.open), c = toMin(row.close);
    if (o === null || c === null) return { open: false, today: row, reason: 'unknown' };
    return { open: now >= o && now < c, today: row, reason: now < o ? 'before' : (now >= c ? 'after' : '') };
  }
  function nextOpening(site, date) {
    date = date || new Date();
    for (var i = 0; i < 8; i++) {
      var d = new Date(date.getTime() + i * 86400000);
      var row = hoursFor(site, d.getDay());
      if (row.closed) continue;
      var o = toMin(row.open);
      if (o === null) continue;
      if (i === 0 && nowMinutes(date) >= o) continue;
      return { day: d.getDay(), at: row.open, inDays: i };
    }
    return null;
  }
  function isoLocal(d) {
    d = d || new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function slotsFor(site, dateStr) {
    var d = dateStr ? new Date(dateStr + 'T00:00:00') : new Date();
    var row = hoursFor(site, d.getDay());
    if (row.closed) return [];
    var o = toMin(row.open), c = toMin(row.close);
    if (o === null || c === null) return [];
    var out = [], isToday = dateStr === isoLocal(), now = nowMinutes();
    for (var m = o; m + 15 <= c; m += 30) {
      if (isToday && m <= now + 30) continue;
      out.push(fromMin(m));
    }
    return out;
  }
  function arDate(iso) {
    if (!iso) return '';
    var d = new Date(iso + 'T00:00:00');
    if (isNaN(d)) return iso;
    return dayName(d.getDay()) + ' ' + d.getDate() + '/' + (d.getMonth() + 1);
  }

  global.Clinic = {
    KEYS: { SITE: SITE_KEY, APPTS: APPTS_KEY, CODE: CODE_KEY },
    DESIGNS: DESIGNS, DEFAULTS: DEFAULTS, DAY_NAMES: DAY_NAMES,
    FONTS_AR: FONTS_AR, FONTS_LAT: FONTS_LAT, PALETTES: PALETTES,
    applyFonts: applyFonts, loadFont: loadFont,
    loadSite: loadSite, saveSite: saveSite, resetSite: resetSite,
    loadAppts: loadAppts, saveAppts: saveAppts, addAppt: addAppt, updateAppt: updateAppt, deleteAppt: deleteAppt,
    getCode: getCode, setCode: setCode,
    getDesign: getDesign, applyTheme: applyTheme,
    uid: uid, money: money, mapEmbed: mapEmbed, waNumber: waNumber, telHref: telHref, waHref: waHref, mapHref: mapHref,
    hoursFor: hoursFor, dayName: dayName, openState: openState, nextOpening: nextOpening,
    slotsFor: slotsFor, isoLocal: isoLocal, toMin: toMin, fromMin: fromMin, arDate: arDate, digits: digits,
    clone: clone
  };
})(window);

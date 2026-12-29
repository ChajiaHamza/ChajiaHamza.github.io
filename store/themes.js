/* ============================================================
   تكنو ستور — theme engine
   One source of truth for the store's look: the same 25 designs that
   live in the gallery at ../designs/ (assets/designs.json), with the
   same token names, so the design a client picks here is the same one
   Hamza picks there. Loaded by index.html and admin.html before paint.
   ============================================================ */
(function () {
  "use strict";

  var KEY = "ts-theme";

  /* the four font roles, same families as the gallery */
  var FONTS = {
    sans:    { d: "'Cairo',system-ui,sans-serif",   b: "'Cairo',system-ui,sans-serif",   t: "كايرو" },
    display: { d: "'Reem Kufi','Cairo',sans-serif", b: "'Cairo',system-ui,sans-serif",   t: "ريم كوفي" },
    serif:   { d: "'Amiri',Georgia,serif",          b: "'Amiri',Georgia,serif",          t: "أميري" },
    tech:    { d: "'Almarai','Cairo',sans-serif",   b: "'Almarai','Cairo',sans-serif",   t: "المراعي" }
  };

  /* Two independent font choices: the Arabic face and the Latin face.
     The stack lists the Latin family first so Latin text never borrows the
     Arabic face, and Arabic text falls through to the Arabic family.
     All families are free Google Fonts, grouped for the picker. */
  var AR_FONTS = {
    cairo:      { f: "Cairo",               t: "كايرو",            g: "حديث" },
    tajawal:    { f: "Tajawal",             t: "تجوال",            g: "حديث" },
    almarai:    { f: "Almarai",             t: "المراعي",          g: "حديث" },
    messiri:    { f: "El Messiri",          t: "المسيري",          g: "حديث" },
    changa:     { f: "Changa",              t: "شنقا",             g: "حديث" },
    mada:       { f: "Mada",                t: "مدى",              g: "حديث" },
    alexandria: { f: "Alexandria",          t: "الإسكندرية",       g: "حديث" },
    readex:     { f: "Readex Pro",          t: "ريدكس",            g: "حديث" },
    harmattan:  { f: "Harmattan",           t: "هرمتان",           g: "حديث" },
    reem:       { f: "Reem Kufi",           t: "ريم كوفي",         g: "كوفي" },
    kufam:      { f: "Kufam",               t: "كوفام",            g: "كوفي" },
    noto:       { f: "Noto Kufi Arabic",    t: "نوتو كوفي",        g: "كوفي" },
    jomhuria:   { f: "Jomhuria",            t: "جمهورية",          g: "كوفي" },
    amiri:      { f: "Amiri",               t: "أميري",            g: "نسخ" },
    naskh:      { f: "Noto Naskh Arabic",   t: "نوتو نسخ",         g: "نسخ" },
    markazi:    { f: "Markazi Text",        t: "مركزي",            g: "نسخ" },
    scheherazade:{ f: "Scheherazade New",   t: "شهرزاد",           g: "نسخ" },
    lateef:     { f: "Lateef",              t: "لطيف",             g: "نسخ" },
    aref:       { f: "Aref Ruqaa",          t: "عارف رقعة",        g: "نسخ" },
    plex:       { f: "IBM Plex Sans Arabic", t: "IBM بلكس",        g: "حديث" },
    rakkas:     { f: "Rakkas",              t: "رقّاص",            g: "عرض" },
    lemonada:   { f: "Lemonada",            t: "ليمونادة",         g: "عرض" },
    marhey:     { f: "Marhey",              t: "مرحي",             g: "عرض" },
    katibeh:    { f: "Katibeh",             t: "كاتبة",            g: "عرض" },
    vibes:      { f: "Vibes",               t: "فايبز",            g: "عرض" }
  };
  var EN_FONTS = {
    inter:      { f: "Inter",             t: "Inter",          g: "Sans" },
    roboto:     { f: "Roboto",            t: "Roboto",         g: "Sans" },
    opensans:   { f: "Open Sans",         t: "Open Sans",      g: "Sans" },
    lato:       { f: "Lato",              t: "Lato",           g: "Sans" },
    montserrat: { f: "Montserrat",        t: "Montserrat",     g: "Sans" },
    poppins:    { f: "Poppins",           t: "Poppins",        g: "Sans" },
    dmsans:     { f: "DM Sans",           t: "DM Sans",        g: "Sans" },
    grotesk:    { f: "Space Grotesk",     t: "Space Grotesk",  g: "Sans" },
    worksans:   { f: "Work Sans",         t: "Work Sans",      g: "Sans" },
    manrope:    { f: "Manrope",           t: "Manrope",        g: "Sans" },
    nunito:     { f: "Nunito",            t: "Nunito",         g: "Sans" },
    outfit:     { f: "Outfit",            t: "Outfit",         g: "Sans" },
    sora:       { f: "Sora",              t: "Sora",           g: "Sans" },
    playfair:   { f: "Playfair Display",  t: "Playfair",       g: "Serif" },
    merriweather:{ f: "Merriweather",     t: "Merriweather",   g: "Serif" },
    lora:       { f: "Lora",              t: "Lora",           g: "Serif" },
    baskerville:{ f: "Libre Baskerville", t: "Baskerville",    g: "Serif" },
    cormorant:  { f: "Cormorant Garamond",t: "Cormorant",      g: "Serif" },
    dmserif:    { f: "DM Serif Display",  t: "DM Serif",       g: "Serif" },
    oswald:     { f: "Oswald",            t: "Oswald",         g: "Display" },
    bebas:      { f: "Bebas Neue",        t: "Bebas Neue",     g: "Display" },
    anton:      { f: "Anton",             t: "Anton",          g: "Display" },
    archivo:    { f: "Archivo Black",     t: "Archivo Black",  g: "Display" },
    mono:       { f: "JetBrains Mono",    t: "JetBrains Mono", g: "Mono" }
  };
  /* what each design role starts on, so a design keeps its own voice */
  var ROLE_FONTS = {
    sans:    { ar: "cairo",   en: "inter" },
    display: { ar: "reem",    en: "inter" },
    serif:   { ar: "amiri",   en: "playfair" },
    tech:    { ar: "almarai", en: "inter" }
  };
  /* The Latin list stays Latin-only on purpose: a Latin family that also
     carried Arabic glyphs would take the Arabic text away from the Arabic
     face the client picked. */


  /* ready-made palettes: one tap sets accent, cards and background */
  var PALETTES = [
    { id: "p-lime",   t: "ليموني داكن",  accent: "#C9F24D", surface: "#14160F", bg: "#0B0C0A" },
    { id: "p-night",  t: "أزرق ليلي",    accent: "#3B82F6", surface: "#16263C", bg: "#0E1A2B" },
    { id: "p-warm",   t: "دافئ بسيط",    accent: "#C2410C", surface: "#FFFFFF", bg: "#FBF7F1" },
    { id: "p-medical",t: "أخضر طبي",     accent: "#0F766E", surface: "#E7F5EF", bg: "#F4FAF6" },
    { id: "p-violet", t: "بنفسجي",       accent: "#8B5CF6", surface: "#1B1533", bg: "#0F0B1F" },
    { id: "p-gold",   t: "ذهبي فخم",     accent: "#C9A227", surface: "#17171A", bg: "#0E0E10" },
    { id: "p-rose",   t: "وردي ناعم",    accent: "#DB2777", surface: "#FFFFFF", bg: "#FFF5FA" },
    { id: "p-cyan",   t: "سماوي نيون",   accent: "#22D3EE", surface: "#0C1622", bg: "#050B12" },
    { id: "p-mono",   t: "رمادي احترافي",accent: "#111827", surface: "#F3F4F6", bg: "#FFFFFF" },
    { id: "p-copper", t: "نحاسي",        accent: "#A65A2E", surface: "#FFFFFF", bg: "#F7F2EB" }
  ];

  var CATS = [
    { k: "all", t: "الكل" },
    { k: "store", t: "متاجر" },
    { k: "clinic", t: "عيادات" },
    { k: "food", t: "مطاعم" },
    { k: "service", t: "خدمات" },
    { k: "portfolio", t: "بورتفوليو" },
    { k: "landing", t: "صفحات هبوط" }
  ];

  /* the gallery entries, token for token */
  var DESIGNS =   [
    {
      "id": "store-lime-dark",
      "name": "داكن وليموني",
      "cat": "store",
      "layout": "editorial",
      "brand": "ELECTRO TISSA",
      "title": "هواتف وإكسسوارات",
      "tags": [
        "داكن",
        "جرافيك",
        "متجر"
      ],
      "note": "خلفية شبه سوداء، عنوان كبير، ولمسة ليمونية حادة. مناسب لمتجر إلكتروني جريء يبيع بالجملة.",
      "t": {
        "bg": "#0B0C0A",
        "surface": "#14160F",
        "text": "#F2F5E9",
        "muted": "#9AA38C",
        "accent": "#C9F24D",
        "accentText": "#0B0C0A",
        "line": "rgba(242,245,233,.14)",
        "radius": "16px",
        "font": "sans"
      }
    },
    {
      "id": "store-glass-blue",
      "name": "زجاج أزرق",
      "cat": "store",
      "layout": "glass",
      "brand": "نور ستور",
      "title": "إلكترونيات",
      "tags": [
        "زجاج",
        "أزرق",
        "عصري"
      ],
      "note": "بطاقات شفافة فوق خلفية ملونة، إحساس زجاجي ناعم. مناسب لمتجر تقني أو تطبيق.",
      "t": {
        "bg": "#0E1A2B",
        "surface": "#16263C",
        "text": "#EAF2FF",
        "muted": "#9DB1C9",
        "accent": "#3B82F6",
        "accentText": "#061020",
        "line": "rgba(234,242,255,.18)",
        "radius": "18px",
        "font": "sans"
      }
    },
    {
      "id": "store-warm",
      "name": "دافئ وبسيط",
      "cat": "store",
      "layout": "grid",
      "brand": "متجر الأصالة",
      "title": "منتجات منزلية",
      "tags": [
        "فاتح",
        "دافئ",
        "شبكة"
      ],
      "note": "أبيض كريمي مع طيني، شبكة منتوجات واضحة. مناسب للمنتجات المنزلية والحرف.",
      "t": {
        "bg": "#FBF7F1",
        "surface": "#FFFFFF",
        "text": "#2A211B",
        "muted": "#8A7A6C",
        "accent": "#C2410C",
        "accentText": "#FFFFFF",
        "line": "rgba(42,33,27,.12)",
        "radius": "14px",
        "font": "sans"
      }
    },
    {
      "id": "store-brutal",
      "name": "بروتال",
      "cat": "store",
      "layout": "brutal",
      "brand": "OUTLET 24",
      "title": "تصفية المخزون",
      "tags": [
        "جريء",
        "حدود",
        "أحمر"
      ],
      "note": "حدود سميكة وظل ملون، أسلوب بروتال صارخ. مناسب للعروض والتصفية.",
      "t": {
        "bg": "#F4F3EE",
        "surface": "#FFFFFF",
        "text": "#111110",
        "muted": "#6B6B66",
        "accent": "#FF4D2E",
        "accentText": "#111110",
        "line": "#111110",
        "radius": "6px",
        "font": "tech"
      }
    },
    {
      "id": "store-lux",
      "name": "فخم",
      "cat": "store",
      "layout": "lux",
      "brand": "MAISON NOIR",
      "title": "عطور ومجوهرات",
      "tags": [
        "ذهبي",
        "فخم",
        "سيريف"
      ],
      "note": "أسود مع ذهبي، خط سيريف، مساحات واسعة. مناسب للعطور والمجوهرات.",
      "t": {
        "bg": "#0E0E10",
        "surface": "#16161A",
        "text": "#F3EDE2",
        "muted": "#A79C88",
        "accent": "#C9A227",
        "accentText": "#0E0E10",
        "line": "rgba(201,162,39,.30)",
        "radius": "4px",
        "font": "serif"
      }
    },
    {
      "id": "store-pastel",
      "name": "باستيل ناعم",
      "cat": "store",
      "layout": "grid",
      "brand": "بيبي شوب",
      "title": "مستلزمات الأطفال",
      "tags": [
        "فاتح",
        "بنفسجي",
        "ناعم"
      ],
      "note": "بنفسجي فاتح وزوايا مدورة، هادئ ومريح. مناسب لمتاجر الأطفال والتجميل.",
      "t": {
        "bg": "#F7F2FC",
        "surface": "#FFFFFF",
        "text": "#2A1B3D",
        "muted": "#8B7BA0",
        "accent": "#7C3AED",
        "accentText": "#FFFFFF",
        "line": "rgba(42,27,61,.10)",
        "radius": "18px",
        "font": "sans"
      }
    },
    {
      "id": "store-mono",
      "name": "أبيض وأسود",
      "cat": "store",
      "layout": "editorial",
      "brand": "MONO",
      "title": "أثاث بسيط",
      "tags": [
        "أبيض",
        "أحادي",
        "بسيط"
      ],
      "note": "أبيض نظيف، أسود فقط للتباين، زوايا شبه حادة. مناسب للأثاث والتصميم.",
      "t": {
        "bg": "#FFFFFF",
        "surface": "#F4F4F4",
        "text": "#0A0A0A",
        "muted": "#6E6E6E",
        "accent": "#0A0A0A",
        "accentText": "#FFFFFF",
        "line": "rgba(10,10,10,.14)",
        "radius": "4px",
        "font": "tech"
      }
    },
    {
      "id": "clinic-royal",
      "name": "ملكي هادئ",
      "cat": "clinic",
      "layout": "clinic",
      "brand": "عيادة النخيل",
      "title": "طب الأسنان",
      "tags": [
        "أزرق ملكي",
        "طبي",
        "مرتب"
      ],
      "note": "أزرق ملكي على أبيض، بطاقات ناعمة وأزرار كبيرة. مناسب لعيادات الأسنان.",
      "t": {
        "bg": "#F7F9FC",
        "surface": "#FFFFFF",
        "text": "#0F1B2D",
        "muted": "#6B7A90",
        "accent": "#1D4ED8",
        "accentText": "#FFFFFF",
        "line": "rgba(15,27,45,.10)",
        "radius": "20px",
        "font": "sans"
      }
    },
    {
      "id": "clinic-green",
      "name": "أخضر طبي",
      "cat": "clinic",
      "layout": "clinic",
      "brand": "مركز الشفاء",
      "title": "علاج طبيعي",
      "tags": [
        "أخضر",
        "هادئ",
        "طبي"
      ],
      "note": "أخضر طبي عميق، هدوء وثقة. مناسب للعلاج الطبيعي والتغذية.",
      "t": {
        "bg": "#F4FAF6",
        "surface": "#FFFFFF",
        "text": "#10231B",
        "muted": "#5F7D6E",
        "accent": "#0F766E",
        "accentText": "#FFFFFF",
        "line": "rgba(16,35,27,.10)",
        "radius": "18px",
        "font": "sans"
      }
    },
    {
      "id": "clinic-dark",
      "name": "داكن راقي",
      "cat": "clinic",
      "layout": "clinic",
      "brand": "عيادة الرياض",
      "title": "جلدية وتجميل",
      "tags": [
        "داكن",
        "سماوي",
        "راقي"
      ],
      "note": "داكن مع سماوي فاتح، يبان غالي ومختلف على العيادات البيضاء.",
      "t": {
        "bg": "#0E1418",
        "surface": "#161E24",
        "text": "#E8F1F6",
        "muted": "#8FA3AE",
        "accent": "#7DD3FC",
        "accentText": "#06222E",
        "line": "rgba(232,241,246,.14)",
        "radius": "16px",
        "font": "sans"
      }
    },
    {
      "id": "clinic-gold",
      "name": "ذهبي للمختبرات",
      "cat": "clinic",
      "layout": "lux",
      "brand": "OULMANE",
      "title": "مختبر تركيبات الأسنان",
      "tags": [
        "ذهبي",
        "سيريف",
        "مختبر"
      ],
      "note": "ذهبي هادئ وخط سيريف، مناسب للمختبرات والخدمات الدقيقة.",
      "t": {
        "bg": "#FBF8F2",
        "surface": "#FFFDF9",
        "text": "#2B241A",
        "muted": "#8A7B62",
        "accent": "#B08442",
        "accentText": "#FFFFFF",
        "line": "rgba(176,132,66,.30)",
        "radius": "3px",
        "font": "serif"
      }
    },
    {
      "id": "food-dark",
      "name": "مطعم داكن",
      "cat": "food",
      "layout": "menu",
      "brand": "دار القهوة",
      "title": "قهوة مختصة",
      "tags": [
        "داكن",
        "ذهبي",
        "منيو"
      ],
      "note": "داكن مع ذهبي، صورة كبيرة فوق وقائمة أسعار واضحة. مناسب للمقاهي والمطاعم.",
      "t": {
        "bg": "#12100E",
        "surface": "#1B1815",
        "text": "#F5EFE6",
        "muted": "#A2968A",
        "accent": "#E8B04B",
        "accentText": "#1A1206",
        "line": "rgba(245,239,230,.14)",
        "radius": "14px",
        "font": "display"
      }
    },
    {
      "id": "food-warm",
      "name": "مقهى دافئ",
      "cat": "food",
      "layout": "menu",
      "brand": "مقهى الأصيل",
      "title": "فطور ومشروبات",
      "tags": [
        "فاتح",
        "برتقالي",
        "منيو"
      ],
      "note": "كريمي مع برتقالي محروق، دافئ ومريح. مناسب للفطور والحلويات.",
      "t": {
        "bg": "#FFF8F0",
        "surface": "#FFFDFA",
        "text": "#2E2118",
        "muted": "#8C7A69",
        "accent": "#B45309",
        "accentText": "#FFFFFF",
        "line": "rgba(46,33,24,.12)",
        "radius": "16px",
        "font": "sans"
      }
    },
    {
      "id": "food-fresh",
      "name": "طازج",
      "cat": "food",
      "layout": "split",
      "brand": "بيو فريش",
      "title": "خضر وفواكه",
      "tags": [
        "أخضر",
        "فاتح",
        "طازج"
      ],
      "note": "أخضر فاتح وصور جانبية، إحساس طازج. مناسب للخضر والتغذية.",
      "t": {
        "bg": "#F2F7EE",
        "surface": "#FFFFFF",
        "text": "#1D2A17",
        "muted": "#6C8064",
        "accent": "#3F7D20",
        "accentText": "#FFFFFF",
        "line": "rgba(29,42,23,.12)",
        "radius": "18px",
        "font": "sans"
      }
    },
    {
      "id": "food-bold",
      "name": "جريء",
      "cat": "food",
      "layout": "poster",
      "brand": "BOLD BURGER",
      "title": "برغر",
      "tags": [
        "أصفر",
        "جريء",
        "بوستر"
      ],
      "note": "أصفر قوي مع أحمر، عنوان ضخم. مناسب لبرغر أو مطعم شبابي.",
      "t": {
        "bg": "#FFE24B",
        "surface": "#FFF3A8",
        "text": "#14120A",
        "muted": "#6B6410",
        "accent": "#E11D48",
        "accentText": "#FFFFFF",
        "line": "rgba(20,18,10,.18)",
        "radius": "10px",
        "font": "display"
      }
    },
    {
      "id": "service-barber",
      "name": "حلاقة كلاسيك",
      "cat": "service",
      "layout": "poster",
      "brand": "BARBER",
      "title": "حلاقة وعناية",
      "tags": [
        "داكن",
        "جلد",
        "بوستر"
      ],
      "note": "بني جلدي داكن وخط عريض. مناسب للحلاقة والرجل.",
      "t": {
        "bg": "#14110F",
        "surface": "#1D1815",
        "text": "#F0E6DA",
        "muted": "#A3937F",
        "accent": "#D4A373",
        "accentText": "#14110F",
        "line": "rgba(240,230,218,.14)",
        "radius": "6px",
        "font": "display"
      }
    },
    {
      "id": "service-gym",
      "name": "جيم قوي",
      "cat": "service",
      "layout": "brutal",
      "brand": "IRON GYM",
      "title": "تدريب شخصي",
      "tags": [
        "أسود",
        "أصفر",
        "قوي"
      ],
      "note": "أسود وأصفر نيون، حدود سميكة. مناسب للجيم والرياضة.",
      "t": {
        "bg": "#0A0A0A",
        "surface": "#131313",
        "text": "#F2F2F2",
        "muted": "#8C8C8C",
        "accent": "#E8FF00",
        "accentText": "#0A0A0A",
        "line": "#F2F2F2",
        "radius": "4px",
        "font": "tech"
      }
    },
    {
      "id": "service-salon",
      "name": "صالون أنيق",
      "cat": "service",
      "layout": "lux",
      "brand": "LAMAR",
      "title": "صالون نسائي",
      "tags": [
        "وردي",
        "سيريف",
        "أنيق"
      ],
      "note": "وردي باهت مع عنابي، خط رفيع أنيق. مناسب للصالونات والتجميل.",
      "t": {
        "bg": "#FBF4F6",
        "surface": "#FFFDFE",
        "text": "#2B1820",
        "muted": "#8E7480",
        "accent": "#9D174D",
        "accentText": "#FFFFFF",
        "line": "rgba(157,23,77,.26)",
        "radius": "2px",
        "font": "serif"
      }
    },
    {
      "id": "service-craft",
      "name": "حرفي بسيط",
      "cat": "service",
      "layout": "minimal",
      "brand": "ورشة النجار",
      "title": "أثاث على المقاس",
      "tags": [
        "فاتح",
        "أخضر",
        "بسيط"
      ],
      "note": "مساحات بيضاء وأخضر داكن، قائمة خدمات مرتبة. مناسب للحرفيين والمقاولين.",
      "t": {
        "bg": "#F7F5F0",
        "surface": "#FFFFFF",
        "text": "#1E2620",
        "muted": "#6F7A72",
        "accent": "#1F6F5C",
        "accentText": "#FFFFFF",
        "line": "rgba(30,38,32,.14)",
        "radius": "10px",
        "font": "sans"
      }
    },
    {
      "id": "folio-mono",
      "name": "بورتفوليو أحادي",
      "cat": "portfolio",
      "layout": "poster",
      "brand": "HAMZA",
      "title": "أصمم وأبرمج مواقع",
      "tags": [
        "أسود",
        "كبير",
        "بوستر"
      ],
      "note": "أسود كامل مع خط ضخم، كل التركيز على الاسم. مناسب لصفحة شخصية.",
      "t": {
        "bg": "#0A0A0A",
        "surface": "#151515",
        "text": "#FFFFFF",
        "muted": "#9A9A9A",
        "accent": "#FFFFFF",
        "accentText": "#0A0A0A",
        "line": "rgba(255,255,255,.16)",
        "radius": "2px",
        "font": "display"
      }
    },
    {
      "id": "folio-sand",
      "name": "رملي",
      "cat": "portfolio",
      "layout": "minimal",
      "brand": "حمزة",
      "title": "مواقع للمهنيين",
      "tags": [
        "رملي",
        "سيريف",
        "هادئ"
      ],
      "note": "رملي دافئ وخط سيريف، هادئ وواثق. مناسب للبورتفوليو والمهنيين.",
      "t": {
        "bg": "#F3EEE7",
        "surface": "#FFFDFA",
        "text": "#2A2320",
        "muted": "#857A70",
        "accent": "#A65A2E",
        "accentText": "#FFFFFF",
        "line": "rgba(42,35,32,.14)",
        "radius": "12px",
        "font": "serif"
      }
    },
    {
      "id": "folio-violet",
      "name": "بنفسجي زجاجي",
      "cat": "portfolio",
      "layout": "glass",
      "brand": "STUDIO",
      "title": "تصميم وتطوير",
      "tags": [
        "زجاج",
        "بنفسجي",
        "عصري"
      ],
      "note": "بنفسجي داكن مع بطاقات زجاجية. مناسب للاستوديوهات والأعمال الإبداعية.",
      "t": {
        "bg": "#150F26",
        "surface": "#241A3D",
        "text": "#F3EEFF",
        "muted": "#B0A2CC",
        "accent": "#A78BFA",
        "accentText": "#140E24",
        "line": "rgba(243,238,255,.18)",
        "radius": "22px",
        "font": "sans"
      }
    },
    {
      "id": "landing-cyan",
      "name": "صفحة تقنية",
      "cat": "landing",
      "layout": "split",
      "brand": "CloudDesk",
      "title": "إدارة الطلبات",
      "tags": [
        "داكن",
        "سماوي",
        "تقني"
      ],
      "note": "كحلي داكن مع سماوي، عنوان ومربع جانبي. مناسب لتطبيق أو خدمة رقمية.",
      "t": {
        "bg": "#060B18",
        "surface": "#0E1730",
        "text": "#E8F4FF",
        "muted": "#8FA6C4",
        "accent": "#22D3EE",
        "accentText": "#04222B",
        "line": "rgba(232,244,255,.14)",
        "radius": "16px",
        "font": "tech"
      }
    },
    {
      "id": "landing-app",
      "name": "تطبيق",
      "cat": "landing",
      "layout": "glass",
      "brand": "Nova",
      "title": "نظّم يومك",
      "tags": [
        "زجاج",
        "بنفسجي",
        "تطبيق"
      ],
      "note": "بطاقات زجاجية على خلفية بنفسجية. مناسب لتطبيق موبايل أو اشتراك.",
      "t": {
        "bg": "#0B0F1A",
        "surface": "#16203A",
        "text": "#EEF2FF",
        "muted": "#A0AECB",
        "accent": "#8B5CF6",
        "accentText": "#FFFFFF",
        "line": "rgba(238,242,255,.18)",
        "radius": "20px",
        "font": "sans"
      }
    },
    {
      "id": "landing-local",
      "name": "محلي بسيط",
      "cat": "landing",
      "layout": "minimal",
      "brand": "خدمة محلية",
      "title": "توصيل داخل المدينة",
      "tags": [
        "أبيض",
        "أخضر",
        "بسيط"
      ],
      "note": "أبيض وأخضر، بلا زحام، واضح على الموبايل. مناسب لأي خدمة محلية.",
      "t": {
        "bg": "#FFFFFF",
        "surface": "#F6F8F7",
        "text": "#14201B",
        "muted": "#6B7A73",
        "accent": "#059669",
        "accentText": "#FFFFFF",
        "line": "rgba(20,32,27,.12)",
        "radius": "12px",
        "font": "sans"
      }
    },
    {"id": "store-neon-circuit", "name": "نيون الدوائر", "cat": "store", "layout": "editorial", "brand": "ELECTRO TISSA", "title": "هواتف وإكسسوارات", "tags": ["داكن", "تقني", "إلكترونيك"], "note": "أسود مزرق مع سماوي نيون. الهيدر رفيع بشعار يسار وزر واتساب يمين، الكاردات بحدود مضيئة خفيفة وشارة ثمن، الفوتر داكن بمعلومات التواصل.", "t": {"bg": "#050B12", "surface": "#0C1622", "text": "#EDF7FF", "muted": "#93A9BC", "accent": "#22D3EE", "accentText": "#04121A", "line": "rgba(237,247,255,.14)", "radius": "14px", "font": "sans"}, "muse": true},
    {"id": "store-solar-orange", "name": "برتقالي شمسي", "cat": "store", "layout": "editorial", "brand": "ELECTRO TISSA", "title": "أجهزة منزلية", "tags": ["فاتح", "حيوي", "عروض"], "note": "أبيض دافئ وبرتقالي قوي للعروض. الهيدر أبيض لاصق، الكاردات بيضاء بظل خفيف وثمن كبير، الفوتر رمادي فاتح.", "t": {"bg": "#FFF8F0", "surface": "#FFFFFF", "text": "#23150A", "muted": "#7A6552", "accent": "#F97316", "accentText": "#FFFFFF", "line": "rgba(35,21,10,.12)", "radius": "18px", "font": "sans"}, "muse": true},
    {"id": "store-graphite-pro", "name": "غرافيت احترافي", "cat": "store", "layout": "editorial", "brand": "ELECTRO TISSA", "title": "إلكترونيك احترافي", "tags": ["رمادي", "راقي", "ثقة"], "note": "رمادي غرافيت وأصفر محسوب. الهيدر بسيط بلا زخرفة، الكاردات مسطحة بحدود واضحة ومواصفات قصيرة، الفوتر أسود.", "t": {"bg": "#111318", "surface": "#1A1D24", "text": "#F4F6F8", "muted": "#A7B0BC", "accent": "#FACC15", "accentText": "#171400", "line": "rgba(244,246,248,.14)", "radius": "10px", "font": "sans"}, "muse": true},
    {"id": "store-retro-tech", "name": "تقني كلاسيكي", "cat": "store", "layout": "editorial", "brand": "ELECTRO TISSA", "title": "صوتيات وتلفزات", "tags": ["كلاسيك", "دافئ", "صوتيات"], "note": "كريمي وبني وأحمر آجوري. الهيدر بخط عريض وحد سفلي مزدوج، الكاردات بورق دافئ وزوايا صغيرة، الفوتر بني غامق.", "t": {"bg": "#F7EFE3", "surface": "#FFFDF8", "text": "#2B1B12", "muted": "#7D6757", "accent": "#B3402A", "accentText": "#FFFFFF", "line": "rgba(43,27,18,.16)", "radius": "8px", "font": "display"}, "muse": true}
  ];

  /* ---------------- colour maths ---------------- */
  function toRgb(c) {
    if (!c) return null;
    c = String(c).trim();
    var m = /^#([0-9a-f]{3,8})$/i.exec(c);
    if (m) {
      var h = m[1];
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      if (h.length !== 6) return null;
      return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
    }
    var r = /^rgba?\(\s*([0-9.]+)[ ,]+([0-9.]+)[ ,]+([0-9.]+)/i.exec(c);
    if (r) return { r: +r[1], g: +r[2], b: +r[3] };
    return null;
  }
  function hex(rgb) {
    var f = function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"); };
    return "#" + f(rgb.r) + f(rgb.g) + f(rgb.b);
  }
  function mix(a, b, t) {
    var x = toRgb(a), y = toRgb(b);
    if (!x || !y) return a;
    return hex({ r: x.r + (y.r - x.r) * t, g: x.g + (y.g - x.g) * t, b: x.b + (y.b - x.b) * t });
  }
  function alpha(c, a) {
    var x = toRgb(c);
    return x ? "rgba(" + x.r + "," + x.g + "," + x.b + "," + a + ")" : c;
  }
  function lum(c) {
    var x = toRgb(c);
    if (!x) return 0.5;
    var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(x.r) + 0.7152 * f(x.g) + 0.0722 * f(x.b);
  }
  function contrast(a, b) {
    var x = lum(a), y = lum(b);
    var hi = Math.max(x, y), lo = Math.min(x, y);
    return (hi + 0.05) / (lo + 0.05);
  }
  /* the ink that reads best on this colour: white while it still holds up,
     near-black after that (buttons and pills are small, so 3:1 is the floor) */
  function readable(bg) {
    return contrast(bg, "#FFFFFF") >= 3 ? "#FFFFFF" : "#0B0C0A";
  }

  /* ---------------- state ---------------- */
  var DEFAULTS = { design: "store-lime-dark", accent: "", surface: "", bgColor: "", radius: "", fontAr: "", fontEn: "", bg: "auto" };

  function find(id) {
    for (var i = 0; i < DESIGNS.length; i++) if (DESIGNS[i].id === id) return DESIGNS[i];
    return null;
  }

  function read() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    var s = Object.assign({}, DEFAULTS);
    if (raw && typeof raw === "object") {
      if (find(raw.design)) s.design = raw.design;
      if (typeof raw.accent === "string") s.accent = raw.accent;
      if (typeof raw.surface === "string") s.surface = raw.surface;
      if (typeof raw.bgColor === "string") s.bgColor = raw.bgColor;
      if (typeof raw.radius === "string") s.radius = raw.radius;
      if (raw.fontAr && AR_FONTS[raw.fontAr]) s.fontAr = raw.fontAr;
      if (raw.fontEn && EN_FONTS[raw.fontEn]) s.fontEn = raw.fontEn;
      if (raw.bg === "light" || raw.bg === "dark") s.bg = raw.bg;
    }
    return s;
  }
  function write(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; }
  }

  /* ---------------- design + overrides -> one token set ---------------- */
  function resolve(state) {
    var d = find(state.design) || DESIGNS[0];
    var t = Object.assign({}, d.t);
    var font = FONTS[state.font] || FONTS[t.font] || FONTS.sans;

    if (state.bg === "light" && lum(t.bg) < 0.45) {
      t.bg = "#FFFFFF"; t.surface = "#F5F5F1"; t.text = "#121316"; t.muted = "#686D73"; t.line = "rgba(18,19,22,.12)";
    } else if (state.bg === "dark" && lum(t.bg) > 0.45) {
      t.bg = "#0B0C0E"; t.surface = "#15171B"; t.text = "#F3F5F8"; t.muted = "#9AA3AC"; t.line = "rgba(243,245,248,.14)";
    }
    /* a hand-picked background or card colour: text and lines follow it */
    var customGround = false;
    if (state.bgColor && toRgb(state.bgColor)) { t.bg = state.bgColor; customGround = true; }
    if (state.surface && toRgb(state.surface)) { t.surface = state.surface; customGround = true; }
    if (customGround) {
      var base = readable(t.bg);
      t.text = base;
      t.muted = mix(base, t.bg, 0.38);
      t.line = alpha(base, 0.14);
    }
    if (state.accent && toRgb(state.accent)) {
      t.accent = state.accent;
      t.accentText = readable(t.accent);
    }
    if (state.radius) t.radius = state.radius;

    /* two independent choices: Arabic face and Latin face */
    var role = ROLE_FONTS[t.font] || ROLE_FONTS.sans;
    var arId = (state.fontAr && AR_FONTS[state.fontAr]) ? state.fontAr : role.ar;
    var enId = (state.fontEn && EN_FONTS[state.fontEn]) ? state.fontEn : role.en;
    var arFam = (AR_FONTS[arId] || AR_FONTS.cairo).f;
    var enFam = (EN_FONTS[enId] || EN_FONTS.cairo).f;
    var stack = "'" + enFam + "','" + arFam + "',system-ui,sans-serif";
    t.fontAr = arId;
    t.fontEn = enId;
    t.font = t.font;

    var dark = lum(t.bg) < 0.45;
    var r = parseInt(t.radius, 10) || 14;
    var shadow = dark
      ? { 1: "0 1px 2px rgba(0,0,0,.45)", 2: "0 12px 32px rgba(0,0,0,.55)", 3: "0 40px 90px -30px rgba(0,0,0,.80)" }
      : { 1: "0 1px 2px rgba(16,18,22,.06)", 2: "0 10px 28px rgba(16,18,22,.10)", 3: "0 36px 80px -32px rgba(16,18,22,.22)" };

    return {
      id: d.id, name: d.name, cat: d.cat, layout: d.layout, note: d.note, dark: dark,
      families: { ar: arFam, en: enFam },
      tokens: t,
      vars: {
        "--paper": t.bg,
        "--paper-86": alpha(t.bg, 0.86),
        "--paper-92": alpha(t.bg, 0.92),
        "--panel": mix(t.bg, t.surface, 0.6),
        "--surface": t.surface,
        "--surface-2": mix(t.surface, t.text, 0.07),
        "--ink": t.text,
        "--ink-2": mix(t.text, t.bg, 0.18),
        "--ink-3": t.muted,
        "--line": t.line,
        "--line-2": mix(t.text, t.bg, 0.26),
        "--accent": t.accent,
        "--accent-d": mix(t.accent, dark ? "#000000" : "#FFFFFF", 0.22),
        "--accent-soft": alpha(t.accent, 0.14),
        "--on-accent": t.accentText,
        "--r-xs": Math.max(4, Math.round(r * 0.45)) + "px",
        "--r-sm": Math.max(6, Math.round(r * 0.7)) + "px",
        "--r-md": r + "px",
        "--r-lg": Math.round(r * 1.25) + "px",
        "--font-d": stack,
        "--font-b": stack,
        "--font-ar": "'" + arFam + "',system-ui,sans-serif",
        "--font-en": "'" + enFam + "',system-ui,sans-serif",
        "--sh-1": shadow[1],
        "--sh-2": shadow[2],
        "--sh-3": shadow[3]
      }
    };
  }

  /* ---------------- fonts on demand ----------------
     The page ships with a small set; any other family is pulled from
     Google Fonts the moment it is chosen (or when a picker opens). */
  var loadedFonts = {};
  function ensureFonts(families) {
    var add = (families || []).filter(function (f) { return f && !loadedFonts[f]; });
    if (!add.length) return;
    add.forEach(function (f) { loadedFonts[f] = true; });
    var url = "https://fonts.googleapis.com/css2?" + add.map(function (f) {
      return "family=" + encodeURIComponent(f).replace(/%20/g, "+");
    }).join("&") + "&display=swap";
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = url;
    document.head.appendChild(link);
  }

  /* ---------------- paint ---------------- */
  var listeners = [];
  var last = null;

  function apply(state) {
    var s = state || read();
    var out = resolve(s);
    var root = document.documentElement;
    Object.keys(out.vars).forEach(function (k) { root.style.setProperty(k, out.vars[k]); });
    ensureFonts([out.families.ar, out.families.en]);
    root.setAttribute("data-theme", out.id);
    root.setAttribute("data-lum", out.dark ? "dark" : "light");
    root.style.colorScheme = out.dark ? "dark" : "light";
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", out.tokens.bg);
    last = { state: s, out: out };
    listeners.forEach(function (fn) { try { fn(out, s); } catch (e) {} });
    return out;
  }

  function set(patch) {
    var s = Object.assign(read(), patch || {});
    if (!find(s.design)) s.design = DEFAULTS.design;
    write(s);
    return apply(s);
  }

  function reset() {
    var keep = read().design;
    write(Object.assign({}, DEFAULTS, { design: keep }));
    return apply(read());
  }

  window.StoreTheme = {
    KEY: KEY,
    DESIGNS: DESIGNS,
    CATS: CATS,
    FONTS: FONTS,
    AR_FONTS: AR_FONTS,
    EN_FONTS: EN_FONTS,
    ROLE_FONTS: ROLE_FONTS,
    PALETTES: PALETTES,
    DEFAULTS: DEFAULTS,
    get: read,
    set: set,
    reset: reset,
    apply: apply,
    resolve: resolve,
    current: function () { return last ? last.out : apply(read()); },
    ensureFonts: ensureFonts,
    onChange: function (fn) { if (typeof fn === "function") listeners.push(fn); },
    mix: mix, alpha: alpha, readable: readable, lum: lum
  };

  apply(read());
})();

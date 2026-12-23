/* ============================================================
   ELECTRO TISSA — store #2 · product data
   The built-in product list. app.js reads window.ET_DEFAULT_PRODUCTS
   and admin.html reads the same list, so the two pages can never
   disagree about what the store contains.
   ============================================================ */

window.ET_DEFAULT_PRODUCTS = [
  { id:"n105", brand:"نوكيا", name:"نوكيا 105", cat:"الهواتف", price:199, old:249, stock:58, min:34, img:"nokia-105-560.jpg",
    desc:"هاتف نوكيا 105 بشاشة ملوّنة، بطارية تدوم أيامًا، ولوحة مفاتيح كبيرة سهلة في الكتابة.",
    specs:["شاشة ملوّنة 1.8 بوصة","بطارية تدوم طويلًا","مصباح وراديو FM"] },
  { id:"n1202", brand:"نوكيا", name:"نوكيا 1202", cat:"الهواتف", price:179, old:null, stock:72, min:47, img:"nokia-1202-560.jpg",
    desc:"نوكيا 1202 بسيط وسهل، شاشة واضحة وصوت عالٍ. مناسب للاستعمال اليومي أو كهاتف ثانٍ.",
    specs:["شاشة واضحة","صوت عالٍ","خفيف في الجيب"] },
  { id:"n1280", brand:"نوكيا", name:"نوكيا 1280", cat:"الهواتف", price:249, old:279, stock:66, min:41, img:"nokia-1280-560.jpg",
    desc:"نوكيا 1280 خفيف في الجيب، لوحة مفاتيح كبيرة وشاشة ملوّنة. بطارية تدوم طويلًا.",
    specs:["لوحة مفاتيح كبيرة","شاشة ملوّنة","بطارية طويلة العمر"] },
  { id:"itel", brand:"itel", name:"itel it2163", cat:"الهواتف", price:189, old:null, stock:55, min:38, img:"itel-it2163-560.jpg",
    desc:"itel it2163 براديو FM بدون سماعات وبطارية 1000mAh. هاتف عملي بسعر مناسب.",
    specs:["راديو FM بدون سماعات","بطارية 1000mAh","هاتف عملي"] },
  { id:"cable-lightning", brand:"عام", name:"كابل USB-C إلى Lightning", cat:"الكابلات", price:79, old:99, stock:84, min:50, img:"cable-lightning-560.jpg",
    desc:"كابل متين للشحن ونقل البيانات، يعمل مع الآيفون والأجهزة التي تحتوي منفذ Lightning.",
    specs:["شحن ونقل بيانات","متين","مناسب للآيفون"] },
  { id:"cable-usbc", brand:"عام", name:"كابل USB-C إلى USB-C", cat:"الكابلات", price:79, old:null, stock:49, min:31, img:"cable-usbc-560.jpg",
    desc:"كابل USB-C إلى USB-C للشحن السريع ونقل الملفات. طول مناسب للاستعمال اليومي.",
    specs:["شحن سريع","نقل ملفات","طول مناسب"] },
  { id:"charger-25w", brand:"عام", name:"شاحن USB-C 25 واط", cat:"الشواحن", price:149, old:null, stock:70, min:43, img:"charger-25w-560.jpg",
    desc:"شاحن 25 واط بمنفذ USB-C، يشحن الهاتف بسرعة ويبقى باردًا. صالح للهواتف والأجهزة الصغيرة.",
    specs:["25 واط","منفذ USB-C","يبقى باردًا"] },
  { id:"watch-z16", brand:"Z16", name:"ساعة Z16 Pro الذكية", cat:"الإكسسوارات", price:299, old:349, stock:52, min:36, img:"watch-z16pro-560.jpg",
    desc:"ساعة Z16 Pro الذكية: إشعارات، قياس النبض والخطوات، وبطارية تدوم. تأتي مع شاحن.",
    specs:["إشعارات","نبض وخطوات","تأتي مع شاحن"] }
];

/* المستويات (tiers) — البوابة الوحيدة للميزات.
 * لا فوترة هنا: المستوى محفوظ في إعدادات الجهاز، ويُبدَّل من الإعدادات للتجربة.
 * إضافة باقة أو تغيير ميزة = تعديل هذا الملف فقط.
 */
window.HANOUTI_TIERS = {
  starter: {
    label: 'الأساسية',
    price: 200,
    features: ['products', 'sell', 'archive', 'labels', 'receipt']
  },
  shop: {
    label: 'المحل',
    price: 500,
    features: ['products', 'sell', 'archive', 'labels', 'receipt', 'customers', 'stats', 'team']
  },
  pro: {
    label: 'الكاملة',
    price: 750,
    features: ['products', 'sell', 'archive', 'labels', 'receipt', 'customers', 'stats', 'team',
      'restock', 'suppliers', 'backup', 'log']
  }
};

window.HANOUTI_TIER = 'pro';

window.featureOn = function (name) {
  var tier = window.HANOUTI_TIERS[window.HANOUTI_TIER] || window.HANOUTI_TIERS.pro;
  return tier.features.indexOf(name) !== -1;
};

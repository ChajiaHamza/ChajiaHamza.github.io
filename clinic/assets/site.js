/* ==========================================================================
   مركز الشفاء الطبي — سكربت الموقع
   ========================================================================== */
(function () {
  'use strict';
  var C = window.Clinic;
  var site = C.loadSite();
  var design = C.getDesign(site.design);
  C.applyTheme(design, site);

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------------- ربط النصوص والروابط ---------------- */
  var phone = site.clinic.phone;
  var greet = 'السلام عليكم، بغيت نحجز موعد في ' + site.clinic.name + '.';

  var texts = {
    'clinic.name': site.clinic.name,
    'clinic.taglineShort': site.clinic.taglineShort,
    'clinic.heroBadge': site.clinic.heroBadge,
    'clinic.about': site.clinic.about,
    'clinic.aboutShort': site.clinic.aboutShort,
    'clinic.address': site.clinic.address,
    'clinic.phone': phone,
    'clinic.years': site.stats.years,
    'clinic.specialties': site.stats.specialties,
    'clinic.days': site.stats.days
  };
  var hrefs = {
    'clinic.tel': C.telHref(phone),
    'clinic.wa': C.waHref(phone, greet),
    'clinic.map': site.clinic.mapUrl || C.mapHref(site.clinic.address, site.clinic.name)
  };

  $$('[data-bind]').forEach(function (el) {
    var k = el.getAttribute('data-bind');
    if (texts[k] !== undefined && texts[k] !== '') el.textContent = texts[k];
  });
  $$('[data-bind-href]').forEach(function (el) {
    var k = el.getAttribute('data-bind-href');
    if (hrefs[k]) el.setAttribute('href', hrefs[k]);
  });

  var mapFrame = document.getElementById('mapFrame');
  if (mapFrame) {
    var embed = C.mapEmbed(site);
    if (!embed) {
      mapFrame.closest('.map-card').style.display = 'none';
    } else if ('IntersectionObserver' in window) {
      // نحمّل الخريطة فقط عندما تقترب من الشاشة، بعد أن يأخذ الإطار حجمه النهائي
      var mapIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          mapFrame.src = embed;
          mapIO.disconnect();
        });
      }, { rootMargin: '400px 0px' });
      mapIO.observe(mapFrame.closest('.map-card'));
    } else {
      mapFrame.src = embed;
    }
  }

  document.title = site.clinic.name + ' — ' + site.clinic.taglineShort;
  $('#year').textContent = new Date().getFullYear();
  if (!site.showCredit) $('#credit').style.display = 'none';

  /* ---------------- حالة العيادة اليوم ---------------- */
  function renderStatus() {
    var st = C.openState(site);
    var pill = $('#statusPill'), txt = $('#statusText'), hours = $('#todayHours'), day = $('#todayName'), next = $('#nextOpen');
    var row = st.today;
    var isOpen = st.open;

    pill.classList.toggle('is-open', isOpen);
    pill.classList.toggle('is-closed', !isOpen);
    txt.textContent = isOpen ? 'مفتوح الآن' : 'مغلق الآن';
    day.textContent = C.dayName(new Date().getDay());
    hours.textContent = row.closed ? 'مغلق اليوم' : row.open + ' — ' + row.close;

    var dot = $('#heroDot');
    if (dot) dot.classList.toggle('on', isOpen);

    next.innerHTML = '';
    if (isOpen) {
      var c = C.toMin(row.close), now = new Date();
      var left = c - (now.getHours() * 60 + now.getMinutes());
      var span = document.createElement('span');
      span.className = 'hc-open-note';
      span.textContent = 'يغلق بعد ' + Math.max(1, Math.round(left)) + ' دقيقة';
      next.appendChild(span);
    } else {
      var n = C.nextOpening(site);
      if (n) {
        var s = document.createElement('span');
        s.className = 'hc-next-note';
        s.innerHTML = 'يفتح ' + (n.inDays === 0 ? 'اليوم' : (n.inDays === 1 ? 'غداً' : C.dayName(n.day))) + ' على الساعة <b>' + n.at + '</b>';
        next.appendChild(s);
      }
    }
  }
  renderStatus();
  setInterval(renderStatus, 60000);

  /* ---------------- الخدمات ---------------- */
  var svcGrid = $('#svcGrid');
  function renderServices() {
    svcGrid.innerHTML = '';
    site.services.forEach(function (s, i) {
      var card = document.createElement('article');
      card.className = 'svc';
      card.style.setProperty('--i', i);
      card.innerHTML =
        '<span class="svc-ic"><svg class="ic"><use href="#i-' + (s.icon || 'steth') + '"/></svg></span>' +
        '<h3></h3><p class="svc-desc"></p>' +
        '<div class="svc-meta"><span class="price"></span><span class="dur"><svg class="ic"><use href="#i-clock"/></svg> <span></span></span></div>' +
        '<button type="button" class="svc-btn">احجز هذه الخدمة <svg class="ic"><use href="#i-arrow"/></svg></button>';
      $('h3', card).textContent = s.name;
      $('.svc-desc', card).textContent = s.desc;
      $('.price', card).textContent = C.money(s.price);
      $('.dur span', card).textContent = s.dur + ' دقيقة';
      $('.svc-btn', card).addEventListener('click', function () {
        var sel = $('#fService');
        sel.value = s.name;
        document.getElementById('booking').scrollIntoView({ behavior: 'smooth', block: 'start' });
        setTimeout(function () { $('#fName').focus({ preventScroll: true }); }, 500);
      });
      svcGrid.appendChild(card);
    });
  }
  renderServices();

  /* ---------------- الأطباء ---------------- */
  function initials(name) {
    var parts = String(name || '').replace(/^د\.\s*/, '').split(/\s+/).filter(Boolean);
    if (!parts.length) return '؟';
    if (parts.length === 1) return parts[0].charAt(0);
    return parts[0].charAt(0) + ' ' + parts[1].charAt(0);
  }
  function renderDoctors() {
    var grid = $('#docGrid');
    grid.innerHTML = '';
    site.doctors.forEach(function (d, i) {
      var el = document.createElement('article');
      el.className = 'doc';
      el.style.setProperty('--i', i);
      var named = /^\s*د\./.test(d.name || '');
      var avatar = d.photo
        ? '<span class="doc-av has-photo"><img alt="" loading="lazy"></span>'
        : (named ? '<span class="doc-av"><b></b></span>' : '<span class="doc-av role"><svg class="ic"><use href="#i-user"/></svg></span>');
      el.innerHTML = avatar +
        '<div class="doc-body"><h3></h3><span class="doc-spec"></span><p class="doc-bio"></p>' +
        '<div class="doc-tags"></div><div class="doc-years"><svg class="ic"><use href="#i-check"/></svg> <span></span></div></div>';
      if (d.photo) { $('.doc-av img', el).src = d.photo; }
      else if (named) { $('.doc-av b', el).textContent = initials(d.name); }
      $('h3', el).textContent = d.name;
      $('.doc-spec', el).textContent = d.spec;
      $('.doc-bio', el).textContent = d.bio || '';
      $('.doc-years span', el).textContent = d.years + ' سنة خبرة';
      (d.tags || []).forEach(function (t) {
        var sp = document.createElement('span'); sp.className = 'tag'; sp.textContent = t;
        $('.doc-tags', el).appendChild(sp);
      });
      grid.appendChild(el);
    });
  }
  renderDoctors();

  /* ---------------- أوقات العمل ---------------- */
  var ORDER = [1, 2, 3, 4, 5, 6, 0];
  function renderHours() {
    var table = $('#hoursTable'), grid = $('#hoursGrid');
    var today = new Date().getDay();
    table.innerHTML = '';
    grid.innerHTML = '';
    ORDER.forEach(function (d) {
      var row = C.hoursFor(site, d);
      var isToday = d === today;
      var tr = document.createElement('tr');
      if (isToday) tr.className = 'is-today';
      tr.innerHTML = '<th scope="row"></th><td></td>';
      $('th', tr).textContent = C.dayName(d);
      $('td', tr).textContent = row.closed ? 'مغلق' : row.open + ' — ' + row.close;
      table.appendChild(tr);

      var card = document.createElement('div');
      card.className = 'hcard' + (isToday ? ' is-today' : '') + (row.closed ? ' is-off' : '');
      card.innerHTML = '<span class="hcard-day"></span><span class="hcard-time"></span>' +
        (isToday ? '<span class="hcard-badge">اليوم</span>' : '');
      $('.hcard-day', card).textContent = C.dayName(d);
      $('.hcard-time', card).textContent = row.closed ? 'مغلق' : row.open + ' — ' + row.close;
      grid.appendChild(card);
    });
  }
  renderHours();

  /* ---------------- نموذج الحجز ---------------- */
  var form = $('#bookForm');
  var svcSelect = $('#fService');
  site.services.forEach(function (s) {
    var o = document.createElement('option');
    o.value = s.name; o.textContent = s.name + ' — ' + C.money(s.price);
    svcSelect.appendChild(o);
  });

  var dateInput = $('#fDate'), timeSelect = $('#fTime');
  var todayISO = C.isoLocal();
  dateInput.min = todayISO;

  function firstOpenDate() {
    for (var i = 0; i < 14; i++) {
      var iso = C.isoLocal(new Date(Date.now() + i * 86400000));
      if (C.slotsFor(site, iso).length) return iso;
    }
    return todayISO;
  }
  dateInput.value = firstOpenDate();

  function fillSlots() {
    var d = dateInput.value;
    timeSelect.innerHTML = '';
    var slots = C.slotsFor(site, d);
    if (!d) { timeSelect.innerHTML = '<option value="">اختر التاريخ أولاً</option>'; return; }
    if (!slots.length) {
      var row = C.hoursFor(site, new Date(d + 'T00:00:00').getDay());
      timeSelect.innerHTML = '<option value="">' + (row.closed ? 'العيادة مغلقة في هذا اليوم' : 'لا توجد أوقات متاحة، اختر يوماً آخر') + '</option>';
      return;
    }
    timeSelect.innerHTML = '<option value="">اختر الوقت</option>';
    slots.forEach(function (t) {
      var o = document.createElement('option'); o.value = t; o.textContent = t;
      timeSelect.appendChild(o);
    });
  }
  fillSlots();
  dateInput.addEventListener('change', fillSlots);

  function setErr(key, msg) {
    var el = $('[data-err="' + key + '"]', form);
    if (el) el.textContent = msg || '';
    var input = $('[name="' + key + '"]', form);
    if (input) input.classList.toggle('is-bad', !!msg);
  }
  $$('input, select, textarea', form).forEach(function (el) {
    el.addEventListener('input', function () { setErr(el.name, ''); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('#fName').value.trim(), phoneV = $('#fPhone').value.trim(),
      service = $('#fService').value, date = $('#fDate').value, time = $('#fTime').value, note = $('#fNote').value.trim();
    var ok = true;
    if (name.length < 3) { setErr('name', 'المرجو كتابة الاسم الكامل'); ok = false; }
    var digits = C.digits(phoneV);
    if (!/^(0|212)?[5-7]\d{8}$/.test(digits)) { setErr('phone', 'رقم الهاتف غير صحيح (مثال: 0612345678)'); ok = false; }
    if (!service) { setErr('service', 'اختر الخدمة'); ok = false; }
    if (!date) { setErr('date', 'اختر التاريخ'); ok = false; }
    if (!time) { setErr('time', 'اختر الوقت'); ok = false; }
    if (!ok) { var bad = $('.is-bad', form); if (bad) bad.focus(); return; }

    var appt = C.addAppt({ name: name, phone: phoneV, service: service, date: date, time: time, note: note });

    var lines = [
      'طلب موعد جديد — ' + site.clinic.name,
      'الاسم: ' + name,
      'الهاتف: ' + phoneV,
      'الخدمة: ' + service,
      'التاريخ: ' + C.arDate(date) + ' (' + date + ')',
      'الوقت: ' + time
    ];
    if (note) lines.push('ملاحظة: ' + note);
    var url = C.waHref(site.clinic.phone, lines.join('\n'));

    var okBox = $('#bookOk');
    $('#okText').textContent = name + '، طلبك لـ«' + service + '» يوم ' + C.arDate(date) + ' على الساعة ' + time + ' تم تسجيله. سنؤكد لك عبر واتساب.';
    var okWa = $('#okWa');
    okWa.setAttribute('href', url);
    okWa.style.display = url === '#' ? 'none' : '';
    form.classList.add('is-done');
    okBox.hidden = false;
    okBox.scrollIntoView({ behavior: 'smooth', block: 'center' });

    if (url !== '#') window.open(url, '_blank', 'noopener');
    form.reset();
    dateInput.value = firstOpenDate();
    fillSlots();
  });

  $('#okNew').addEventListener('click', function () {
    $('#bookOk').hidden = true;
    form.classList.remove('is-done');
    $('#fName').focus();
  });

  /* ---------------- التنقل والحركة ---------------- */
  var hdr = $('#hdr'), menuBtn = $('#menuBtn'), nav = $('#nav');
  function onScroll() { hdr.classList.toggle('is-scrolled', window.scrollY > 12); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.innerHTML = '<svg class="ic"><use href="#i-' + (open ? 'x' : 'menu') + '"/></svg>';
    });
    $$('a', nav).forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.innerHTML = '<svg class="ic"><use href="#i-menu"/></svg>';
      });
    });
  }

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('.svc, .doc, .hcard, .sec-head, .book-form, .book-copy, .loc-card, .map-art, .faq details').forEach(function (el) {
      el.classList.add('reveal'); io.observe(el);
    });
  } else {
    $$('.svc, .doc, .hcard').forEach(function (el) { el.classList.add('in'); });
  }
  // شبكة أمان: كل ما لم يظهر بعد يظهر تلقائياً بعد ثانيتين
  setTimeout(function () {
    $$('.reveal').forEach(function (el) { el.classList.add('in'); });
  }, 2200);
})();

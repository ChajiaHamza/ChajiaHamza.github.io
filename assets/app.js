/* Hamza — portfolio /new : language switch, contact modal, WhatsApp form */
(function () {
  "use strict";

  var PHONE = "212635070498";
  var STORE_KEY = "hamza-portfolio-lang";

  var TEXT = {
    ar: {
      title: "حمزة — مواقع للمتاجر والمهنيين",
      desc:
        "حمزة كيصاوب مواقع فالمغرب: متاجر، عيادات، ومكاتب. المنتجات والأثمنة فصفحة وحدة، الطلب كيوصل مباشرة على واتساب، ولوحة تحكم بسيطة باش تبدل اللي بغيتي براسك.",
      placeholder: "اختار من اللائحة",
      errShort: "عافاك كتب على الأقل جوج حروف.",
      errNeed: "عافاك اختار شنو محتاج.",
      errPhone: "غير الأرقام عافاك.",
      copied: "تنسخت",
      copy: "نسخ الرسالة",
      greet: "سلام، بغيت موقع.",
      lName: "الاسم",
      lBusiness: "المتجر أو المكتب",
      lCity: "المدينة",
      lNeed: "الخدمة",
      lPhone: "واتساب",
      lNote: "ملاحظة",
      source: "(من صفحة طلب الموقع)"
    },
    en: {
      title: "Hamza — Websites for shops and professionals",
      desc:
        "Hamza builds websites for shops, clinics and professionals in Morocco: products and prices on one page, orders that land on WhatsApp, and a simple dashboard to change things yourself.",
      placeholder: "Choose one",
      errShort: "Please write at least two letters.",
      errNeed: "Please choose what you need.",
      errPhone: "Numbers only, please.",
      copied: "Copied",
      copy: "Copy the message",
      greet: "Hi Hamza, I want a website.",
      lName: "Name",
      lBusiness: "Shop or office",
      lCity: "City",
      lNeed: "What I need",
      lPhone: "WhatsApp",
      lNote: "Note",
      source: "(from the site's request form)"
    }
  };

  var html = document.documentElement;
  var modal = document.getElementById("contactModal");
  var card = modal.querySelector(".modal-card");
  var form = document.getElementById("contactForm");
  var errBox = document.getElementById("formErr");
  var fallback = document.getElementById("fallback");
  var waLink = document.getElementById("waLink");
  var copyBtn = document.getElementById("copyBtn");
  var lastFocus = null;
  var pendingMessage = "";
  var copyTimer = null;

  function lang() {
    return html.getAttribute("lang") === "en" ? "en" : "ar";
  }
  function t() {
    return TEXT[lang()];
  }

  /* ---------- language ---------- */
  function applyTexts() {
    var L = lang();
    var T = t();

    document.title = T.title;
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", T.desc);
    var ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute("content", T.title);
    var ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute("content", T.desc);
    var ogLocale = document.querySelector('meta[property="og:locale"]');
    if (ogLocale) ogLocale.setAttribute("content", L === "ar" ? "ar_MA" : "en_US");
    var twTitle = document.querySelector('meta[name="twitter:title"]');
    if (twTitle) twTitle.setAttribute("content", T.title);
    var twDesc = document.querySelector('meta[name="twitter:description"]');
    if (twDesc) twDesc.setAttribute("content", T.desc);

    // select options
    var sel = document.getElementById("f-need");
    Array.prototype.forEach.call(sel.options, function (opt) {
      var label = opt.getAttribute("data-label-" + L);
      opt.textContent = label || T.placeholder;
    });
    if (!sel.value) sel.selectedIndex = 0;

    // placeholders
    Array.prototype.forEach.call(document.querySelectorAll("[data-ph-ar]"), function (el) {
      el.setAttribute("placeholder", el.getAttribute("data-ph-" + L));
    });

    // copy button label (unless it is showing "copied")
    if (!copyTimer) {
      var span = copyBtn.querySelector('[data-lang="' + L + '"]');
      if (span) span.textContent = T.copy;
    }

    // image alts that are language bound
    Array.prototype.forEach.call(document.querySelectorAll("[data-alt-ar]"), function (el) {
      var alt = el.getAttribute("data-alt-" + L);
      if (alt) el.setAttribute("alt", alt);
    });

    // aria labels that are language bound
    Array.prototype.forEach.call(document.querySelectorAll("[data-set-lang]"), function (b) {
      var target = b.getAttribute("data-set-lang");
      b.setAttribute("aria-pressed", String(target === L));
      b.setAttribute(
        "aria-label",
        target === "ar" ? "التبديل إلى العربية" : "Switch to English"
      );
    });

  }

  function setLang(L, save) {
    html.setAttribute("lang", L);
    html.setAttribute("dir", L === "ar" ? "rtl" : "ltr");
    applyTexts();
    if (save) {
      try {
        localStorage.setItem(STORE_KEY, L);
      } catch (e) {}
    }
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-set-lang]"), function (btn) {
    btn.addEventListener("click", function () {
      setLang(btn.getAttribute("data-set-lang"), true);
    });
  });

  var saved = null;
  try {
    saved = localStorage.getItem(STORE_KEY);
  } catch (e) {}
  var browserLang = (navigator.languages && navigator.languages[0]) || navigator.language || "";
  var initialLang =
    saved === "ar" || saved === "en" ? saved : /^en\b/i.test(browserLang) ? "en" : "ar";
  setLang(initialLang, false);

  /* ---------- modal ---------- */
  function focusables() {
    return Array.prototype.filter.call(
      card.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'),
      function (el) {
        return el.offsetParent !== null;
      }
    );
  }

  function openModal(trigger) {
    lastFocus = trigger || document.activeElement;
    modal.hidden = false;
    document.body.classList.add("no-scroll");
    fallback.hidden = true;
    errBox.hidden = true;
    var first = document.getElementById("f-name");
    // let the browser paint before moving focus
    requestAnimationFrame(function () {
      (first || card).focus();
    });
  }

  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("no-scroll");
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-contact]"), function (btn) {
    btn.addEventListener("click", function () {
      openModal(btn);
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-close-modal]"), function (el) {
    el.addEventListener("click", closeModal);
  });

  document.addEventListener("keydown", function (e) {
    if (modal.hidden) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeModal();
      return;
    }
    if (e.key !== "Tab") return;
    var list = focusables();
    if (!list.length) return;
    var first = list[0];
    var last = list[list.length - 1];
    var active = document.activeElement;
    if (e.shiftKey && (active === first || active === card)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  });

  /* ---------- form ---------- */
  function setErr(msg) {
    if (!msg) {
      errBox.hidden = true;
      errBox.textContent = "";
      return;
    }
    errBox.textContent = msg;
    errBox.hidden = false;
  }

  function buildMessage() {
    var T = t();
    var name = form.name.value.trim();
    var business = form.business.value.trim();
    var city = form.city.value.trim();
    var needOpt = form.need.options[form.need.selectedIndex];
    var need = needOpt ? needOpt.getAttribute("data-label-" + lang()) : "";
    var phone = form.phone.value.trim();
    var note = form.note.value.trim();

    var lines = [T.greet, ""];
    lines.push(T.lName + ": " + name);
    lines.push(T.lBusiness + ": " + business);
    lines.push(T.lCity + ": " + city);
    lines.push(T.lNeed + ": " + need);
    if (phone) lines.push(T.lPhone + ": " + phone);
    if (note) lines.push(T.lNote + ": " + note);
    lines.push("");
    lines.push(T.source);
    return lines.join("\n");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var T = t();
    var name = form.name.value.trim();
    var business = form.business.value.trim();
    var city = form.city.value.trim();
    var phone = form.phone.value.trim();

    if (name.length < 2) {
      setErr(T.errShort);
      form.name.focus();
      return;
    }
    if (business.length < 2) {
      setErr(T.errShort);
      form.business.focus();
      return;
    }
    if (city.length < 2) {
      setErr(T.errShort);
      form.city.focus();
      return;
    }
    if (!form.need.value) {
      setErr(T.errNeed);
      form.need.focus();
      return;
    }
    if (phone && !/^[0-9+\s().-]+$/.test(phone)) {
      setErr(T.errPhone);
      form.phone.focus();
      return;
    }

    setErr(null);
    pendingMessage = buildMessage();
    var url = "https://wa.me/" + PHONE + "?text=" + encodeURIComponent(pendingMessage);
    waLink.setAttribute("href", url);
    fallback.hidden = false;
    window.open(url, "_blank", "noopener");
  });

  copyBtn.addEventListener("click", function () {
    var T = t();
    function done() {
      var span = copyBtn.querySelector('[data-lang="' + lang() + '"]');
      if (!span) return;
      span.textContent = T.copied;
      clearTimeout(copyTimer);
      copyTimer = setTimeout(function () {
        copyTimer = null;
        span.textContent = t().copy;
      }, 2200);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(pendingMessage).then(done, fallbackCopy);
    } else {
      fallbackCopy();
    }
    function fallbackCopy() {
      var ta = document.createElement("textarea");
      ta.value = pendingMessage;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        done();
      } catch (err) {}
      document.body.removeChild(ta);
    }
  });
})();

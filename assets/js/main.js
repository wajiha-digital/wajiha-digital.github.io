// كياخد القيم من config.js وكيعمرهم فالصفحة.
// إلا ما خدمش الجافاسكريبت، الروابط والأثمنة المكتوبة فـ HTML كيبقاو باينين.
(function () {
  const config = window.WAJIHA;

  if (config) {
    fillContacts();
    fillPrices();
  }
  revealSections();

  function fillContacts() {
    // روابط واتساب: كنبدلو غير الرقم، والرسالة (?text=...) كتبقى كيف ما هي.
    document.querySelectorAll('a[href^="https://wa.me/"]').forEach(function (link) {
      const url = new URL(link.href);
      url.pathname = "/" + config.whatsapp;
      link.href = url.href;
    });

    // الرقم اللي كيبان للناس: 212614976244
    // بالعربية: 06 14 97 62 44، وبالفرنسية والإنجليزية: ‎+212 6 14 97 62 44
    const digits = config.whatsapp.replace(/^212/, "");
    const pairs = digits.slice(1).match(/../g).join(" ");
    const prefix = document.documentElement.lang === "ar" ? "0" : "+212 ";
    document.querySelectorAll("[data-phone]").forEach(function (el) {
      el.textContent = prefix + digits[0] + " " + pairs;
    });

    document.querySelectorAll("[data-instagram]").forEach(function (link) {
      link.href = "https://www.instagram.com/" + config.instagram + "/";
      link.textContent = "@" + config.instagram;
    });
  }

  function fillPrices() {
    document.querySelectorAll("[data-price]").forEach(function (el) {
      el.textContent = config.prices[el.dataset.price];
    });
    // showPrices: false كتخبي الأرقام وكتبين «الثمن على حساب المحل».
    document.querySelectorAll(".price").forEach(function (el) { el.hidden = !config.showPrices; });
    document.querySelectorAll(".price-ask").forEach(function (el) { el.hidden = config.showPrices; });
  }

  // الأقسام كيبانو بشوية ملي كيوصل ليهم الزائر.
  function revealSections() {
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px" });

    document.querySelectorAll("main section:not(.hero) > .wrap").forEach(function (el) {
      // اللي باين من الأول ما كنخبيوهش.
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      el.classList.add("reveal");
      observer.observe(el);
    });
  }
})();

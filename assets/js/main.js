// كياخد القيم من config.js وكيعمرهم فالصفحة.
// إلا ما خدمش الجافاسكريبت، الروابط المكتوبة فـ HTML كيبقاو خدامين.
(function () {
  const config = window.WAJIHA;
  if (!config) return;

  // 1. روابط واتساب: كنبدلو غير الرقم، والرسالة (?text=...) كتبقى كيف ما هي.
  document.querySelectorAll('a[href^="https://wa.me/"]').forEach(function (link) {
    const url = new URL(link.href);
    url.pathname = "/" + config.whatsapp;
    link.href = url.href;
  });

  // 2. رابط وسمية الإنستغرام.
  document.querySelectorAll("[data-instagram]").forEach(function (link) {
    link.href = "https://www.instagram.com/" + config.instagram + "/";
    link.textContent = "@" + config.instagram;
  });
})();

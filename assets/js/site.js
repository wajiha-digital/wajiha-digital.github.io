// site.js: الصفحات ديال واجهة (الرئيسية، أعمالنا، الباقات، من نحن).
// الرقم والأثمنة كيجيو من config.js. النصوص كيجيو من الصفحة (data-...)، لهذا نفس الملف كيخدم لثلاث لغات.
(function () {
  const C = window.WAJIHA;
  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
  const wa = text => 'https://wa.me/' + C.whatsapp + '?text=' + encodeURIComponent(text);

  // كنبدلو غير الرقم، والرسالة اللي فالرابط كتبقى كيف ما هي
  $$('a[href^="https://wa.me/"]').forEach(a => { const u = new URL(a.href); u.pathname = '/' + C.whatsapp; a.href = u.href; });
  $$('[data-price]').forEach(e => { e.textContent = C.prices[e.dataset.price]; });
  // صفحة المتاجر: الثمن كيدخل فرسالة واتساب من config.js
  $$('a[data-msg]').forEach(a => {
    const m = C.showPrices ? a.dataset.msg : a.dataset.msg.replace(/ \([^)]*\)/, '');
    a.href = wa(m.replace('{price}', C.prices[a.dataset.pack]));
  });
  // showPrices: false كتخبي الأثمنة من الباقات ومن رسالة واتساب، وكتبين «الثمن حسب المحل»
  if (!C.showPrices) $$('.num').forEach(e => { e.style.display = 'none'; });

  // ---- الرئيسية: الضغط على سمية كيبدل الصورة اللي فالهاتف ----
  const names = $('.names');
  if (names) {
    const screen = $('.screen'), img = screen.querySelector('img'), open = $('#open'), tryIt = $('#try');
    let frame;

    // الموقع الحي كيتحل غير ملي كيضغط الزائر على «جرّبه». قبل منها غير صورة، باش التمرير وTab ما يوحلوش وسط الهاتف.
    const stop = () => {
      if (frame) { frame.remove(); frame = null; }
      screen.classList.remove('live');
      tryIt.textContent = tryIt.dataset.on;
    };
    const start = () => {
      const f = frame = document.createElement('iframe');
      f.title = img.alt;
      f.onload = () => {
        const d = f.contentDocument;
        if (!d || d.URL === 'about:blank') return;
        d.head.insertAdjacentHTML('beforeend', '<style>html{scrollbar-width:none}</style>');
        // «رجوع لواجهة» وسط الهاتف ما خاصهاش تحل الصفحة القديمة هنا
        d.addEventListener('click', e => {
          const a = e.target.closest('a');
          if (a && a.origin === location.origin && !a.pathname.includes('/amtila/')) e.preventDefault();
        }, true);
        screen.classList.add('live');
      };
      f.src = open.href;
      screen.append(f);
      tryIt.textContent = tryIt.dataset.off;
    };

    names.onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      stop();
      names.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      img.src = b.dataset.img;
      img.alt = b.dataset.alt;
      open.href = b.dataset.url;
      open.querySelector('.sr-only').textContent = ' ' + b.dataset.name;
    };

    // التجربة غير فالحاسوب. فالهاتف الزائر كيضغط «شاهد الموقع» وكيشوفو كامل.
    if (matchMedia('(min-width: 760px) and (hover: hover)').matches) {
      tryIt.hidden = false;
      tryIt.onclick = () => frame ? stop() : start();
    }
  }

  // ---- الباقات: الباقة ونوع المحل كيدخلو فرسالة واتساب ----
  const form = $('#order');
  if (form) {
    const msg = C.showPrices ? form.dataset.msg : form.dataset.msg.replace(/ \([^)]*\)/, '');
    const update = () => {
      const t = form.querySelector('[name=type]:checked'), p = form.querySelector('[name=pack]:checked');
      const price = C.prices[p.value], other = t.value === 'other';
      if (C.showPrices) $('#sum').textContent = price;
      else $('.total strong').textContent = form.dataset.ask;
      // «نوع آخر»: الرسالة كتسالي بـ «نوع المحل: » باش الزبون يكملها بيدو
      $('#send').href = wa(msg.replace('{pack}', p.dataset.name).replace('{price}', price) + (other ? '' : t.dataset.name));
      $('.shot').classList.toggle('other', other);
      if (!other) { $('#shot').src = t.dataset.img; $('#shot').alt = t.dataset.alt; }
    };
    form.onchange = update;
    update();
  }
})();

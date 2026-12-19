// الحجز ديال BERVANI: كتختار الخدمة والنهار والساعة، والرسالة كتكتب بوحدها.
//
// باش تبدل شي حاجة، بدلها فالصفحات الثلاثة (salon/ وsalon/en/ وsalon/ar/)، وهاد الملف كيقراها من تما:
//   - الخدمات: السمية والثمن من النص، والمدة من data-minutes
//   - أوقات العمل: من <time id="opens"> و <time id="closes">
//   - رقم الواتساب: data-whatsapp فالفورم. خاوي = نموذج، والزر كيدي لـ #model
(function () {
  const STEP = 30;      // موعد كل 30 دقيقة
  const NOTICE = 30;    // اليوم: أقل حاجة 30 دقيقة قبل
  const DAYS_SHOWN = 7;
  const DAYS_AR = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

  // الكلمات اللي كيكتبهم الحجز، على حساب لغة الصفحة (<html lang="...">)
  const WORDS = {
    fr: {
      locale: "fr-FR", today: "Aujourd’hui", tomorrow: "Demain", at: " à ", comma: ", ", currency: " DH",
      hello: "Bonjour, je souhaite prendre rendez-vous :", name: "Nom : ",
      moved: "L’horaire choisi n’est plus disponible. Nous avons pris le plus proche : "
    },
    en: {
      locale: "en-GB", today: "Today", tomorrow: "Tomorrow", at: " at ", comma: ", ", currency: " DH",
      hello: "Hello, I would like to book an appointment:", name: "Name: ",
      moved: "The time you chose is no longer available. We picked the closest one: "
    },
    ar: {
      today: "اليوم", tomorrow: "غداً", at: " على الساعة ", comma: "، ", currency: " درهم",
      hello: "السلام عليكم، أرغب في حجز موعد:", name: "الاسم: ",
      moved: "الموعد الذي اخترته لم يعد متاحاً، فاخترنا الأقرب: "
    }
  };
  const lang = document.documentElement.lang;
  const words = WORDS[lang];
  const byId = function (id) { return document.getElementById(id); };
  const form = byId("booking-form");
  const opens = toMinutes(byId("opens").textContent);
  const closes = toMinutes(byId("closes").textContent);

  // شنو اختار الزبون. null = مازال ما اختارش، وكناخدو أول حاجة ممكنة
  const choice = { day: null, time: null };
  // الموعد المكتوب دابا فالبطاقة
  const shown = { day: null, time: null };

  document.querySelectorAll("[data-needs-js]").forEach(function (el) { el.hidden = false; });
  // الرسالة: محلولة فالحاسوب، ومسدودة فالتيليفون باش ما تطوالش الصفحة
  byId("message-box").open = window.matchMedia("(min-width: 900px)").matches;
  update();
  followScroll();

  form.addEventListener("submit", function (event) { event.preventDefault(); });
  form.addEventListener("input", function (event) {
    if (event.target.name === "day") choice.day = Number(event.target.value);
    if (event.target.name === "time") choice.time = Number(event.target.value);
    update();
  });
  // الزبون خلى الصفحة محلولة ورجع ليها: كنحيدو الساعات اللي فاتو
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) update();
  });

  // قبل الإرسال كنتأكدو بلي الساعة اللي كيشوف الزبون مازال ممكنة. إلا فاتت كنوقفو ونوريوه الجديدة
  byId("send").addEventListener("click", function (event) {
    choice.day = shown.day;
    choice.time = shown.time;
    if (!update()) return;
    event.preventDefault();
    byId("moved").scrollIntoView({ block: "center" });
  });

  // ---------- الحساب ----------

  // "10:30" ← 630 دقيقة من نص الليل
  function toMinutes(text) {
    const parts = text.trim().split(":").map(Number);
    return parts[0] * 60 + parts[1];
  }

  function toClock(minutes) {
    const pad = function (n) { return String(n).padStart(2, "0"); };
    return pad(Math.floor(minutes / 60)) + ":" + pad(minutes % 60);
  }

  function currentService() {
    const input = form.querySelector('input[name="service"]:checked');
    const row = input.closest("label");
    return {
      name: row.querySelector(".service-title").textContent.trim(),
      arabic: input.dataset.ar,
      price: row.querySelector(".service-price b").textContent.trim(),
      minutes: Number(input.dataset.minutes)
    };
  }

  // الأيام الجاية، وكل نهار معاه الساعات اللي كتسالي فيهم الخدمة قبل ما يسد الصالون
  function availableDays(now, minutes) {
    return Array.from({ length: DAYS_SHOWN }, function (_, i) {
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      const earliest = i === 0 ? now.getHours() * 60 + now.getMinutes() + NOTICE : 0;
      const slots = [];
      for (let t = opens; t + minutes <= closes; t += STEP) {
        if (t >= earliest) slots.push(t);
      }
      const arabic = DAYS_AR[date.getDay()] + " " + date.getDate() + "/" + (date.getMonth() + 1);
      return {
        id: date.getTime(),
        number: date.getDate(),
        label: [words.today, words.tomorrow][i] || capital(weekday(date)),
        full: lang === "ar" ? arabic : weekday(date) + " " + date.getDate() + " " + month(date),
        arabic: arabic,
        slots: slots
      };
    });
  }

  function weekday(date) {
    return lang === "ar" ? DAYS_AR[date.getDay()] : date.toLocaleDateString(words.locale, { weekday: "long" });
  }

  function month(date) {
    return date.toLocaleDateString(words.locale, { month: "long" });
  }

  // بالفرنسية الأيام كيتكتبو بحرف صغير، وفأول السطر خاصو يكون كبير
  function capital(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function nearest(list, wanted) {
    return list.reduce(function (best, t) {
      return Math.abs(t - wanted) < Math.abs(best - wanted) ? t : best;
    });
  }

  // ---------- الرسم ----------

  // كترجع true إلا تبدل الموعد اللي اختار الزبون
  function update() {
    const service = currentService();
    const days = availableDays(new Date(), service.minutes);
    const open = days.filter(function (d) { return d.slots.length > 0; });
    const day = open.find(function (d) { return d.id === choice.day; }) || open[0];
    const time = choice.time === null ? day.slots[0] : nearest(day.slots, choice.time);

    // إلا تبدل الموعد اللي اختار الزبون، خاصنا نعلموه
    const moved = (choice.time !== null && choice.time !== time) ||
      (choice.day !== null && choice.day !== day.id);
    if (moved) {
      set("moved", words.moved + day.full + words.at + toClock(time) + ".");
      if (choice.time !== null) choice.time = time;
      if (choice.day !== null) choice.day = day.id;
    } else {
      set("moved", "");
    }

    shown.day = day.id;
    shown.time = time;

    draw("days", "day", day.id, days.map(function (d) {
      const number = document.createElement("b");
      number.textContent = d.number;
      return { value: d.id, disabled: d.slots.length === 0, content: [d.label, number] };
    }));
    draw("slots", "time", time, day.slots.map(function (t) {
      const text = document.createElement("bdi");
      text.dir = "ltr";
      text.textContent = toClock(t);
      return { value: t, disabled: false, content: [text] };
    }));

    const customer = form.elements.customer.value.trim();
    const price = service.price + words.currency;
    const message = [
      words.hello,
      service.name + " (" + price + ")",
      capital(day.full) + words.at + toClock(time)
    ];
    if (customer) message.push(words.name + customer);
    // الحلاق خاصو يفهم الحجز وخا الزبون كتب بلغة أخرى
    if (lang !== "ar") message.push(service.arabic + "، " + day.arabic + " على الساعة " + toClock(time));

    set("ticket-time", toClock(time));
    set("ticket-day", capital(day.full).startsWith(day.label) ? capital(day.full) : day.label + words.comma + day.full);
    set("ticket-service", service.name);
    set("ticket-end", toClock(time + service.minutes));
    set("ticket-price", price);
    set("bar-summary", day.label + " " + toClock(time) + words.comma + price);
    set("message", message.join("\n"));

    if (form.dataset.whatsapp) {
      byId("send").href = "https://wa.me/" + form.dataset.whatsapp + "?text=" + encodeURIComponent(message.join("\n"));
    }
    return moved;
  }

  // الشريط ديال التيليفون: وسط الحجز كيبين الموعد، وقدام البطاقة ولا الفوتر كيتخبى
  function followScroll() {
    const bar = byId("bar");
    const visible = {};
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { visible[entry.target.id] = entry.isIntersecting; });
      bar.hidden = Boolean(visible.ticket || visible.model);
      bar.querySelectorAll("[data-bar]").forEach(function (link) {
        link.hidden = (link.dataset.bar === "confirm") !== Boolean(visible["booking-form"]);
      });
    }, { rootMargin: "0px 0px -35% 0px" });
    [form, byId("ticket"), byId("model")].forEach(function (el) { observer.observe(el); });
  }

  // كيرسم الاختيارات. إلا ما تبدل والو كيبدل غير العلامة، باش الكلافيي ما يضيعش البلاصة ديالو
  function draw(boxId, name, selected, items) {
    const box = byId(boxId);
    const key = JSON.stringify(items.map(function (item) { return [item.value, item.disabled]; }));
    if (box.dataset.key !== key) {
      box.dataset.key = key;
      box.replaceChildren.apply(box, items.map(function (item) {
        const label = document.createElement("label");
        const input = document.createElement("input");
        label.className = "pick chip";
        input.type = "radio";
        input.name = name;
        input.value = item.value;
        input.disabled = item.disabled;
        label.append(input);
        label.append.apply(label, item.content);
        return label;
      }));
    }
    box.querySelectorAll("input").forEach(function (input) {
      input.checked = Number(input.value) === selected;
    });
  }

  // كنكتبو غير إلا تبدل النص، باش قارئ الشاشة ما يعاودش نفس الكلام
  function set(id, text) {
    const el = byId(id);
    if (el.textContent !== text) el.textContent = text;
  }
})();

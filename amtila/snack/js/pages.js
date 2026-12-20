// الرسم ديال كل صفحة. كل دالة كترجع { title, html }، وapp.js هو اللي كيحطها فالشاشة.

import * as store from './store.js';
import { field } from './forms.js';
import { lang, money, t } from './lang.js';
import { esc } from './util.js';
import { stage } from './stage.js?v=7';
import { backWave, frontWave, straw } from './wave.js';

const { findProduct } = store;

// ---------- أدوات صغار ----------

const nameOf = (product) => esc(product.name[lang]);
const productHref = (id) => '#/product/' + id;
const ofKind = (kind) => store.allProducts().filter((product) => product.kind === kind);
const imageOf = (product, size = '') => `assets/images/${product.image ?? product.id}${size}.webp`;

/** التصويرة الصغيرة (400 بكسل فالطول)، للوائح وللراس. */
export const thumb = (product, loading = 'lazy') => {
  const width = Math.round((product.width * 400) / product.height);
  return `<img src="${imageOf(product, '-s')}" alt="" width="${width}" height="400" loading="${loading}">`;
};

const price = (amount) => {
  const [number, ...unit] = money(amount).split(' ');
  return `<span class="price"><b>${number}</b> ${unit.join(' ')}</span>`;
};

/**
 * المشروب كيدخل للسلة ديريكت. الماكلة عندها صوص وزيادات، داكشي علاش كتدي لصفحة الاختيارات.
 */
const buyButton = (product) => (product.choices.length ? `
  <a class="btn" href="${productHref(product.id)}" aria-label="${esc(t.chooseOf(product.name[lang]))}">
    <span class="btn-text">${esc(t.choose)}</span><span class="btn-plus" aria-hidden="true">+</span>
  </a>` : `
  <button class="btn" type="button" data-action="add" data-id="${product.id}" aria-label="${esc(t.addOf(product.name[lang]))}">
    <span class="btn-text">${esc(t.add)}</span><span class="btn-plus" aria-hidden="true">+</span>
  </button>`);

// ---------- الفم ----------
// فالصفحة الأولى كيعض الماكلة، وفصفحة المشروبات كيتعمر بلون المشروب.

const tooth = (product, active) => `
  <button class="tooth" type="button" data-action="tooth" data-id="${product.id}" aria-pressed="${product.id === active}">${esc(product.tooth[lang])}</button>`;

const heroImage = (product, active) => `
  <img class="hero-image" data-image="${product.id}" src="${imageOf(product)}" alt="${nameOf(product)}"
    width="${product.width}" height="${product.height}" ${product.id === active ? 'fetchpriority="high"' : 'hidden'}>`;

const strawOf = (product, active) => (product.can
  ? `<div class="straws" data-straw="${product.id}" ${product.id === active ? '' : 'hidden'}>${straw(product.id)}</div>`
  : '');

export const heroName = (product) => `
  <a class="hero-name" href="${productHref(product.id)}">${nameOf(product)}</a>
  <span>${esc(product.text[lang])}</span>`;

export const heroBuy = (product) => price(product.price) + buyButton(product);

function hero({ kind, title, label, products, active, lastTooth = '' }) {
  const product = findProduct(active);
  const images = products.map((item) => heroImage(item, active)).join('');
  const inside = kind === 'drink'
    ? backWave + products.map((item) => strawOf(item, active)).join('') + images + frontWave
    : '<div class="tongue"></div>';
  return `
    <section class="hero hero-${kind}" id="hero" data-active="${active}">
      <div class="mouth">
        <div class="lips"><div class="stage">${inside}</div></div>
        ${kind === 'food' ? `<div class="stage"><div class="hero-shadow"></div>${images}</div>` : ''}
        <div class="teeth" role="group" aria-label="${esc(label)}">
          ${products.map((item) => tooth(item, active)).join('')}${lastTooth}
        </div>
      </div>
      <div class="hero-info">
        <h1 tabindex="-1">${esc(title)}</h1>
        <p id="hero-name" aria-live="polite">${heroName(product)}</p>
      </div>
      <div class="hero-buy" id="hero-buy">${heroBuy(product)}</div>
    </section>`;
}

// ---------- اللوائح ----------

const card = (product) => `
  <li class="card">
    <a class="card-link" href="${productHref(product.id)}">
      <span class="card-image">${thumb(product)}</span>
      <span class="card-name">${nameOf(product)}</span>
    </a>
    <p class="card-text">${esc(product.text[lang])}</p>
    ${price(product.price)}
    ${buyButton(product)}
  </li>`;

const foodList = (tag) => `
  <section class="food">
    <${tag} class="big-title" ${tag === 'h1' ? 'tabindex="-1"' : ''}>${esc(t.foodTitle)}</${tag}>
    <ul class="cards">${ofKind('food').map(card).join('')}</ul>
  </section>`;

const drinkList = () => `
  <section class="drinks">
    <h2 class="big-title">${esc(t.drinkTitle)}</h2>
    <div class="groups" aria-hidden="true"><span>${esc(t.juices)}</span><span>${esc(t.sodas)}</span><span>${esc(t.water)}</span></div>
    <ul class="cards">${ofKind('drink').map(card).join('')}</ul>
  </section>`;

function homePage() {
  const combo = findProduct('combo');
  return {
    title: '',
    html: `
      <div class="hero-wrap">
        ${hero({
          kind: 'food', title: t.bite, label: t.pickFood, active: 'burger',
          products: ['tacos', 'burger', 'panini', 'fries'].map(findProduct),
          lastTooth: `<a class="tooth" href="#/drinks">${esc(t.drinks)}</a>`,
        })}
        <a class="corner corner-start" href="#/food">
          <img src="assets/images/bag-s.webp" alt="" width="312" height="400">
          <span class="corner-title">${esc(t.delivery)}</span>
        </a>
        <a class="corner corner-end" href="${productHref(combo.id)}">
          ${thumb(combo)}
          <span><span class="corner-title">${nameOf(combo)}</span>${price(combo.price)}</span>
        </a>
      </div>
      ${foodList('h2')}
      ${drinkList()}`,
  };
}

const foodPage = () => ({ title: t.foodTitle, html: foodList('h1') + drinkList() });

const drinksPage = () => ({
  title: t.drinks,
  html: `
    <div class="hero-wrap">
      ${hero({ kind: 'drink', title: t.sip, label: t.pickDrink, products: ofKind('drink'), active: 'orange' })}
    </div>
    ${drinkList()}`,
});

// ---------- المنتج ----------

const optionInput = (group, option, choice) => {
  const picked = choice.picks[group];
  const many = store.isMany(group);
  const checked = picked.includes(option.id);
  const full = many && !checked && picked.length >= store.maxOf(group);
  return `
    <label>
      <input type="${many ? 'checkbox' : 'radio'}" name="${group}" value="${option.id}" ${checked ? 'checked' : ''} ${full ? 'disabled' : ''}>
      <span>${option.product ? thumb(option.product) : optionPic(group, option.id)}<b>${esc((option.product?.tooth ?? option.name)[lang])}</b>${option.add ? ` <bdi class="option-add" dir="ltr">+${option.add}</bdi>` : ''}</span>
    </label>`;
};

/** تصويرة صغيرة لكل صوص، وإضافة، وحجم ديال الفريت. الرقم هو الطول بالبيكسل. */
const FRIES_PIC = { small: 44, medium: 58, large: 74 };

function optionPic(group, id) {
  const pic = (file, height) => `<img src="assets/images/${file}.webp" alt="" style="height:${height}px" loading="lazy">`;
  if (group === 'sauce') return pic('sauce-' + id, 66);
  if (group === 'extras') return pic('cheese-stack', 66);
  if (['fries', 'friesSize'].includes(group) && FRIES_PIC[id]) return pic('fries-s', FRIES_PIC[id]);
  return '';
}

function optionGroup(product, group, choice) {
  const max = store.maxOf(group);
  return `
    <fieldset class="options options-${group}">
      <legend>${esc(t[group])}${max < Infinity ? ` <span>(${esc(t.upTo(max))})</span>` : ''}</legend>
      <div>${store.optionsOf(product, group).map((option) => optionInput(group, option, choice)).join('')}</div>
    </fieldset>`;
}

const stepper = ({ qty, action, key = '', label, min = 0 }) => `
  <div class="stepper" role="group" aria-label="${esc(label)}">
    <button type="button" data-action="${action}" data-step="-1" data-key="${esc(key)}" aria-label="${esc(t.less)}" ${qty <= min ? 'disabled' : ''}>−</button>
    <span aria-live="polite">${qty}</span>
    <button type="button" data-action="${action}" data-step="1" data-key="${esc(key)}" aria-label="${esc(t.more)}" ${qty >= store.MAX_QTY ? 'disabled' : ''}>+</button>
  </div>`;

export const buyBar = ({ choice, qty, editing }) => `
  ${stepper({ qty, action: 'qty', label: t.quantity, min: 1 })}
  <button class="btn btn-wide" type="button" data-action="add-choice">
    <span>${esc(editing ? t.save : t.add)}</span><span>${esc(money(store.unitPrice(choice) * qty))}</span>
  </button>`;

/** الفريت والمشروب كيجيو بوحدهم فواحد الإطار: «كمل الوجبة». */
const MEAL = ['fries', 'drink'];

/** الماكلة كتبان فيها الاختيارات. المشروبات عندهم تصويرة وحدة. */
const productImage = (product, choice) => (product.kind === 'food'
  ? `<div class="product-image live" id="stage">${stage(choice)}</div>`
  : `<div class="product-image"><img src="${imageOf(product)}" alt="" width="${product.width}" height="${product.height}"></div>`);

function productPage({ id, choice, qty, editing }) {
  const product = findProduct(id);
  const groups = (wanted) => product.choices
    .filter((group) => MEAL.includes(group) === wanted)
    .map((group) => optionGroup(product, group, choice)).join('');
  const meal = groups(true);
  const back = editing ? '#/cart' : product.kind === 'drink' ? '#/drinks' : '#/food';
  return {
    title: product.name[lang],
    html: `
      <section class="product">
        <a class="back" href="${back}">${esc(t.goBack)}</a>
        ${productImage(product, choice)}
        <form class="product-info" id="product-form">
          <h1 tabindex="-1">${nameOf(product)}</h1>
          <p>${esc(product.text[lang])}</p>
          ${price(product.price)}
          ${groups(false)}
          ${meal ? `<div class="meal"><h2>${esc(t.meal)}</h2>${meal}</div>` : ''}
          <div class="buy-bar" id="buy-bar">${buyBar({ choice, qty, editing })}</div>
          <p class="only-read" id="price-status" role="status"></p>
        </form>
      </section>`,
  };
}

// ---------- السلة ----------

/** «صوص: حارة، ثوم». الحجم وداكشي اللي تحيد واضحين بلا عنوان. */
const choiceText = ({ group, names }) => {
  const list = names.join(lang === 'ar' ? '، ' : ', ');
  if (['size', 'without'].includes(group)) return list;
  return `${group === 'juice' ? t.drink : t[group]}: ${list}`;
};

function cartLine(line, position) {
  const product = findProduct(line.id);
  const name = product.name[lang];
  const choices = store.choiceNames(line, lang);
  return `
    <li class="line">
      <div class="line-image">${product.kind === 'food' ? `<div class="live">${stage(line)}</div>` : thumb(product)}</div>
      <div class="line-info">
        <a class="line-name" href="${productHref(line.id)}">${esc(name)}</a>
        ${choices.length ? `<ul>${choices.map((item) => `<li>${esc(choiceText(item))}</li>`).join('')}</ul>` : ''}
        ${product.choices.length ? `<a class="link" href="#/edit/${position + 1}" aria-label="${esc(t.editOf(name))}">${esc(t.edit)}</a>` : ''}
        <button class="link" type="button" data-action="remove" data-key="${esc(line.key)}" aria-label="${esc(t.removeOf(name))}">${esc(t.remove)}</button>
      </div>
      ${stepper({ qty: line.qty, action: 'line', key: line.key, label: `${t.quantity}: ${name}` })}
      ${price(store.unitPrice(line) * line.qty)}
    </li>`;
}

/** المشروبات صغار، كل واحد زر. كيبانو فالسلة وفالسؤال من بعد الماكلة. */
const drinkPicks = () => `
  <ul class="picks">${ofKind('drink').map((drink) => `
    <li><button type="button" data-action="pick" data-id="${drink.id}" aria-label="${esc(t.addOf(drink.name[lang]))}">
      <span class="pick-image">${thumb(drink)}<span class="pick-plus" aria-hidden="true">+</span></span>
      <span class="pick-name">${esc(drink.tooth[lang])}</span>${price(drink.price)}
    </button></li>`).join('')}
  </ul>`;

export const askDrink = (name) => `
  <h2 id="ask-title">${esc(t.drinkTitle)}</h2>
  <p id="ask-text" role="status">${esc(t.askText(name))}</p>
  ${drinkPicks()}
  <div class="ask-foot">
    <button class="btn btn-quiet" type="button" data-action="close-ask" id="ask-close">${esc(t.noThanks)}</button>
    <a class="btn" href="#/cart">${esc(t.seeCart)}</a>
  </div>`;

function cartPage() {
  const lines = store.getCart();
  const heading = `<h1 class="page-title" tabindex="-1">${esc(t.cartTitle)}</h1>`;
  if (!lines.length) {
    return {
      title: t.cart,
      html: `<section class="page empty">${heading}<p>${esc(t.empty)}</p><a class="btn" href="#/food">${esc(t.emptyButton)}</a></section>`,
    };
  }
  return {
    title: t.cart,
    html: `
      <section class="page">
        ${heading}
        <div class="columns">
          <div>
            <ul class="lines">${lines.map(cartLine).join('')}</ul>
            <a class="link" href="#/food">${esc(t.keep)}</a>
            ${store.hasDrink() ? '' : `<div class="thirsty"><h2>${esc(t.thirsty)}</h2>${drinkPicks()}</div>`}
          </div>
          <div class="summary">
            <dl><div class="total"><dt>${esc(t.total)}</dt><dd>${esc(money(store.totals(false).total))}</dd></div></dl>
            <p>${esc(t.feeNote(money(store.deliveryFee())))}</p>
            <a class="btn" href="#/checkout">${esc(t.checkout)}</a>
          </div>
        </div>
      </section>`,
  };
}

// ---------- الطلب ----------

export function summary(withDelivery) {
  const { subtotal, delivery, total } = store.totals(withDelivery);
  return `
    <ul>${store.getCart().map((line) => `
      <li><span><bdi>${line.qty} ×</bdi> ${nameOf(findProduct(line.id))}</span><span>${esc(money(store.unitPrice(line) * line.qty))}</span></li>`).join('')}
    </ul>
    <dl>
      <div><dt>${esc(t.subtotal)}</dt><dd>${esc(money(subtotal))}</dd></div>
      <div><dt>${esc(withDelivery ? t.deliveryFee : t.pickup)}</dt><dd>${esc(delivery ? money(delivery) : t.free)}</dd></div>
      <div class="total"><dt>${esc(t.total)}</dt><dd>${esc(money(total))}</dd></div>
    </dl>`;
}

const wayOption = (value, checked, title, text) => `
  <label><input type="radio" name="way" value="${value}" ${checked ? 'checked' : ''}>
    <span><b>${esc(title)}</b>${esc(text)}</span></label>`;

const checkoutPage = ({ withDelivery }) => ({
  title: t.checkoutTitle,
  html: `
    <section class="page">
      <a class="back" href="#/cart">${esc(t.goBack)}</a>
      <h1 class="page-title" tabindex="-1">${esc(t.checkoutTitle)}</h1>
      <p class="note">${esc(t.formNote)}</p>
      <div class="columns">
        <form id="checkout-form" novalidate>
          <fieldset class="options ways"><legend>${esc(t.how)}</legend>
            <div>
              ${wayOption('delivery', withDelivery, t.deliver, t.deliverText)}
              ${wayOption('pickup', !withDelivery, t.pickup, t.pickupText)}
            </div>
          </fieldset>
          <h2>${esc(t.yourInfo)}</h2>
          ${field({ id: 'name', label: t.name, autocomplete: 'name' })}
          ${field({ id: 'phone', label: t.phone, type: 'tel', autocomplete: 'tel', hint: t.phoneHint })}
          ${field({ id: 'address', label: t.address, autocomplete: 'street-address', hint: t.addressHint, hidden: !withDelivery })}
          ${field({ id: 'notes', label: t.notes, multiline: true, optional: true })}
          <h2>${esc(t.payment)}</h2>
          <p id="cash">${esc(withDelivery ? t.cash : t.cashPickup)}</p>
        </form>
        <section class="summary" aria-labelledby="summary-title">
          <h2 id="summary-title">${esc(t.summary)}</h2>
          <div id="summary">${summary(withDelivery)}</div>
          <button class="btn" type="submit" form="checkout-form">${esc(t.place)}</button>
          <p>${esc(t.demoNote)}</p>
        </section>
      </div>
    </section>`,
});

const thanksPage = ({ order }) => ({
  title: t.thanks,
  html: `
    <section class="page empty">
      <h1 class="page-title" tabindex="-1">${esc(t.thanks)}</h1>
      <p>${esc(t.thanksText(money(order.total)))}</p>
      <p>${esc(t.number)}: <bdi><b>${esc(order.number)}</b></bdi></p>
      <p class="note">${esc(t.demoNote)}</p>
      <a class="btn" href="#/">${esc(t.backHome)}</a>
    </section>`,
});

export const textPage = (title, text) => ({
  title,
  html: `
    <section class="page empty">
      <h1 class="page-title" tabindex="-1">${esc(title)}</h1>
      <p>${esc(text)}</p>
      <a class="btn" href="#/food">${esc(t.emptyButton)}</a>
    </section>`,
});

/** السمية ديال كل صفحة هي اللي كتبان فالعنوان: ‎#/food، ‎#/cart... */
export const PAGES = {
  home: homePage,
  food: foodPage,
  drinks: drinksPage,
  product: productPage,
  cart: cartPage,
  checkout: checkoutPage,
  thanks: thanksPage,
  where: () => textPage(t.whereTitle, t.whereText),
  missing: () => textPage(t.missing, t.missingText),
};

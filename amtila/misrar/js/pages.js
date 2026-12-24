// رسم الصفحات. كل دالة كترجع { title, html }، وapp.js كيحطها وسط <main>.

import { lastOrder } from './order.js';
import { allCategories, allProducts, deliveryFee, findProduct, getCart, linePrice, MAX_QTY, totals } from './store.js';
import { money, t } from './text.js';
import { esc, rich } from './util.js';

// المنتجات المختارة فالرئيسية: أربعة أشكال مختلفين، باش ما يجيوش جوج شفافين حدا بعضياتهم.
const PICKED = ['milh-layl', 'batlat-fajr', 'jamr-hadi', 'qandil-anbar'];
const HERO = 'shurfat-tin';

const MINUS = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12"/></svg>';
const PLUS = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M10 4v12"/></svg>';

const small = (file) => file.replace('.webp', '-s.webp');

/** صورة منتج بنسبة 4:5. العرض 1600، إلا إلا كان مكتوب «width» آخر فـ products.json. */
function photo({ image, alt, width = 1600 }, { sizes = '(min-width: 60rem) 280px, 45vw', lazy = true, extra = '' } = {}) {
  const src = `assets/images/${image}`;
  return `<img src="${small(src)}" srcset="${small(src)} 640w, ${src} ${width}w" sizes="${sizes}" width="${width}" height="${width * 1.25}" ${extra}
    alt="${esc(alt)}" ${lazy ? 'loading="lazy" decoding="async"' : 'fetchpriority="high" decoding="sync"'}>`;
}

/** صورة بلا خلفية (1200×1500): العلب. */
function cutout(image, { sizes, alt = '', lazy = true }) {
  const src = `assets/images/${image}`;
  return `<img src="${small(src)}" srcset="${small(src)} 480w, ${src} 1200w" sizes="${sizes}" width="1200" height="1500"
    alt="${esc(alt)}" ${lazy ? 'loading="lazy" decoding="async"' : 'fetchpriority="high" decoding="sync"'}>`;
}

const heading = (text) => `<h1 tabindex="-1">${rich(text)}</h1>`;
const offer = (product) => rich(t.offer('50', product.prices['50']));

const card = (sizes, firstNow) => (product, i) => `
  <li class="card">
    <a href="#/product/${product.id}">
      <span class="card-photo">${photo(product, { sizes, lazy: !(firstNow && i === 0) })}</span>
      <span class="card-name">${esc(product.name)}</span>
      <span class="card-type">${esc(product.type)}</span>
      <span class="price">${offer(product)}</span>
    </a>
  </li>`;
/** أقل من أربعة: كيتحطو فالوسط، كل واحد بعرض ثلث الصفحة. «small» = بطاقات صغار، أربعة فالسطر، واخا يكونو قلال. */
function cards(products, { firstNow = false, small = false } = {}) {
  const few = !small && products.length < 4;
  return `<ul class="cards${few ? ' few' : ''}"${few ? ` style="--n:${products.length}"` : ''}>${
    products.map(card(`(min-width: 50rem) ${few ? 384 : 282}px, 45vw`, firstNow)).join('')}</ul>`;
}

const box = (category, sizes, lazy = true) => cutout(category.box, { sizes, alt: t.boxAlt(category.name), lazy });

function home() {
  const hero = findProduct(HERO);
  const shelf = (category) => `
    <li><a href="#/products/${category.id}">
      <span class="shelf-photo">${box(category, '(min-width: 50rem) 272px, 50vw')}</span>
      <span class="shelf-text"><span class="shelf-name">${esc(category.name)}</span>
        <span class="shelf-count">${rich(t.count(allProducts().filter((product) => product.category === category.id).length))}</span></span>
    </a></li>`;
  return {
    title: '',
    html: `
      <section class="hero">
        <div class="hero-light" aria-hidden="true"></div>
        <h1 tabindex="-1">${t.heroLines.map((line) => `<span>${esc(line)}</span>`).join(' ')}</h1>
        <p class="hero-text">${esc(t.heroText)}</p>
        <a class="button" href="#/products">${esc(t.browse)}</a>
        <div class="hero-photo">${photo(hero, { sizes: '(min-width: 48rem) min(544px, 44vw), 100vw', lazy: false })}</div>
        <a class="hero-shown" href="#/product/${hero.id}" ><b>${esc(hero.name)}</b><span class="price">${offer(hero)}</span></a>
      </section>
      <section class="block"><h2>${esc(t.picked)}</h2>${cards(PICKED.map(findProduct))}</section>
      <section class="block"><h2>${esc(t.categories)}</h2><ul class="shelf">${allCategories().map(shelf).join('')}</ul></section>
      <section class="block how">
        <h2>${esc(t.howTitle)}</h2><ol>${t.how.map((step) => `<li>${esc(step)}</li>`).join('')}</ol>
      </section>`,
  };
}

function products({ id }) {
  const chosen = allCategories().find((category) => category.id === id);
  const title = chosen?.name ?? t.allTitle;
  const list = allProducts().filter((product) => !chosen || product.category === id);
  const count = `<p class="hint">${rich(t.count(list.length))}</p>`;
  const head = chosen
    ? `<header class="category-head">${box(chosen, '(min-width: 50rem) 240px, 136px', false)}<div>${heading(title)}${count}</div></header>`
    : heading(title);
  return { title, html: `<section class="page">${head}${cards(list, { firstNow: !chosen })}</section>` };
}

export const lineTotal = ({ id, size, qty }) => money(linePrice({ id, size, qty }));

const stepper = (attributes, qty, name = '') => `
  <span class="stepper">
    <button type="button" ${attributes} data-step="-1" aria-label="${esc(t.less + name)}">${MINUS}</button>
    <output dir="ltr">${qty}</output>
    <button type="button" ${attributes} data-step="1" aria-label="${esc(t.more + name)}" ${qty >= MAX_QTY ? 'disabled' : ''}>${PLUS}</button>
  </span>`;

export const productStepper = (qty) => stepper('data-action="qty"', qty).replace('data-step="-1"', `data-step="-1" ${qty <= 1 ? 'disabled' : ''}`);

/** الألبوم. المنتج اللي ما عندوش «photos» فـ products.json كتبان ليه صورة وحدة، بلا صور صغار. */
function gallery(item) {
  const photos = item.photos ?? [item];
  const slide = ({ image, alt, width }, i) => `<li><button type="button" data-action="zoom" data-index="${i}" aria-label="${esc(t.zoomPhoto(alt))}"
      style="background-image:url(assets/images/${small(image)})">
      ${photo({ image, alt, width }, { sizes: '(min-width: 60rem) 592px, 100vw', lazy: i > 0, extra: `data-full="assets/images/${image}"` })}</button></li>`;
  const thumb = ({ image, alt }, i) => `<li><button type="button" data-action="photo" data-index="${i}" aria-label="${esc(t.showPhoto(i + 1, alt))}" ${i ? '' : 'aria-current="true"'}>
      <img src="assets/images/${small(image)}" width="640" height="800" alt="${esc(alt)}" loading="lazy" decoding="async"></button></li>`;
  const thumbs = photos.length > 1 ? `<ul class="thumbs">${photos.map(thumb).join('')}</ul>` : '';
  return `<div class="gallery${thumbs ? '' : ' one'}" role="group" aria-label="${esc(t.photos)}"><ul class="track">${photos.map(slide).join('')}</ul>${thumbs}</div>`;
}

const ROW = 4;
/** بطاقات آخر صفحة المنتج: نفس الصنف هو الأول، وإلا كانو قل من أربعة كنكملو السطر بعطر من كل صنف آخر، بالدور. */
export function alsoLike(item) {
  const others = allProducts().filter((other) => other.id !== item.id);
  const same = others.filter((other) => other.category === item.category);
  if (same.length >= ROW) return { list: same, mixed: false };
  const turn = (other) => others.filter((x) => x.category === other.category).indexOf(other);
  const rest = others.filter((other) => other.category !== item.category).sort((a, b) => turn(a) - turn(b));
  return { list: [...same, ...rest].slice(0, ROW), mixed: rest.length > 0 };
}

function product(view) {
  const item = findProduct(view.id);
  const category = allCategories().find(({ id }) => id === item.category);
  const labels = item.category === 'home' ? t.journeyHome : t.journeySteps;
  const { list, mixed } = alsoLike(item);
  const size = (value) => `
    <label><input type="radio" name="size" value="${value}" ${view.size === value ? 'checked' : ''}><span>${rich(`${value} ${t.ml}`)}</span></label>`;
  const facts = { lasting: item.lasting, sillage: item.sillage, delivery: t.deliveryFact(deliveryFee()), returns: t.returnsFact, pay: t.payFact };
  return {
    title: item.name,
    html: `
      <section class="product page">
        ${gallery(item)}
        <div class="product-info">
          ${heading(item.name)}
          <p class="hint">${esc(item.type)}، ${esc(category.name)}</p>
          <p class="product-line">${esc(item.line)} ${esc(item.about)}</p>
          <div class="offer">
            <p class="price product-price" id="product-price" role="status">${rich(lineTotal(view))}</p>
            <div class="journey"><h2>${esc(t.journey)}</h2><ol>
              ${['first', 'heart', 'base'].map((step) => `<li><span>${esc(labels[step])}</span> <b>${esc(item.notes[step])}</b></li>`).join('')}
            </ol></div>
          </div>
          <fieldset class="sizes"><legend>${esc(t.size)}</legend><div>${Object.keys(item.prices).map(size).join('')}</div></fieldset>
          <div class="buy"><span id="product-qty">${productStepper(view.qty)}</span>
            <button class="button" type="button" data-action="add">${esc(t.add)}</button></div>
          <dl class="facts">${Object.entries(facts).map(([name, text]) => `<div><dt>${esc(t.facts[name])}</dt><dd>${rich(text)}</dd></div>`).join('')}</dl>
          <p class="note">${esc(t.factsNote)} <a class="text-button" href="#/delivery">${esc(t.moreDelivery)}</a></p>
        </div>
        <div class="boxed">${box(category, '(min-width: 60rem) 240px, 144px')}<div><h2>${esc(t.boxTitle)}</h2><p>${esc(t.boxText(category.name))}</p></div></div>
      </section>
      <section class="block"><h2>${esc(mixed ? t.mayLike : t.similar)}</h2>${cards(list, { small: true })}</section>`,
  };
}

const empty = (title, text) => ({
  title,
  html: `<section class="page empty">${heading(title)}<p>${esc(text)}</p><a class="button" href="#/products">${esc(t.browse)}</a></section>`,
});

function sums({ subtotal, delivery, total } = totals()) {
  const row = (label, amount) => `<div><dt>${esc(label)}</dt><dd>${rich(money(amount))}</dd></div>`;
  return `<dl class="sums">${row(t.subtotal, subtotal)}${row(t.delivery, delivery)}${row(t.total, total)}</dl>`;
}

function cart() {
  if (!getCart().length) return empty(t.cartEmpty, t.cartEmptyText);
  const line = ({ id, size, qty }) => {
    const item = findProduct(id);
    const data = `data-id="${id}" data-size="${size}"`;
    const name = `: ${item.name} ${size} ${t.ml}`;
    return `
      <li class="line">
        <span class="line-photo">${photo(item, { sizes: '96px' })}</span>
        <div class="line-text"><a href="#/product/${id}">${esc(item.name)}</a><span>${rich(`${size} ${t.ml}`)}</span></div>
        <span class="price">${rich(lineTotal({ id, size, qty }))}</span>
        <div class="line-tools">${stepper(`data-action="line" ${data}`, qty, name)}
          <button class="text-button" type="button" data-action="remove" ${data} aria-label="${esc(t.remove + name)}">${esc(t.remove)}</button></div>
      </li>`;
  };
  return {
    title: t.cart,
    html: `
      <section class="page split">
        <div>${heading(t.cart)}<ul class="lines">${getCart().map(line).join('')}</ul></div>
        <div class="summary">${sums()}
          <a class="button" href="#/order">${esc(t.checkout)}</a>
          <a class="text-button" href="#/products">${esc(t.keepShopping)}</a></div>
      </section>`,
  };
}

const miniLine = ({ id, size, qty, price }) =>
  `<li><span>${rich(`${findProduct(id).name}، ${size} ${t.ml} × ${qty}`)}</span><span>${rich(money(price))}</span></li>`;
const mini = (lines, amounts) => `<h2>${esc(t.yourOrder)}</h2><ul class="mini">${lines.map(miniLine).join('')}</ul>${sums(amounts)}`;
export const orderSummary = () => mini(getCart().map((line) => ({ ...line, price: linePrice(line) })));

function order() {
  const field = (id, autocomplete, extra = '') => `
    <div class="field"><label for="f-${id}">${esc(t[id])}</label>
      <input id="f-${id}" name="${id}" autocomplete="${autocomplete}" maxlength="160" aria-describedby="f-${id}-error" required ${extra}>
      <p class="field-error" id="f-${id}-error"></p></div>`;
  return {
    title: t.orderTitle,
    html: `
      <section class="page split">
        <form id="order-form" novalidate>${heading(t.orderTitle)}
          <p class="hint">${esc(t.sampleHint)}</p>
          ${field('name', 'name')}${field('phone', 'tel', 'type="tel" inputmode="tel" dir="ltr"')}${field('city', 'address-level2')}${field('address', 'street-address')}
          <button class="button" type="submit">${esc(t.send)}</button>
          <p class="note">${esc(t.sendNote)}</p>
          <p class="note privacy"><b>${esc(t.privacyTitle)}.</b> ${rich(t.privacy)}</p>
        </form>
        <div class="summary" id="order-summary">${orderSummary()}</div>
      </section>`,
  };
}

function sent() {
  const order = lastOrder();
  return {
    title: t.sentTitle,
    html: `
      <section class="page split done">
        <div>${heading(t.sentTitle)}
          <dl class="receipt"><div><dt>${esc(t.orderNumber)}</dt><dd><bdi dir="ltr">MS-${order.number}</bdi></dd></div>
            <div><dt>${esc(t.total)}</dt><dd>${rich(money(order.total))}</dd></div></dl>
          <p>${esc(t.sentText)}</p>
          <a class="button" href="#/products">${esc(t.keepShopping)}</a></div>
        <div class="summary">${mini(order.lines, order)}</div>
      </section>`,
  };
}

/** «من نحن»، «التوصيل والإرجاع»، «تواصل معنا». النصوص فـ text.js. */
const info = ({ title, parts }, button = '') => ({
  title,
  html: `<section class="page info"><p class="tag">${esc(t.demo)}</p>${heading(title)}
    ${parts.map(([name, text]) => `${name ? `<h2>${esc(name)}</h2>` : ''}<p>${rich(text)}</p>`).join('')}${button}</section>`,
});
const about = () => info(t.about);
const delivery = () => info(t.shipping(deliveryFee()));
const contact = () => info(t.contact, `<a class="button" href="../../baqat.html">${esc(t.toOffers)}</a>`);

const missing = () => empty(t.missing, t.missingText);

export const PAGES = { home, products, product, cart, order, sent, about, delivery, contact, missing };

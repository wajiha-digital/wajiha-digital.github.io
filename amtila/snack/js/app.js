// التنقل بين الصفحات، والأزرار.
// الجزء ديال العنوان من بعد «#» هو اللي كيقول أشمن صفحة تترسم وسط <main>.

import * as store from './store.js';
import { checkForm, setFieldError } from './forms.js';
import { WAJIHA_HOME, lang, money, t } from './lang.js';
import { PAGES, askDrink, buyBar, heroBuy, heroName, summary, thumb } from './pages.js?v=7';
import { esc } from './util.js';
import { updateStage } from './stage.js?v=7';

const main = document.getElementById('main');
const ask = document.getElementById('ask');
const toast = document.getElementById('toast');
const TOAST_MS = 4500;
const UNDO_MS = 9000;

// شنو كاين فالشاشة دابا. choice هو شنو اختار الزائر فصفحة المنتج.
// order فيه غير الرقم والمجموع، وكيتمسح ملي تسد الصفحة.
// editing هو السطر ديال السلة اللي كيتبدل، ولا '' إلا كان منتج جديد.
const view = { name: '', id: '', choice: null, qty: 1, editing: '', withDelivery: true, order: null };
let alreadyAsked = false;
let toastTimer = 0;
let scrollTimer = 0;
let removed = null;   // آخر سطر تحيد من السلة، باش يقدر يرجع

// ---------- التنقل ----------

/** «#/product/tacos» كتولي { name: 'product', id: 'tacos' }. */
function parseRoute(hash) {
  const parts = hash.replace(/^#/, '').split('/').filter(Boolean);
  const [first, second] = parts;
  if (!first) return { name: 'home' };
  if (first === 'product') {
    return parts.length === 2 && store.findProduct(second) ? { name: 'product', id: second } : { name: 'missing' };
  }
  // «#/edit/2» = بدل السطر الثاني ديال السلة
  if (first === 'edit') {
    const line = store.getCart()[Number(second) - 1];
    return line ? { name: 'product', id: line.id, line } : { name: 'missing' };
  }
  return { name: parts.length === 1 && Object.keys(PAGES).includes(first) ? first : 'missing' };
}

/** كنحفظو مع كل صفحة فين وصل الزائر فيها. */
function saveScroll() {
  clearTimeout(scrollTimer);
  history.replaceState({ y: Math.round(window.scrollY) }, '');
}

function draw() {
  const { title, html } = PAGES[view.name](view);
  main.innerHTML = html;
  document.title = `${title ? title + ' · ' : ''}3ADDA عضة`;
}

/** شي صفحات ما عندهم معنى إلا فوقت معين: الطلب بلا سلة، ولا الشكر بلا طلب. */
function redirectFor(name) {
  if (name === 'checkout' && !store.getCart().length) return '#/cart';
  if (name === 'thanks' && !view.order) return '#/';
  return '';
}

function showRoute({ moveFocus = true } = {}) {
  const route = parseRoute(location.hash);
  const redirect = redirectFor(route.name);
  if (redirect) {
    location.replace(redirect);
    return;
  }

  if (ask.open) ask.close();
  hideToast();
  Object.assign(view, { name: route.name, id: route.id ?? '', qty: 1, editing: route.line?.key ?? '', choice: null });
  if (route.line) {
    view.choice = store.copyChoice(route.line);
    view.qty = route.line.qty;
  } else if (route.id) {
    const product = store.findProduct(route.id);
    const draft = store.readDraft(product);
    view.choice = draft?.choice ?? store.defaultChoice(product);
    view.qty = draft?.qty ?? 1;
  }
  draw();
  drawNav();
  updateLinks();

  // صفحة جديدة = من الفوق. «رجوع» ديال المتصفح = فين كنتي واقف.
  clearTimeout(scrollTimer);
  window.scrollTo(0, history.state?.y ?? 0);
  if (moveFocus) main.querySelector('h1').focus({ preventScroll: true });
}

// الصفحة الأولى: كلمات فقط، حيت السنان فيها الأصناف. الصفحات الداخلية: الأصناف بالتصاور.
const NAV_FOODS = ['tacos', 'burger', 'crispy', 'panini', 'fries'];

function drawNav() {
  document.documentElement.dataset.page = view.name;
  const photo = (href, product, text) => `<a href="${href}">${thumb(product, 'eager')}<span>${esc(text)}</span></a>`;
  const photos = NAV_FOODS.map(store.findProduct)
    .map((product) => photo('#/product/' + product.id, product, product.tooth[lang])).join('')
    + photo('#/drinks', store.findProduct('orange'), t.drinks);
  const words = [['food', t.order], ['drinks', t.drinks], ['where', t.where]].map(([id, text]) => `<a href="#/${id}">${esc(text)}</a>`).join('');
  document.getElementById('site-nav').innerHTML = view.name === 'home' ? words : photos;
  document.getElementById('strip').innerHTML = photos;
}

function updateLinks() {
  document.querySelectorAll('.site-nav a, .strip a, .dock a, .site-footer a').forEach((link) => {
    if (link.getAttribute('href') === '#/' + view.name + (view.name === 'product' ? '/' + view.id : '')) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  // ملي تبدل اللغة كتبقى فنفس الصفحة.
  document.querySelectorAll('[data-lang]').forEach((link) => {
    const other = link.dataset.lang;
    link.href = location.pathname + (other === 'ar' ? '' : '?lang=' + other) + location.hash;
  });
}

// ---------- الفم ----------

/** الزائر ضغط على سنة: كنبدلو التصويرة والثمن (ولون الموجة) بلا ما نعاودو الصفحة كاملة. */
function chooseTooth(id) {
  const hero = document.getElementById('hero');
  const product = store.findProduct(id);
  hero.dataset.active = id;
  hero.querySelectorAll('button.tooth').forEach((button) => button.setAttribute('aria-pressed', button.dataset.id === id));
  hero.querySelectorAll('[data-image]').forEach((image) => { image.hidden = image.dataset.image !== id; });
  hero.querySelectorAll('[data-straw]').forEach((item) => { item.hidden = item.dataset.straw !== id; });
  document.getElementById('hero-name').innerHTML = heroName(product);
  document.getElementById('hero-buy').innerHTML = heroBuy(product);
}

// ---------- صفحة المنتج ----------

/** من بعد كل تبديل: الثمن الجديد كيبان، كيتقرا لقارئ الشاشة، والاختيار كيتحفظ. */
function refreshBuyBar() {
  document.getElementById('buy-bar').innerHTML = buyBar(view);
  document.getElementById('price-status').textContent = `${t.total}: ${money(store.unitPrice(view.choice) * view.qty)}`;
  if (!view.editing) store.saveDraft(view.choice, view.qty);
}

function changeChoice(input) {
  const boxes = [...main.querySelectorAll(`input[name="${input.name}"]`)];
  const picked = boxes.filter((box) => box.checked).map((box) => box.value);
  view.choice.picks[input.name] = picked;
  // وصل للحد (جوج صوصات): الباقي كيتسد حتى يحيد وحدة.
  const full = store.isMany(input.name) && picked.length >= store.maxOf(input.name);
  boxes.forEach((box) => { box.disabled = full && !box.checked; });
  updateStage(document.getElementById('stage'), view.choice);
  refreshBuyBar();
}

function changeQty(step) {
  view.qty = Math.min(store.MAX_QTY, Math.max(1, view.qty + step));
  refreshBuyBar();
  // الزر اللي ضغطتي عليه تعاود يترسم، وإلا تحبس كنمشيو للزر الآخر.
  const button = (wanted) => main.querySelector(`[data-action="qty"][data-step="${wanted}"]:not(:disabled)`);
  (button(step) ?? button(-step)).focus();
}

// ---------- السلة ----------

function updateCartLink() {
  const count = store.cartCount();
  document.querySelectorAll('.cart-count').forEach((el) => { el.textContent = count; el.dataset.count = count; });
  document.getElementById('cart-total').textContent = count ? money(store.totals(false).total) : '';
  document.querySelectorAll('[data-cart]').forEach((el) => el.setAttribute('aria-label', t.cartLabel(count)));
}

/** كنعاودو نرسمو السلة، ونرجعو الكيبورد لبلاصتو. */
function redrawCart() {
  const focused = main.contains(document.activeElement) ? document.activeElement : null;
  const { action, key, step } = focused?.dataset ?? {};
  draw();
  if (!focused) return;
  const same = [...main.querySelectorAll('button[data-action]:not(:disabled)')].find((button) =>
    button.dataset.action === action && button.dataset.key === key && button.dataset.step === step);
  (same ?? main.querySelector('h1')).focus({ preventScroll: true });
}

function onCartChange() {
  updateCartLink();
  if (view.name === 'cart') redrawCart();
  if (view.name === 'checkout') {
    if (store.getCart().length) document.getElementById('summary').innerHTML = summary(view.withDelivery);
    else showRoute();
  }
}

function hideToast() {
  clearTimeout(toastTimer);
  toast.innerHTML = '';
}

/** أي رسالة: النص، ومعاه رابط ولا زر. */

function showToast(text, action = `<a href="#/cart">${esc(t.seeCart)}</a>`, time = TOAST_MS) {
  hideToast();
  toast.innerHTML = `<p>${esc(text)} ${action}</p>`;
  const later = () => {
    // ما نحيدوش الرابط لشي واحد قريب يضغط عليه.
    if (toast.contains(document.activeElement)) toastTimer = setTimeout(later, time);
    else hideToast();
  };
  toastTimer = setTimeout(later, time);
}

/** «−» ولا «حيد» فالسلة. إلا مشا السطر كامل، كيبان زر «رجعو». */
function changeLine(key, change) {
  const position = store.getCart().findIndex((line) => line.key === key);
  const before = { ...store.getCart()[position] };
  change();
  if (store.getCart().some((line) => line.key === key)) return;
  removed = { line: before, position };
  showToast(
    t.removed(store.findProduct(before.id).name[lang]),
    `<button type="button" data-action="undo">${esc(t.undo)}</button>`,
    UNDO_MS,
  );
}

function undoRemove() {
  store.restoreLine(removed.line, removed.position);
  hideToast();
  main.querySelectorAll('.line-name')[removed.position]?.focus();
}

/**
 * من بعد أول ماكلة بلا مشروب كنسولو مرة وحدة «شنو تشرب اليوم؟».
 */
function add(choice, qty = 1) {
  const product = store.findProduct(choice.id);
  const name = product.name[lang];
  if (!store.addToCart(choice, qty)) {
    showToast(t.maxReached(name, store.MAX_QTY));
    return;
  }
  // ask.showModal ما كايناش فالمتصفحات القدام: تما كتبان غير الرسالة العادية.
  if (product.kind === 'food' && !store.hasDrink() && !alreadyAsked && ask.showModal) {
    alreadyAsked = true;
    hideToast();
    ask.innerHTML = askDrink(name);
    ask.showModal();
  } else {
    showToast(t.added(name));
  }
}

function addChoice() {
  if (view.editing) {
    store.replaceLine(view.editing, view.choice, view.qty);
    location.hash = '#/cart';
  } else {
    store.saveDraft(view.choice);
    add(view.choice, view.qty);
  }
}

/** مشروب من السلة ولا من السؤال. */
function pickDrink(id) {
  const product = store.findProduct(id);
  const name = product.name[lang];
  const message = store.addToCart(store.defaultChoice(product)) ? t.added(name) : t.maxReached(name, store.MAX_QTY);
  if (!ask.open) return;
  document.getElementById('ask-text').textContent = message;
  document.getElementById('ask-close').textContent = t.done;
}

// ---------- الطلب ----------

function chooseWay(value) {
  view.withDelivery = value === 'delivery';
  document.getElementById('field-address').hidden = !view.withDelivery;
  document.getElementById('cash').textContent = view.withDelivery ? t.cash : t.cashPickup;
  document.getElementById('summary').innerHTML = summary(view.withDelivery);
}

/** رقم مخترع، بحال 3A-4F09. */
function newNumber() {
  const bytes = crypto.getRandomValues(new Uint8Array(2));
  return '3A-' + [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
}

/** المعلومات ديال الزائر ما كتمشي لحتى بلاصة: هادا غير نموذج. */
function placeOrder(form) {
  if (!checkForm(form)) return;
  view.order = { number: newNumber(), total: store.totals(view.withDelivery).total };
  view.name = 'sent';
  alreadyAsked = false;
  store.emptyCart();
  location.hash = '#/thanks';
}

// ---------- الأحداث ----------

const ACTIONS = {
  tooth: ({ id }) => chooseTooth(id),
  add: ({ id }) => add(store.defaultChoice(store.findProduct(id))),
  'add-choice': addChoice,
  pick: ({ id }) => pickDrink(id),
  qty: ({ step }) => changeQty(Number(step)),
  line: ({ key, step }) => changeLine(key, () => store.changeQty(key, Number(step))),
  remove: ({ key }) => changeLine(key, () => store.removeLine(key)),
  undo: undoRemove,
  'close-ask': () => ask.close(),
};

function onClick(event) {
  const button = event.target.closest('button[data-action]');
  if (button) ACTIONS[button.dataset.action](button.dataset);

  const link = event.target.closest('a[href^="#/"]');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  // رابط للصفحة اللي نتا فيها ما كيبدلش العنوان، داكشي علاش كنعاودو نرسموها هنا.
  if (link.getAttribute('href') === location.hash) {
    event.preventDefault();
    history.replaceState(null, '');
    showRoute();
  } else {
    saveScroll();
  }
}

function setUpEvents() {
  document.addEventListener('click', onClick);
  ask.addEventListener('click', (event) => {
    if (event.target === ask) ask.close();
  });
  main.addEventListener('change', ({ target }) => {
    if (target.name === 'way') chooseWay(target.value);
    else if (target.closest('#product-form')) changeChoice(target);
  });
  main.addEventListener('input', ({ target }) => {
    if (target.hasAttribute('aria-invalid')) setFieldError(target, '');
  });
  main.addEventListener('submit', (event) => {
    event.preventDefault();
    if (event.target.id === 'checkout-form') placeOrder(event.target);
  });
  document.getElementById('skip-link').addEventListener('click', () => main.querySelector('h1').focus());
  window.addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(saveScroll, 150);
  }, { passive: true });
  window.addEventListener('popstate', () => clearTimeout(scrollTimer));
  window.addEventListener('hashchange', () => showRoute());
}

// ---------- البداية ----------

/** النصوص اللي خارج <main>: الشريط، الراس، والرجل ديال الصفحة. */
function translateFrame() {
  document.querySelectorAll('[data-t]').forEach((element) => { element.textContent = t[element.dataset.t]; });
  document.querySelectorAll('[data-label]').forEach((element) => element.setAttribute('aria-label', t[element.dataset.label]));
  document.querySelectorAll('[data-wajiha]').forEach((link) => { link.href = WAJIHA_HOME[lang]; });
  document.querySelector(`[data-lang="${lang}"]`).setAttribute('aria-current', 'true');
  document.getElementById('model-button').href =
    `https://wa.me/${window.WAJIHA.whatsapp}?text=${encodeURIComponent(t.modelMessage)}`;
}

async function start() {
  translateFrame();
  let shop;
  try {
    const response = await fetch(new URL('../data/products.json', import.meta.url));
    if (!response.ok) throw new Error(`products.json: ${response.status}`);
    shop = await response.json();
  } catch (error) {
    console.error(error);
    main.innerHTML = `<section class="page empty"><h1 class="page-title">${esc(t.loadError)}</h1><p>${esc(t.loadErrorText)}</p></section>`;
    return;
  }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  store.initStore(shop);
  store.subscribe(onCartChange);
  setUpEvents();
  updateCartLink();
  showRoute({ moveFocus: false });
}

start();

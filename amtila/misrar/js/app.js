// التنقل بين الصفحات، والأزرار.
// الجزء ديال العنوان من بعد «#» هو اللي كيقول أشمن صفحة تترسم وسط <main>.

import { goToPhoto, openZoom, setUpGallery } from './gallery.js';
import { checkOrder, lastOrder, placeOrder } from './order.js';
import { lineTotal, orderSummary, PAGES, productStepper } from './pages.js';
import * as store from './store.js';
import { t } from './text.js';
import { esc, rich } from './util.js';

const main = document.getElementById('main');
const toast = document.getElementById('toast');
const TOAST_MS = 5000;
const UNDO_MS = 9000;

// شنو كاين فالشاشة دابا
const view = { name: '', id: '', size: '50', qty: 1 };
let removed = null;   // آخر سطر تحيد من السلة، باش يقدر يرجع
let toastTimer = 0;
let scrollTimer = 0;

// ---------- التنقل ----------

/** «#/product/milh-layl» كتولي { name: 'product', id: 'milh-layl' }. */
function parseRoute(hash) {
  const [name = 'home', id = '', ...rest] = hash.replace(/^#/, '').split('/').filter(Boolean);
  if (rest.length) return { name: 'missing', id: '' };
  if (name === 'product') return store.findProduct(id) ? { name, id } : { name: 'missing', id: '' };
  if (name === 'products') return !id || store.allCategories().some((category) => category.id === id) ? { name, id } : { name: 'missing', id: '' };
  return !id && ['home', 'cart', 'order', 'sent', 'about', 'delivery', 'contact'].includes(name) ? { name, id } : { name: 'missing', id: '' };
}

function draw() {
  const { title, html } = PAGES[view.name](view);
  main.innerHTML = html;
  setUpGallery();
  document.title = `${title ? `${title} · ` : ''}${t.shop} (نموذج)`;
}

function showRoute({ moveFocus = true } = {}) {
  const route = parseRoute(location.hash);
  // الطلب بلا سلة، ولا «تم الطلب» بلا طلب، ما عندهمش معنى.
  if (route.name === 'order' && !store.cartCount()) return location.replace('#/cart');
  if (route.name === 'sent' && !lastOrder()) return location.replace('#/');
  hideToast();
  Object.assign(view, route, { size: '50', qty: 1 });
  draw();
  document.querySelectorAll('.site-nav a').forEach((link) => {
    const isHere = link.getAttribute('href') === (location.hash || '#/');
    if (isHere) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  // صفحة جديدة = من الفوق. «رجوع» ديال المتصفح = فين كنتي واقف.
  clearTimeout(scrollTimer);
  window.scrollTo(0, history.state?.y ?? 0);
  if (moveFocus) main.querySelector('h1').focus({ preventScroll: true });
}

function saveScroll() {
  clearTimeout(scrollTimer);
  history.replaceState({ y: Math.round(window.scrollY) }, '');
}

// ---------- الرسائل الصغيرة ----------

/** الرسالة كتخرج بحركة قصيرة. inert: ما بقاش يتضغط عليها وهي خارجة. */
function hideToast() {
  clearTimeout(toastTimer);
  const message = toast.firstElementChild;
  if (!message || message.inert) return;
  message.inert = true;
  // بلا حركة («تقليل الحركة») اللائحة خاوية، والرسالة كتمشي فالحين.
  Promise.allSettled(message.getAnimations().map((animation) => animation.finished)).then(() => message.remove());
}

/** الرسالة ما كتغطيش زر «أضف إلى السلة»: إلا كان فبلاصتها، كتمشي للجهة الأخرى. */
function placeToast() {
  const message = toast.firstElementChild;
  const add = main.querySelector('[data-action="add"]');
  if (!message || message.inert || !add) return;
  const GAP = 16;
  const header = document.querySelector('.site-header').getBoundingClientRect().bottom;
  const button = add.getBoundingClientRect();
  const height = message.offsetHeight + 2 * GAP;
  if (toast.classList.contains('top')) {
    const start = parseFloat(toast.style.getPropertyValue('--toast-top')) - GAP;
    if (button.top < start + height && button.bottom > start) toast.classList.remove('top');
  } else {
    const bottom = window.innerHeight - parseFloat(getComputedStyle(toast).bottom) + GAP;
    if (button.top < bottom && button.bottom > bottom - height) {
      toast.style.setProperty('--toast-top', `${Math.max(header, 0) + GAP}px`);
      toast.classList.add('top');
    }
  }
}

function showToast(text, action = '', time = TOAST_MS) {
  clearTimeout(toastTimer);
  toast.classList.remove('top');
  toast.innerHTML = `<p><span>${rich(text)}</span> ${action}</p>`;
  placeToast();
  const later = () => {
    // ما نحيدوش الزر لشي واحد واقف عليه.
    if (toast.contains(document.activeElement)) toastTimer = setTimeout(later, time);
    else hideToast();
  };
  toastTimer = setTimeout(later, time);
}

// ---------- صفحة المنتج ----------

function refreshProduct() {
  document.getElementById('product-price').innerHTML = rich(lineTotal(view));
}

function changeProductQty(step) {
  view.qty = Math.min(store.MAX_QTY, Math.max(1, view.qty + step));
  document.getElementById('product-qty').innerHTML = productStepper(view.qty);
  refreshProduct();
  const button = (wanted) => main.querySelector(`[data-action="qty"][data-step="${wanted}"]:not(:disabled)`);
  (button(step) ?? button(-step)).focus();
}

function addProduct() {
  const allIn = store.addToCart(view.id, view.size, view.qty);
  showToast(allIn ? t.added(store.findProduct(view.id).name) : t.maxReached(store.MAX_QTY), `<a href="#/cart">${esc(t.seeCart)}</a>`);
}

// ---------- السلة ----------

/** moved: الرقم كيتبدل بحركة صغيرة. ملي كتتحل الصفحة، كيبان بلا حركة. */
function updateCartLink(moved = false) {
  const count = store.cartCount();
  const badge = document.getElementById('cart-count');
  const before = Number(badge.dataset.count);
  badge.innerHTML = `<span>${count}</span>`;
  badge.classList.remove('moved', 'less');
  if (moved && count !== before) {
    void badge.offsetWidth;   // باش الحركة تعاود من الأول ملي يضغط الزائر بالزربة
    badge.classList.add('moved');
    badge.classList.toggle('less', count < before);
  }
  badge.dataset.count = count;
  document.getElementById('cart-link').setAttribute('aria-label', t.cartLabel(count));
}

/** كنعاودو نرسمو السلة، ونرجعو الكيبورد لبلاصتو. */
function redrawCart() {
  const { action, id, size, step } = main.contains(document.activeElement) ? document.activeElement.dataset : {};
  const hadFocus = main.contains(document.activeElement);
  draw();
  if (!hadFocus) return;
  const same = [...main.querySelectorAll('button[data-action]:not(:disabled)')].find(({ dataset }) =>
    dataset.action === action && dataset.id === id && dataset.size === size && dataset.step === step);
  (same ?? main.querySelector('h1')).focus({ preventScroll: true });
}

function onCartChange() {
  updateCartLink(true);
  if (view.name === 'cart') redrawCart();
  if (view.name === 'order') {
    // السلة تقدر تتبدل من صفحة أخرى: كنبدلو غير الملخص، باش ما يضيعش اللي كتب الزائر.
    if (store.cartCount()) document.getElementById('order-summary').innerHTML = orderSummary();
    else location.replace('#/cart');
  }
}

/** «−» ولا «حذف». إلا مشا السطر كامل، كيبان زر «تراجع». */
function changeLine({ id, size }, change) {
  const isIt = (line) => line.id === id && line.size === size;
  const position = store.getCart().findIndex(isIt);
  const line = store.getCart()[position];
  change();
  if (store.getCart().some(isIt)) return;
  removed = { line, position };
  showToast(t.removed(store.findProduct(id).name), `<button type="button" data-action="undo">${esc(t.undo)}</button>`, UNDO_MS);
}

function undoRemove() {
  store.restoreLine(removed.line, removed.position);
  hideToast();
  (main.querySelectorAll('.line-text a')[removed.position] ?? main.querySelector('h1')).focus();
}

// ---------- الطلب ----------

function setFieldError(input, text = '') {
  document.getElementById(`${input.id}-error`).textContent = text;
  if (text) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
}

/** الطلب كيتسجل فالمتصفح، والسلة كتفرغ. حتى رسالة ما كتمشي. */
function sendOrder(form) {
  const values = Object.fromEntries(new FormData(form));
  const errors = checkOrder(values);
  for (const name of Object.keys(values)) setFieldError(form.elements[name], errors[name]);
  const [firstBad] = Object.keys(errors);
  if (firstBad) return form.elements[firstBad].focus();

  placeOrder(store.getCart(), store.totals());
  view.name = 'sent';   // باش السلة الخاوية ما ترجعناش لصفحة السلة
  store.emptyCart();
  location.hash = '#/sent';
}

// ---------- الأحداث ----------

const ACTIONS = {
  qty: ({ step }) => changeProductQty(Number(step)),
  add: addProduct,
  line: (data) => changeLine(data, () => store.changeQty(data.id, data.size, Number(data.step))),
  remove: (data) => changeLine(data, () => store.removeLine(data.id, data.size)),
  undo: undoRemove,
  photo: ({ index }) => goToPhoto(Number(index)),
  zoom: ({ index }) => openZoom(Number(index)),
};

function onClick(event) {
  const button = event.target.closest('button[data-action]');
  if (button) ACTIONS[button.dataset.action](button.dataset);

  const link = event.target.closest('a[href^="#/"]');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  // رابط للصفحة اللي نتا فيها ما كيبدلش العنوان، داكشي علاش كنعاودو نرسموها هنا.
  if (link.getAttribute('href') === (location.hash || '#/')) {
    event.preventDefault();
    history.replaceState(null, '');
    showRoute();
  } else saveScroll();
}

function setUpEvents() {
  document.addEventListener('click', onClick);
  document.addEventListener('touchstart', () => {}, { passive: true });   // بلا هادي، iPhone ما كيبينش الضغطة على الأزرار
  main.addEventListener('change', ({ target }) => {
    if (target.name !== 'size') return;
    view.size = target.value;
    refreshProduct();
  });
  main.addEventListener('input', ({ target }) => {
    if (target.hasAttribute('aria-invalid')) setFieldError(target);
  });
  main.addEventListener('submit', (event) => {
    event.preventDefault();
    sendOrder(event.target);
  });
  document.getElementById('skip-link').addEventListener('click', () => main.querySelector('h1').focus());
  window.addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(saveScroll, 150);
    placeToast();
  }, { passive: true });
  window.addEventListener('popstate', () => clearTimeout(scrollTimer));
  window.addEventListener('hashchange', () => showRoute());
}

// ---------- البداية ----------

async function start() {
  try {
    const response = await fetch(new URL('../data/products.json', import.meta.url));
    if (!response.ok) throw new Error(`products.json: ${response.status}`);
    store.initStore(await response.json());
  } catch (error) {
    console.error(error);
    main.innerHTML = `<section class="page empty"><h1 tabindex="-1">${esc(t.loadError)}</h1><p>${esc(t.loadErrorText)}</p></section>`;
    return;
  }
  history.scrollRestoration = 'manual';
  const link = (href, text) => `<a href="${href}">${esc(text)}</a>`;
  document.getElementById('site-nav').innerHTML = link('#/products', t.all)
    + store.allCategories().map(({ id, short }) => link(`#/products/${id}`, short)).join('');
  store.subscribe(onCartChange);
  setUpEvents();
  updateCartLink();
  showRoute({ moveFocus: false });
}

start();

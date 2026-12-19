// Router + pages.
// The part of the address after "#" decides which page is drawn inside <main>.

import * as store from './store.js';
import { field, isEmail, readForm, setFieldError } from './forms.js';
import { esc, money } from './util.js';

const main = document.getElementById('main');
const MESSAGE_MS = 4000;
const MAX_QTY = 9;

let shop;               // the content of data/products.json
let current = null;     // the route on screen
let selection = null;   // size and quantity chosen on the product page
let messageTimer = 0;

// ---------- Small helpers ----------

const findProduct = (id) => shop.products.find((product) => product.id === id);
const findCategory = (id) => shop.categories.find((category) => category.id === id);

const shopHref = (category, query) =>
  '#/shop' + (category === 'all' ? '' : '/' + category)
  + (query ? '?' + new URLSearchParams({ q: query }) : '');
const productHref = (id) => '#/product/' + encodeURIComponent(id);

// ---------- Icons ----------

const icon = (shapes, size = 20) =>
  `<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24">${shapes}</svg>`;

const HEART = '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>';
const TRUCK = '<path d="M2 6h12v10H2zM14 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>';
const BOX = '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>';
const MEDAL = '<circle cx="12" cy="9" r="6"/><path d="M8.5 14l-1.5 7 5-3 5 3-1.5-7"/>';
const CASH = '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/>';

const EXPAND = '<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>';

const ARROW = '<span aria-hidden="true">→</span>';

// ---------- Shared pieces ----------

const wishLabel = (product) =>
  store.isWished(product.id)
    ? `Remove ${product.name} from wishlist`
    : `Add ${product.name} to wishlist`;

const heartButton = (product, className, size) => `
  <button class="${className}" type="button" data-action="wish" data-id="${esc(product.id)}"
    aria-pressed="${store.isWished(product.id)}" aria-label="${esc(wishLabel(product))}">${icon(HEART, size)}</button>`;

const productCard = (product) => `
  <li class="card">
    <a class="card-link" href="${productHref(product.id)}">
      <img src="${esc(product.image)}" alt="${esc(product.name)}" width="720" height="960" loading="lazy">
      <span class="card-name">${esc(product.name)}</span>
      <span class="card-price">${money(product.price)}</span>
    </a>
    ${heartButton(product, 'card-heart', 20)}
  </li>`;

const productGrid = (products, className) =>
  `<ul class="grid ${className}">${products.map(productCard).join('')}</ul>`;

const breadcrumb = (trail, page) => `
  <nav class="breadcrumb" aria-label="Breadcrumb">
    <a href="#/">Home</a>
    ${trail.map(([label, href]) => `<span aria-hidden="true">/</span> <a href="${href}">${esc(label)}</a>`).join('')}
    <span aria-hidden="true">/</span> <span aria-current="page">${esc(page)}</span>
  </nav>`;

const emptyBox = (text, button) => `
  <div class="empty-box">
    <p>${text}</p>
    <a class="btn btn-filled" href="#/shop">${button} ${ARROW}</a>
  </div>`;

// ---------- Pages ----------
// Each page returns { title, html }.

const TILES = [
  { category: 'suits', title: 'Suits', text: 'Tailoring that never fades.', button: 'SHOP SUITS', product: 'suit' },
  { category: 'outerwear', title: 'Outerwear', text: 'Classic coats for every season.', button: 'SHOP COATS', product: 'coat' },
  { category: 'accessories', title: 'Accessories', text: 'The small things that matter.', button: 'SHOP ACCESSORIES', product: 'watch' },
  { category: 'caps', title: 'Caps', text: 'The finishing touch.', button: 'SHOP CAPS', product: 'cap' },
];

function homePage() {
  const benefits = [
    [TRUCK, 'Free delivery', `On orders over ${money(shop.freeDeliveryThreshold)}`],
    [BOX, 'Easy returns', 'Within 14 days'],
    [MEDAL, 'Premium fabrics', 'Made to last'],
    [CASH, 'Cash on delivery', 'Pay when it arrives'],
  ];

  return {
    title: 'Home',
    html: `
      <section class="hero">
        <p class="hero-tagline">Classic tailoring<br>for a new<br>generation.</p>
        <div class="hero-stage">
          <h1 class="hero-word" tabindex="-1">ZYAN</h1>
          <img class="hero-model" src="assets/images/hero.webp" width="400" height="1100" fetchpriority="high"
            alt="Model wearing a charcoal wool overcoat, tweed three-piece suit and flat cap">
        </div>
        <div class="hero-foot">
          <div class="button-row">
            <a class="btn btn-filled" href="#/shop">SHOP NOW ${ARROW}</a>
            <a class="btn btn-outlined" href="#/shop/suits">EXPLORE COLLECTION</a>
          </div>
          <p class="hero-season">New collection<br>Winter 2027</p>
        </div>
      </section>

      <section class="tiles" aria-label="Shop by category">
        ${TILES.map((tile) => `
          <div class="tile">
            <img src="${esc(findProduct(tile.product)?.image ?? '')}" alt="" width="96" height="120">
            <div>
              <h2 class="tile-title">${tile.title}</h2>
              <p class="tile-text">${tile.text}</p>
              <a class="tile-button" href="#/shop/${tile.category}">${tile.button} ${ARROW}</a>
            </div>
          </div>`).join('')}
      </section>

      <section class="banner">
        <div class="banner-text">
          <p class="banner-kicker">NEW SEASON</p>
          <h2 class="banner-title">English<br>Vintage</h2>
          <p class="banner-copy">Carefully chosen pieces and an honest style, inspired by an era that never went out of fashion.</p>
          <a class="btn btn-filled" href="#/shop">DISCOVER THE COLLECTION ${ARROW}</a>
        </div>
        <img src="assets/images/banner.webp" width="1600" height="900" loading="lazy"
          alt="Man in a velvet-collar overcoat and flat cap against a plaster wall">
      </section>

      <section class="benefits" aria-label="Store benefits">
        ${benefits.map(([shapes, title, text]) => `
          <div class="benefit">
            ${icon(shapes, 30)}
            <div><p class="benefit-title">${title}</p><p class="benefit-text">${text}</p></div>
          </div>`).join('')}
      </section>

      <section class="section">
        <div class="section-head">
          <h2 class="section-title">Best of ZYAN</h2>
          <a class="text-link strong" href="#/shop">VIEW ALL ${ARROW}</a>
        </div>
        ${productGrid(shop.products, 'grid-compact')}
      </section>`,
  };
}

/** Words are matched against the name first, then the category and the fabric. */
function searchProducts(category, query) {
  // "coats" should find "coat", so a final s is ignored.
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
    .map((word) => (word.length > 3 ? word.replace(/([^s])s$/, '$1') : word));
  const inName = (product) => words.every((word) => product.name.toLowerCase().includes(word));
  const inDetails = (product) => {
    const details = `${product.name} ${findCategory(product.category).label} ${product.material}`
      .toLowerCase().split(/[^\p{L}\p{N}]+/u);
    return words.every((word) =>
      product.name.toLowerCase().includes(word) || details.some((detail) => detail.startsWith(word)));
  };

  const pool = shop.products.filter((product) => category === 'all' || product.category === category);
  const byName = pool.filter(inName);
  return [...byName, ...pool.filter((product) => !byName.includes(product) && inDetails(product))];
}

const shopResults = (products) =>
  products.length
    ? productGrid(products, 'grid-shop')
    : `<p class="no-match">No products match. <a class="text-link" href="#/shop">See all products</a></p>`;

const resultCount = (products) =>
  products.length === 1 ? '1 product' : `${products.length} products`;

function shopPage({ category, query }) {
  const label = findCategory(category).label;
  const products = searchProducts(category, query);
  return {
    title: label,
    html: `
      <section class="page">
        ${breadcrumb([], label)}
        <h1 class="page-title" tabindex="-1">${esc(label)}</h1>
        <div class="shop-tools">
          <nav class="chips" aria-label="Filter by category">
            ${shop.categories.map(({ id, label: name }) => `
              <a class="chip" data-category="${esc(id)}" href="${shopHref(id, query)}"
                ${id === category ? 'aria-current="page"' : ''}>${esc(id === 'all' ? 'All' : name)}</a>`).join('')}
          </nav>
          <div class="search" role="search">
            <label for="shop-search">Search products</label>
            <input id="shop-search" type="search" value="${esc(query)}" placeholder="Coat, suit, cap…" autocomplete="off">
          </div>
        </div>
        <p class="sr-only" role="status" id="shop-count"></p>
        <div id="shop-results">${shopResults(products)}</div>
      </section>`,
  };
}

function productPage({ id }) {
  const product = findProduct(id);
  const category = findCategory(product.category);
  const related = shop.products.filter((other) => other.id !== id).slice(0, 4);
  const name = esc(product.name);

  return {
    title: product.name,
    html: `
      <section class="page page-product">
        ${breadcrumb([[category.label, shopHref(category.id)]], product.name)}
        <div class="product">
          <button class="product-zoom" type="button" data-action="view" aria-label="Open a larger view of ${name}">
            <img class="product-image" src="${esc(product.image)}" alt="" width="720" height="960">
            <span class="zoom-badge">${icon(EXPAND)}</span>
          </button>
          <div class="product-info">
            <p class="product-category">${esc(category.label)}</p>
            <h1 class="product-name" tabindex="-1">${name}</h1>
            <p class="product-price">${money(product.price)}</p>
            <p class="product-copy">${esc(product.description)}</p>

            <div role="group" aria-labelledby="size-label">
              <p class="field-label" id="size-label">Size: <span id="size-value">${esc(selection.size)}</span></p>
              <div class="sizes">
                ${product.sizes.map((size) => `
                  <button class="size" type="button" data-action="size" data-size="${esc(size)}"
                    aria-pressed="${size === selection.size}">${esc(size)}</button>`).join('')}
              </div>
            </div>

            <div role="group" aria-labelledby="qty-label">
              <p class="field-label" id="qty-label">Quantity</p>
              <div class="stepper">
                <button type="button" data-action="qty" data-step="-1" aria-label="Decrease quantity"
                  ${selection.qty <= 1 ? 'disabled' : ''}>−</button>
                <span id="qty-value" aria-live="polite">${selection.qty}</span>
                <button type="button" data-action="qty" data-step="1" aria-label="Increase quantity"
                  ${selection.qty >= MAX_QTY ? 'disabled' : ''}>+</button>
              </div>
            </div>

            <div class="buy-row">
              <button class="btn btn-filled btn-add" type="button" data-action="add">ADD TO CART</button>
              <button class="btn btn-outlined btn-buy" type="button" data-action="buy">BUY NOW</button>
              ${heartButton(product, 'product-heart', 22)}
            </div>

            <div class="cart-message-slot" role="status" id="cart-message"></div>

            <ul class="product-details">
              <li>${esc(product.material)}</li>
              <li>Free delivery on orders over ${money(shop.freeDeliveryThreshold)}</li>
              <li>Cash on delivery · Returns within 14 days</li>
            </ul>
          </div>
        </div>
      </section>
      <section class="section">
        <h2 class="related-title">You may also like</h2>
        ${productGrid(related, 'grid-compact')}
      </section>`,
  };
}

function cartLine({ id, size, qty }) {
  const product = findProduct(id);
  const name = esc(product.name);
  const data = `data-id="${esc(id)}" data-size="${esc(size)}"`;
  const label = `${name}, size ${esc(size)}`;
  return `
    <li class="line">
      <a class="line-image" href="${productHref(id)}" tabindex="-1" aria-hidden="true">
        <img src="${esc(product.image)}" alt="" width="96" height="128">
      </a>
      <div class="line-info">
        <a class="line-name" href="${productHref(id)}">${name}</a>
        <p class="line-meta">Size ${esc(size)} · ${money(product.price)}</p>
        <button class="text-link quiet" type="button" data-action="line-remove" ${data}
          aria-label="Remove ${label}">Remove</button>
      </div>
      <div class="line-numbers">
        <div class="stepper" role="group" aria-label="Quantity of ${label}">
          <button type="button" data-action="line-qty" data-step="-1" ${data} aria-label="One less ${label}">−</button>
          <span>${qty}</span>
          <button type="button" data-action="line-qty" data-step="1" ${data} aria-label="One more ${label}">+</button>
        </div>
        <p class="line-total">${money(product.price * qty)}</p>
      </div>
    </li>`;
}

function summaryTotals() {
  const { subtotal, delivery, missingForFree, total } = store.cartTotals(shop);
  return `
    <dl>
      <div><dt>Subtotal</dt><dd>${money(subtotal)}</dd></div>
      <div><dt>Delivery</dt><dd>${delivery ? money(delivery) : 'Free'}</dd></div>
    </dl>
    <p class="summary-hint">${missingForFree
      ? `Add ${money(missingForFree)} more for free delivery.`
      : 'You get free delivery.'}</p>
    <dl class="summary-total">
      <div><dt>Total</dt><dd>${money(total)}</dd></div>
    </dl>`;
}

function cartPage() {
  const lines = store.getCart();
  const heading = '<h1 class="page-title" tabindex="-1">Your cart</h1>';
  if (!lines.length) {
    return {
      title: 'Your cart',
      html: `<section class="page">${heading}${emptyBox('Your cart is empty.', 'START SHOPPING')}</section>`,
    };
  }

  return {
    title: 'Your cart',
    html: `
      <section class="page">
        ${heading}
        <div class="cart">
          <div>
            <ul class="lines">${lines.map(cartLine).join('')}</ul>
            <a class="text-link strong" href="#/shop"><span aria-hidden="true">←</span> Continue shopping</a>
          </div>
          <section class="summary" aria-labelledby="summary-title">
            <h2 id="summary-title">Order summary</h2>
            ${summaryTotals()}
            <a class="btn btn-filled" href="#/checkout">CHECKOUT · CASH ON DELIVERY</a>
          </section>
        </div>
      </section>`,
  };
}

// Shown at checkout and after it. Nothing typed in the form leaves the visitor's browser.
const DEMO_NOTE = 'Sample store: no real order is placed and nothing will be delivered.';

const checkoutSummary = () => `
  <ul class="summary-items">
    ${store.getCart().map(({ id, size, qty }) => {
      const product = findProduct(id);
      return `
        <li>
          <img src="${esc(product.image)}" alt="" width="54" height="72">
          <div><p>${esc(product.name)}</p><p class="summary-hint">Size ${esc(size)} · Qty ${qty}</p></div>
          <p>${money(product.price * qty)}</p>
        </li>`;
    }).join('')}
  </ul>
  ${summaryTotals()}`;

function checkoutPage() {
  return {
    title: 'Checkout',
    html: `
      <section class="page">
        ${breadcrumb([['Cart', '#/cart']], 'Checkout')}
        <h1 class="page-title" tabindex="-1">Checkout</h1>
        <div class="cart">
          <form class="form" id="checkout-form" data-form="checkout" novalidate>
            <p class="form-note">This is a sample store. What you type here is not sent or saved anywhere.</p>
            <h2>Delivery details</h2>
            ${field({ id: 'name', label: 'Full name', autocomplete: 'name', })}
            ${field({ id: 'phone', label: 'Phone', type: 'tel', autocomplete: 'tel', hint: 'We call this number to confirm the order.' })}
            ${field({ id: 'city', label: 'City', autocomplete: 'address-level2' })}
            ${field({ id: 'address', label: 'Address', autocomplete: 'street-address', hint: 'Street, building and apartment.' })}
            ${field({ id: 'notes', label: 'Delivery notes', multiline: true, optional: true })}
            <h2>Payment</h2>
            <div class="payment">
              ${icon(CASH, 28)}
              <div><p class="benefit-title">Cash on delivery</p><p class="benefit-text">Pay when it arrives. No card needed.</p></div>
            </div>
          </form>
          <section class="summary" aria-labelledby="summary-title">
            <h2 id="summary-title">Order summary</h2>
            <div class="summary-body" id="checkout-summary">${checkoutSummary()}</div>
            <button class="btn btn-filled" type="submit" form="checkout-form" id="place-order">PLACE ORDER</button>
            <p class="form-problem" id="checkout-problem" role="alert"></p>
            <p class="summary-hint">${DEMO_NOTE}</p>
          </section>
        </div>
      </section>`,
  };
}

const orderDate = (date) =>
  new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

const orderCard = (order) => `
  <li class="order">
    <div class="order-head">
      <h2>Order ${esc(order.number)}</h2>
      <p>${money(order.total)}</p>
    </div>
    <p class="line-meta">${esc(orderDate(order.date))}</p>
    <ul>${order.items.map((item) => `<li>${item.qty} × ${esc(findProduct(item.id).name)} (size ${esc(item.size)})</li>`).join('')}</ul>
  </li>`;

function accountPage() {
  const orders = store.getOrders();
  return {
    title: 'Your orders',
    html: `
      <section class="page">
        ${breadcrumb([], 'Your orders')}
        <h1 class="page-title" tabindex="-1">Your orders</h1>
        ${orders.length
          ? `<p class="line-meta">Sample orders, kept only in this browser.</p><ul class="orders">${orders.map(orderCard).join('')}</ul>`
          : emptyBox('You have no orders yet.', 'START SHOPPING')}
      </section>`,
  };
}

function wishlistPage() {
  const saved = shop.products.filter((product) => store.isWished(product.id));
  return {
    title: 'Wishlist',
    html: `
      <section class="page">
        <h1 class="page-title" tabindex="-1">Wishlist</h1>
        ${saved.length
          ? productGrid(saved, 'grid-shop')
          : emptyBox('Tap the heart on any product to save it here.', 'BROWSE PRODUCTS')}
      </section>`,
  };
}

function thankYouPage() {
  const { number, total } = store.getLastOrder();
  return {
    title: 'Thank you',
    html: `
      <section class="thanks">
        <h1 tabindex="-1">Thank you</h1>
        <p>Your order of ${money(total)} is received. We will call you to confirm, and you pay when it arrives.</p>
        ${number ? `<p class="thanks-number">Order number: <strong>${esc(number)}</strong></p>` : ''}
        <p class="thanks-note">${DEMO_NOTE}</p>
        <a class="btn btn-filled" href="#/">BACK TO HOME</a>
        <p><a class="text-link" href="#/account">See your orders</a></p>
      </section>`,
  };
}

const INFO = {
  privacy: ['Privacy', 'This sample store sends nothing. Your cart, wishlist and sample orders stay in your browser, and what you type at checkout is not saved.'],
  terms: ['Terms', 'This is a sample store designed by Wajiha. The brand, products and prices are invented, and nothing is sold here.'],
  contact: ['Contact', 'On a real store, this page shows the shop’s phone, WhatsApp, address and opening hours.'],
};

function infoPage({ page }) {
  const [title, text] = INFO[page];
  return {
    title,
    html: `
      <section class="info">
        ${breadcrumb([], title)}
        <h1 tabindex="-1">${title}</h1>
        <p>${text}</p>
      </section>`,
  };
}

function notFoundPage() {
  return {
    title: 'Page not found',
    html: `
      <section class="info">
        <h1 tabindex="-1">Page not found</h1>
        <p>We could not find that page. <a class="text-link" href="#/">Go to the home page</a></p>
      </section>`,
  };
}

const PAGES = {
  home: homePage,
  shop: shopPage,
  product: productPage,
  cart: cartPage,
  checkout: checkoutPage,
  account: accountPage,
  wishlist: wishlistPage,
  'thank-you': thankYouPage,
  info: infoPage,
  missing: notFoundPage,
};

// ---------- Router ----------

/** Turn "#/shop/suits?q=coat" into { name: 'shop', category: 'suits', query: 'coat' }. */
function parseRoute(hash) {
  const [path, search = ''] = hash.replace(/^#/, '').split(/\?(.*)/s);
  const parts = path.split('/').filter(Boolean);
  const [first, second] = parts;

  if (!first) return { name: 'home' };
  if (first === 'shop' && parts.length <= 2) {
    const category = second ?? 'all';
    if (second !== 'all' && findCategory(category)) {
      return { name: 'shop', category, query: new URLSearchParams(search).get('q') ?? '' };
    }
  }
  if (first === 'product' && parts.length === 2 && findProduct(second)) {
    return { name: 'product', id: second };
  }
  if (parts.length === 1) {
    if (['cart', 'checkout', 'account', 'wishlist', 'thank-you'].includes(first)) return { name: first };
    if (Object.hasOwn(INFO, first)) return { name: 'info', page: first };
  }
  return { name: 'missing' };
}

function draw() {
  const { title, html } = PAGES[current.name](current);
  main.innerHTML = html;
  document.title = `${title} — ZYAN Style`;
}

/** Some pages only make sense in a certain state. Returns where to go instead, or ''. */
function redirectFor({ name }) {
  if (name === 'thank-you' && !store.getLastOrder()) return '#/';
  if (name === 'checkout' && !store.getCart().length) return '#/cart';
  return '';
}

/** Show the page for the current address. */
function showRoute({ moveFocus = true } = {}) {
  const route = parseRoute(location.hash);
  const redirect = redirectFor(route);
  if (redirect) {
    location.replace(redirect);
    return;
  }
  closeDialogs();

  clearTimeout(messageTimer);
  current = route;
  if (route.name === 'product') {
    const { sizes } = findProduct(route.id);
    selection = { size: sizes[1] ?? sizes[0], qty: 1 };
  }
  draw();

  document.querySelectorAll('.site-nav a').forEach((link) => {
    const isHere = route.name === 'shop' && link.getAttribute('href') === shopHref(route.category);
    if (isHere) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  window.scrollTo(0, 0);
  if (moveFocus) main.querySelector('h1').focus({ preventScroll: true });
}

// ---------- Keeping the page in step with the store ----------

function updateHeader() {
  const items = store.cartCount();
  const saved = store.getWishlist().length;
  document.getElementById('cart-count').textContent = `CART (${items})`;
  document.getElementById('cart-link').setAttribute('aria-label', `Cart (${items}), ${items === 1 ? '1 item' : items + ' items'}`);
  document.getElementById('wishlist-count').textContent = saved;
  document.getElementById('wishlist-link').setAttribute('aria-label', `Wishlist, ${saved} saved`);
}

function updateHearts() {
  main.querySelectorAll('[data-action="wish"]').forEach((button) => {
    const product = findProduct(button.dataset.id);
    button.setAttribute('aria-pressed', store.isWished(product.id));
    button.setAttribute('aria-label', wishLabel(product));
  });
}

/** Redraw the list pages, then put keyboard focus back where it was. */
function redrawKeepingFocus() {
  const focused = main.contains(document.activeElement) ? document.activeElement : null;
  const { action, id, size, step } = focused?.dataset ?? {};
  const buttons = () => [...main.querySelectorAll('button[data-action]')];
  const sameAction = () => buttons().filter((button) => button.dataset.action === action);
  const position = focused ? sameAction().indexOf(focused) : -1;

  draw();
  if (!focused) return;

  const same = sameAction().find((button) =>
    button.dataset.id === id && button.dataset.size === size && button.dataset.step === step);
  // The item is gone: go to its neighbour, or to the heading if the list is empty.
  const next = same
    ?? (position >= 0 ? sameAction()[position] ?? sameAction().at(-1) : null)
    ?? main.querySelector('h1');
  next.focus({ preventScroll: true });
}

function onStoreChange() {
  updateHeader();
  if (['cart', 'wishlist', 'account'].includes(current.name)) redrawKeepingFocus();
  else if (current.name === 'checkout') {
    // The cart changed in another tab. Keep what was typed and refresh only the summary.
    if (store.getCart().length) document.getElementById('checkout-summary').innerHTML = checkoutSummary();
    else showRoute();
  } else updateHearts();
}

// ---------- Product page actions ----------

function chooseSize(size) {
  selection.size = size;
  document.getElementById('size-value').textContent = size;
  main.querySelectorAll('[data-action="size"]').forEach((button) =>
    button.setAttribute('aria-pressed', button.dataset.size === size));
}

function changeQty(step) {
  selection.qty = Math.min(MAX_QTY, Math.max(1, selection.qty + step));
  document.getElementById('qty-value').textContent = selection.qty;
  const [less, more] = main.querySelectorAll('[data-action="qty"]');
  // A disabled button loses keyboard focus, so hand it to the other one first.
  if (selection.qty === 1 && document.activeElement === less) { more.disabled = false; more.focus(); }
  if (selection.qty === MAX_QTY && document.activeElement === more) { less.disabled = false; less.focus(); }
  less.disabled = selection.qty === 1;
  more.disabled = selection.qty === MAX_QTY;
}

function hideMessageLater(slot) {
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => {
    // Do not pull the link away from someone who is about to press it.
    if (slot.contains(document.activeElement)) hideMessageLater(slot);
    else slot.innerHTML = '';
  }, MESSAGE_MS);
}

function addSelection() {
  const { size, qty } = selection;
  store.addToCart(current.id, size, qty);
  const slot = document.getElementById('cart-message');
  slot.innerHTML = `
    <div class="cart-message">
      <span>Added ${qty} × ${esc(findProduct(current.id).name)} (size ${esc(size)}) to your cart.</span>
      <a class="text-link strong" href="#/cart">View cart ${ARROW}</a>
    </div>`;
  hideMessageLater(slot);
}

function changeLine(id, size, step) {
  const line = store.getCart().find((item) => item.id === id && item.size === size);
  if (line) store.setLineQty(id, size, line.qty + step);
}

// ---------- Forms ----------

/** A short made-up order number, like ZY-4F09A1BC. */
function newNumber() {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return 'ZY-' + [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
}

/** The form is already checked. The customer's details are thrown away: this is a sample. */
function submitCheckout() {
  if (!store.getCart().length) return;
  store.placeOrder({ number: newNumber(), total: store.cartTotals(shop).total });
  updateHeader();
  location.hash = '#/thank-you';
}

function onSubmit(event) {
  const form = event.target.closest('form[data-form]');
  if (!form) return;
  event.preventDefault();
  if (readForm(form)) submitCheckout();
}

// ---------- Pop-ups: larger photo and search ----------

const viewer = document.getElementById('viewer');
const viewerStage = document.getElementById('viewer-stage');
const viewerImage = document.getElementById('viewer-image');
const viewerZoom = document.getElementById('viewer-zoom');
const searchDialog = document.getElementById('search-dialog');
const searchInput = document.getElementById('search-input');
const ZOOM = 2;

function closeDialogs() {
  if (viewer.open) viewer.close();
  if (searchDialog.open) searchDialog.close();
}

function openViewer() {
  const product = findProduct(current.id);
  viewerImage.src = product.image;
  viewerImage.alt = product.name;
  document.getElementById('viewer-title').textContent = product.name;
  setZoom(false);
  viewer.showModal();
}

/** Zoom in on a point of the photo (its centre by default), or back to the whole photo. */
function setZoom(on, pointX, pointY) {
  const box = viewerImage.getBoundingClientRect();
  viewer.classList.toggle('is-zoomed', on);
  viewerImage.style.width = on ? box.width * ZOOM + 'px' : '';
  viewerZoom.textContent = on ? 'Zoom out' : 'Zoom in';
  if (!on) return;
  const ratioX = pointX === undefined ? 0.5 : (pointX - box.left) / box.width;
  const ratioY = pointY === undefined ? 0.5 : (pointY - box.top) / box.height;
  viewerStage.scrollTo(
    viewerImage.offsetWidth * ratioX - viewerStage.clientWidth / 2,
    viewerImage.offsetHeight * ratioY - viewerStage.clientHeight / 2);
}

const isZoomed = () => viewer.classList.contains('is-zoomed');

function drawSuggestions() {
  const query = searchInput.value.trim();
  const products = searchProducts('all', query);
  document.getElementById('search-count').textContent = query ? resultCount(products) : '';
  document.getElementById('search-suggestions').innerHTML = products.length
    ? `<ul>${products.map((product) => `
        <li><a class="suggestion" href="${productHref(product.id)}">
          <img src="${esc(product.image)}" alt="" width="48" height="64">
          <span class="card-name">${esc(product.name)}</span>
          <span class="card-price">${money(product.price)}</span>
        </a></li>`).join('')}</ul>`
    : `<p class="search-empty">No products match “${esc(query)}”. Try “wool”, “tweed” or “cap”.</p>`;
}

function setUpDialogs() {
  viewerZoom.addEventListener('click', () => setZoom(!isZoomed()));
  viewerImage.addEventListener('click', (event) => setZoom(!isZoomed(), event.clientX, event.clientY));
  viewerStage.addEventListener('click', (event) => {
    if (event.target === viewerStage) viewer.close();
  });

  document.getElementById('search-open').addEventListener('click', () => {
    searchInput.value = '';
    drawSuggestions();
    searchDialog.showModal();
    searchInput.focus();
  });
  searchInput.addEventListener('input', drawSuggestions);
  searchDialog.addEventListener('click', (event) => {
    if (event.target === searchDialog) searchDialog.close();
  });
  document.getElementById('search-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const target = shopHref('all', searchInput.value.trim());
    if (target === location.hash) showRoute();
    else location.hash = target;
  });

  document.querySelectorAll('[data-close]').forEach((button) =>
    button.addEventListener('click', closeDialogs));
}

// ---------- Events ----------

const ACTIONS = {
  wish: ({ id }) => store.toggleWish(id),
  size: ({ size }) => chooseSize(size),
  qty: ({ step }) => changeQty(Number(step)),
  add: () => addSelection(),
  buy: () => {
    store.addToCart(current.id, selection.size, selection.qty);
    location.hash = '#/cart';
  },
  'line-qty': ({ id, size, step }) => changeLine(id, size, Number(step)),
  'line-remove': ({ id, size }) => store.setLineQty(id, size, 0),
  view: () => openViewer(),
};

function onInput(event) {
  if (event.target.hasAttribute('aria-invalid')) setFieldError(event.target, '');
  if (event.target.id !== 'shop-search') return;
  const query = event.target.value;
  const { category } = current;
  current.query = query;

  // replaceState keeps the query shareable without adding a history step per letter.
  history.replaceState(null, '', shopHref(category, query.trim()));
  main.querySelectorAll('.chip').forEach((chip) => {
    chip.href = shopHref(chip.dataset.category, query.trim());
  });

  const products = searchProducts(category, query);
  document.getElementById('shop-results').innerHTML = shopResults(products);
  document.getElementById('shop-count').textContent = resultCount(products);
}

function setUpNewsletter() {
  const form = document.getElementById('newsletter-form');
  const input = document.getElementById('news-email');
  const error = document.getElementById('news-error');
  const status = document.getElementById('news-status');

  const setError = (text) => {
    error.textContent = text;
    if (text) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  };

  input.addEventListener('input', () => setError(''));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const email = input.value.trim();
    if (!input.validity.valid || !isEmail(email)) {
      setError(email ? 'Enter a valid email, like name@example.com.' : 'Enter your email address.');
      input.focus();
      return;
    }
    form.hidden = true;
    status.textContent = 'Thank you. This is a sample store, so your email was not sent or saved.';
    status.focus();
  });
}

function setUpEvents() {
  main.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (button) ACTIONS[button.dataset.action](button.dataset);
  });
  main.addEventListener('input', onInput);
  main.addEventListener('submit', onSubmit);

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#/"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    // A link to the page you are already on does not change the address, so refresh it here.
    if (link.getAttribute('href') === location.hash) {
      event.preventDefault();
      showRoute();
    }
  });

  document.getElementById('skip-link').addEventListener('click', () => {
    main.querySelector('h1').focus();
  });

  window.addEventListener('hashchange', () => showRoute());
}

// ---------- Start ----------

async function start() {
  setUpNewsletter();
  try {
    const response = await fetch(new URL('../data/products.json', import.meta.url));
    if (!response.ok) throw new Error(`products.json answered ${response.status}`);
    shop = await response.json();
  } catch (error) {
    console.error(error);
    main.innerHTML = `
      <section class="info">
        <h1 tabindex="-1">The store could not load</h1>
        <p>Check your connection and reload the page. If you just edited data/products.json, look for a missing comma or quote.</p>
      </section>`;
    return;
  }

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  store.initStore(shop.products);
  store.subscribe(onStoreChange);
  setUpEvents();
  setUpDialogs();
  updateHeader();
  showRoute({ moveFocus: false });
}

start();

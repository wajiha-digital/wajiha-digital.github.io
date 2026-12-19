// Cart, wishlist, last order and sample orders.
// Everything is kept in localStorage. If the browser blocks it, the values
// simply stay in memory until the page is closed.

import { readStorage, writeStorage } from './util.js';

const KEYS = {
  cart: 'zyan.cart',
  wishlist: 'zyan.wishlist',
  lastOrder: 'zyan.lastOrder',
  orders: 'zyan.orders',
};

const MAX_LINE_QTY = 99;
const MAX_ORDERS = 20;

const state = { cart: [], wishlist: [], lastOrder: null, orders: [] };
const listeners = new Set();
let products = new Map();

const write = (name) => writeStorage(KEYS[name], state[name]);

// Saved data can be old or edited by hand, so keep only what the shop still sells.
function cleanCart(saved) {
  if (!Array.isArray(saved)) return [];
  return saved
    .filter((line) => line
      && products.get(line.id)?.sizes.includes(line.size)
      && Number.isInteger(line.qty) && line.qty > 0)
    .map(({ id, size, qty }) => ({ id, size, qty }));
}

function cleanWishlist(saved) {
  if (!Array.isArray(saved)) return [];
  return [...new Set(saved)].filter((id) => products.has(id));
}

function cleanOrder(saved) {
  return saved && Number.isFinite(saved.total)
    ? { number: String(saved.number ?? ''), total: saved.total }
    : null;
}

function cleanOrders(saved) {
  if (!Array.isArray(saved)) return [];
  return saved
    .filter((order) => cleanOrder(order) && !Number.isNaN(Date.parse(order.date)))
    .map((order) => ({ ...cleanOrder(order), date: order.date, items: cleanCart(order.items) }));
}

function load() {
  state.cart = cleanCart(readStorage(KEYS.cart));
  state.wishlist = cleanWishlist(readStorage(KEYS.wishlist));
  state.lastOrder = cleanOrder(readStorage(KEYS.lastOrder));
  state.orders = cleanOrders(readStorage(KEYS.orders));
}

function notify() {
  listeners.forEach((listener) => listener());
}

/** Call once, after products.json is loaded. */
export function initStore(productList) {
  products = new Map(productList.map((product) => [product.id, product]));
  load();
  // Keep two open tabs in step. key is null when the storage was cleared.
  window.addEventListener('storage', (event) => {
    if (event.key === null || Object.values(KEYS).includes(event.key)) {
      load();
      notify();
    }
  });
}

/** Run a function after every change to the cart or the wishlist. */
export function subscribe(listener) {
  listeners.add(listener);
}

// ---------- Cart ----------

export const getCart = () => state.cart;

export const cartCount = () => state.cart.reduce((sum, line) => sum + line.qty, 0);

export function addToCart(id, size, qty) {
  const line = state.cart.find((item) => item.id === id && item.size === size);
  if (line) line.qty = Math.min(MAX_LINE_QTY, line.qty + qty);
  else state.cart.push({ id, size, qty });
  write('cart');
  notify();
}

/** Set a line's quantity. Zero removes the line. */
export function setLineQty(id, size, qty) {
  const line = state.cart.find((item) => item.id === id && item.size === size);
  if (!line) return;
  if (qty <= 0) state.cart = state.cart.filter((item) => item !== line);
  else line.qty = Math.min(MAX_LINE_QTY, qty);
  write('cart');
  notify();
}

/** Prices always come from products.json, never from the saved cart. */
export function cartTotals({ freeDeliveryThreshold, deliveryFee }) {
  const subtotal = state.cart.reduce(
    (sum, line) => sum + products.get(line.id).price * line.qty, 0);
  const delivery = subtotal === 0 || subtotal >= freeDeliveryThreshold ? 0 : deliveryFee;
  return {
    subtotal,
    delivery,
    missingForFree: Math.max(0, freeDeliveryThreshold - subtotal),
    total: subtotal + delivery,
  };
}

// ---------- Wishlist ----------

export const getWishlist = () => state.wishlist;

export const isWished = (id) => state.wishlist.includes(id);

export function toggleWish(id) {
  state.wishlist = isWished(id)
    ? state.wishlist.filter((item) => item !== id)
    : [...state.wishlist, id];
  write('wishlist');
  notify();
}

// ---------- Orders ----------

export const getLastOrder = () => state.lastOrder;

/** Newest first. Holds no name, phone or address. */
export const getOrders = () => state.orders;

/** Keep the sample order in this browser and empty the cart. */
export function placeOrder({ number, total }) {
  const order = { number, total, date: new Date().toISOString(), items: state.cart };
  state.orders = [order, ...state.orders].slice(0, MAX_ORDERS);
  state.lastOrder = { number, total };
  state.cart = [];
  write('orders');
  write('lastOrder');
  write('cart');
}

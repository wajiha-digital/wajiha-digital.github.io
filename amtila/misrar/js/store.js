// السلة. كل سطر فيها: { id, size, qty }، مثلا { id: 'dhill-arz', size: '100', qty: 1 }.
// كتسجل فالجهاز ديال الزائر (localStorage)، والأثمنة ديما كتجي من products.json.

import { readStorage, writeStorage } from './util.js';

const KEY = 'misrar.cart';
export const MAX_QTY = 20;

let shop = { deliveryFee: 0, categories: [], products: [] };
let cart = [];
const listeners = new Set();

export const allProducts = () => shop.products;
export const allCategories = () => shop.categories;
export const deliveryFee = () => shop.deliveryFee;
export const findProduct = (id) => shop.products.find((product) => product.id === id);

const isSold = (id, size) => {
  const product = findProduct(id);
  return Boolean(product) && Object.hasOwn(product.prices, size);
};
const sameLine = (id, size) => (line) => line.id === id && line.size === String(size);

/** ثمن السطر كامل: ثمن الحبة مضروب فالعدد. */
export const linePrice = ({ id, size, qty }) => findProduct(id).prices[size] * qty;

/** كترجع false إلا ما دخلش العدد كامل، حيت وصل للحد (MAX_QTY)، ولا المنتج ما كاينش. */
function putLine({ id, size, qty }, position = cart.length) {
  if (!isSold(id, size) || !Number.isInteger(qty) || qty < 1) return false;
  const same = cart.find(sameLine(id, size));
  const wanted = (same?.qty ?? 0) + qty;
  if (same) same.qty = Math.min(MAX_QTY, wanted);
  else cart.splice(position, 0, { id, size: String(size), qty: Math.min(MAX_QTY, wanted) });
  return wanted <= MAX_QTY;
}

/** كنخليو غير داكشي اللي مازال كيتباع، حيت السلة المسجلة تقدر تكون قديمة. */
function load() {
  const saved = readStorage(KEY);
  cart = [];
  if (!Array.isArray(saved)) return;
  for (const line of saved) if (line) putLine(line);
}

const tellPage = () => listeners.forEach((listener) => listener());

function changed() {
  writeStorage(KEY, cart);
  tellPage();
}

export function initStore(data) {
  shop = data;
  load();
  // جوج صفحات محلولين كيبقاو متفقين. key كتكون null ملي كتمسح الذاكرة.
  window.addEventListener('storage', ({ key }) => {
    if (key !== null && key !== KEY) return;
    load();
    tellPage();
  });
}

export const subscribe = (listener) => listeners.add(listener);
export const getCart = () => cart.map((line) => ({ ...line }));
export const cartCount = () => cart.reduce((sum, line) => sum + line.qty, 0);

export function addToCart(id, size, qty = 1) {
  const allIn = putLine({ id, size, qty });
  changed();
  return allIn;
}

/** زيد ولا نقص. ملي العدد كيوصل للصفر، السطر كيمشي. */
export function changeQty(id, size, step) {
  const line = cart.find(sameLine(id, size));
  if (!line) return;
  line.qty = Math.min(MAX_QTY, line.qty + step);
  if (line.qty < 1) removeLine(id, size);
  else changed();
}

export function removeLine(id, size) {
  const isIt = sameLine(id, size);
  cart = cart.filter((line) => !isIt(line));
  changed();
}

/** كترجع سطر تحيد بالغلط، للبلاصة اللي كان فيها. */
export function restoreLine(line, position) {
  putLine(line, position);
  changed();
}

export function emptyCart() {
  cart = [];
  changed();
}

export function totals() {
  const subtotal = cart.reduce((sum, line) => sum + linePrice(line), 0);
  const delivery = cart.length ? shop.deliveryFee : 0;
  return { subtotal, delivery, total: subtotal + delivery };
}

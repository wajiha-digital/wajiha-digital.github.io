// السلة. كل سطر فيها: المنتج، العدد، وpicks = شنو اختار الزائر فكل مجموعة.
// مثال: { id: 'tacos', qty: 1, picks: { size: ['big'], sauce: ['hot', 'garlic'], fries: ['small'], ... } }
// كتسجل فالجهاز ديال الزائر (localStorage)، والأثمنة ديما كتجي من products.json.

import { readStorage, writeStorage } from './util.js';

const KEY = '3adda.cart';
const DRAFTS = '3adda.drafts';
export const MAX_QTY = 20;

let shop;
let cart = [];
const listeners = new Set();

export const findProduct = (id) => shop.products.find((product) => product.id === id);
export const allProducts = () => shop.products;
export const deliveryFee = () => shop.deliveryFee;

// ---------- الاختيارات ----------

/**
 * الاختيارات ديال مجموعة وحدة (الحجم، الصوص، المشروب...).
 * المشروبات كيتاخدو من المنتجات نيت، باش الثمن يبقى مكتوب فبلاصة وحدة.
 */
export function optionsOf(product, group) {
  const { options = [], products = [], included } = shop.groups[group];
  if (group === 'without') return options.filter((option) => product.without.includes(option.id));
  const drinks = products.map(findProduct).map((drink) => ({
    id: drink.id, add: included ? 0 : drink.price, name: drink.name, product: drink,
  }));
  return [...options, ...drinks];
}

/** «one» = خاص اختيار واحد. «many» = شحال ما بغيتي، ولا حتى لـ max. */
export const isMany = (group) => shop.groups[group].type === 'many';
export const maxOf = (group) => shop.groups[group].max ?? Infinity;

const pickedOptions = ({ id, picks }, group) =>
  optionsOf(findProduct(id), group).filter((option) => picks[group].includes(option.id));

/** أول اختيار فكل مجموعة، وبلا صوص وبلا زيادات: الزائر هو اللي كيختارهم. */
export function defaultChoice(product) {
  const first = (group) => (isMany(group) ? [] : [optionsOf(product, group)[0].id]);
  return { id: product.id, picks: Object.fromEntries(product.choices.map((group) => [group, first(group)])) };
}

export const copyChoice = ({ id, picks }) => ({ id, picks: JSON.parse(JSON.stringify(picks)) });

/** ثمن حبة وحدة مع كلشي اللي تزاد عليها. */
export function unitPrice(choice) {
  const product = findProduct(choice.id);
  return product.choices
    .flatMap((group) => pickedOptions(choice, group))
    .reduce((sum, option) => sum + option.add, product.price);
}

/** كترجع [{ group, names }] باش السلة تكتب «صوص: حارة، ثوم». */
export const choiceNames = (choice, lang) => findProduct(choice.id).choices
  .map((group) => ({
    group,
    names: pickedOptions(choice, group).filter((option) => option.id !== 'none').map((option) => option.name[lang]),
  }))
  .filter(({ names }) => names.length);

const hasOwnDrink = ({ id, picks }) => {
  const product = findProduct(id);
  return product.kind === 'drink' || Boolean(picks.juice) || Boolean(picks.drink && picks.drink[0] !== 'none');
};

// ---------- السلة ----------

const lineKey = ({ id, picks }) => [id, ...Object.entries(picks).map(([group, ids]) => `${group}:${ids.join('+')}`)].join('|');

/** كترجع picks مرتبين ومقبولين، ولا null إلا كانت شي حاجة ما كايناش. */
function cleanPicks(product, saved) {
  const picks = {};
  for (const group of product.choices) {
    const ids = saved?.[group];
    if (!Array.isArray(ids)) return null;
    picks[group] = optionsOf(product, group).map((option) => option.id).filter((id) => ids.includes(id));
    if (picks[group].length !== ids.length || ids.length > maxOf(group)) return null;
    if (!isMany(group) && ids.length !== 1) return null;
  }
  return picks;
}

/** كنخليو غير داكشي اللي مازال كيتباع، حيت السلة المسجلة تقدر تكون قديمة. */
function clean(saved) {
  if (!Array.isArray(saved)) return [];
  const lines = new Map();
  for (const item of saved) {
    const product = item && findProduct(item.id);
    if (!product || !Number.isInteger(item.qty) || item.qty < 1) continue;
    const picks = cleanPicks(product, item.picks);
    if (!picks) continue;
    const line = { id: item.id, picks, qty: Math.min(MAX_QTY, item.qty) };
    lines.set(lineKey(line), { ...line, key: lineKey(line) });
  }
  return [...lines.values()];
}

/**
 * شنو كان الزائر كيختار فكل منتج وما زال ما زادو للسلة.
 * كنحفظوه باش إلا خرج ورجع، ولا بدل اللغة، يلقاه كيف خلاه.
 */
export function readDraft(product) {
  const draft = readStorage(DRAFTS, sessionStorage)?.[product.id];
  const picks = draft && cleanPicks(product, draft.picks);
  if (!picks || !Number.isInteger(draft.qty)) return null;
  return { choice: { id: product.id, picks }, qty: Math.min(MAX_QTY, Math.max(1, draft.qty)) };
}

/** بلا qty = تزاد للسلة، وما بقينا محتاجين نحفظوه. */
export function saveDraft({ id, picks }, qty) {
  const drafts = { ...readStorage(DRAFTS, sessionStorage) };
  if (qty) drafts[id] = { picks, qty };
  else delete drafts[id];
  writeStorage(DRAFTS, drafts, sessionStorage);
}

function changed() {
  writeStorage(KEY, cart.map(({ key, ...line }) => line));
  listeners.forEach((listener) => listener());
}

export function initStore(data) {
  shop = data;
  cart = clean(readStorage(KEY));
  // جوج صفحات محلولين كيبقاو متفقين. key كتكون null ملي كتمسح الذاكرة.
  window.addEventListener('storage', (event) => {
    if (event.key !== null && event.key !== KEY) return;
    cart = clean(readStorage(KEY));
    listeners.forEach((listener) => listener());
  });
}

export const subscribe = (listener) => listeners.add(listener);
export const getCart = () => cart;
export const cartCount = () => cart.reduce((sum, line) => sum + line.qty, 0);
export const hasDrink = () => cart.some(hasOwnDrink);

/** كترجع false إلا ما دخلش العدد كامل، حيت وصل للحد (MAX_QTY). */
function putLine(choice, qty, position = cart.length) {
  const picks = cleanPicks(findProduct(choice.id), choice.picks);
  const line = { id: choice.id, picks };
  const key = lineKey(line);
  const same = cart.find((item) => item.key === key);
  if (!same) {
    cart.splice(position, 0, { ...line, qty, key });
    return true;
  }
  const wanted = same.qty + qty;
  same.qty = Math.min(MAX_QTY, wanted);
  return wanted <= MAX_QTY;
}

export function addToCart(choice, qty = 1) {
  const allIn = putLine(choice, qty);
  changed();
  return allIn;
}

/** الزائر بدل الاختيارات ديال سطر كاين فالسلة: كيبقى فبلاصتو. */
export function replaceLine(key, choice, qty) {
  const position = cart.findIndex((item) => item.key === key);
  if (position >= 0) cart.splice(position, 1);
  putLine(choice, qty, position >= 0 ? position : undefined);
  changed();
}

/** نقص ولا زيد. ملي العدد كيوصل للصفر، السطر كيمشي. */
export function changeQty(key, step) {
  const line = cart.find((item) => item.key === key);
  if (!line) return;
  line.qty = Math.min(MAX_QTY, line.qty + step);
  if (line.qty < 1) removeLine(key);
  else changed();
}

export function removeLine(key) {
  cart = cart.filter((item) => item.key !== key);
  changed();
}

/** كترجع سطر تحيد بالغلط، للبلاصة اللي كان فيها. */
export function restoreLine(line, position) {
  putLine(line, line.qty, position);
  changed();
}

export function totals(withDelivery) {
  const subtotal = cart.reduce((sum, line) => sum + unitPrice(line) * line.qty, 0);
  const delivery = withDelivery ? shop.deliveryFee : 0;
  return { subtotal, delivery, total: subtotal + delivery };
}

export function emptyCart() {
  cart = [];
  changed();
}

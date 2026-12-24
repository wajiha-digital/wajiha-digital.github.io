// الطلب التجريبي: كنشوفو الخانات، وكنسجلو الطلب فالمتصفح.
// كنسجلو غير المنتجات والأثمنة. الاسم والهاتف والعنوان ما كيتسجلوش وما كيتصيفطوش لحتى بلاصة.

import { findProduct, linePrice } from './store.js';
import { t } from './text.js';
import { readStorage, writeStorage } from './util.js';

const KEY = 'misrar.orders';
const FIRST_NUMBER = 1001;
const KEEP = 20;   // كنخليو غير آخر عشرين طلب
const PHONE = /^(?:(?:\+212|00212)0?|0)[5-8]\d{8}$/;

let current = null;   // إلا كانت الذاكرة محبوسة، الطلب كيبقى هنا حتى تسد الصفحة

const oneLine = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

/** كتقبل الأرقام العربية (٠٦) والفراغات والنقط، وكتحيد الرموز المخفية ديال النسخ. */
const cleanPhone = (value) => oneLine(value)
  .replace(/[٠-٩]/g, (digit) => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit))
  .replace(/[\s().\-\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '');

/** كترجع { خانة: رسالة الخطأ }. خاوية = كلشي مزيان. */
export function checkOrder(values) {
  const errors = {};
  const phone = cleanPhone(values.phone);
  if (oneLine(values.name).length < 2) errors.name = t.errName;
  if (!phone) errors.phone = t.errPhone;
  else if (!PHONE.test(phone)) errors.phone = t.errPhoneBad;
  if (oneLine(values.city).length < 2) errors.city = t.errCity;
  if (oneLine(values.address).length < 5) errors.address = t.errAddress;
  return errors;
}

/** طلب مسجل قديم يقدر يكون خاسر، ولا فيه منتج ما بقاش: ما كنرسموهش. */
const isWhole = (order) => Number.isInteger(order?.number) && Number.isFinite(order.total) && Array.isArray(order.lines)
  && order.lines.length > 0 && order.lines.every((line) => findProduct(line?.id) && Number.isFinite(line.price));

function savedOrders() {
  const saved = readStorage(KEY);
  return Array.isArray(saved) ? saved.filter(isWhole) : [];
}

export function placeOrder(cart, { subtotal, delivery, total }) {
  const saved = savedOrders();
  current = {
    number: (saved.at(-1)?.number ?? current?.number ?? FIRST_NUMBER - 1) + 1,
    date: new Date().toISOString(),
    lines: cart.map(({ id, size, qty }) => ({ id, size, qty, price: linePrice({ id, size, qty }) })),
    subtotal, delivery, total,
  };
  writeStorage(KEY, [...saved, current].slice(-KEEP));
  return current;
}

export const lastOrder = () => current ?? savedOrders().at(-1) ?? null;

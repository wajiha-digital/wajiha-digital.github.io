// التصويرة الحية ديال الماكلة: كل اختيار كيبان فيها. كتستعمل فصفحة المنتج وفالسلة.

import { findProduct } from './store.js';

// شحال واخد كل حجم من الطول ديال التصويرة (%).
const MAIN_SIZE = { normal: 0.8, big: 0.9, family: 1 };
const FRIES_BESIDE = { small: 31, medium: 40, large: 50 };
const FRIES_WITH_JUICE = { small: 54, medium: 68, large: 84 };
const FRIES_ALONE = { small: 62, medium: 78, large: 94 };

const fileOf = (product) => product.image ?? product.id;

/** data-k هي السمية ديال القطعة: بيها كنعرفو واش تبدلات ولا بقات هي هي. */
const piece = (key, file, style = '', className = '') =>
  `<img data-k="${key}" class="${className}" src="assets/images/${file}.webp" alt="" style="${style}">`;

const tall = (key, file, height) => piece(key, file, `height:${height}%`);

// ---------- البرگر: طبقات فوق بعضياتهم ----------
// ملي كتحيد طبقة، اللي فوقها كينزلو. الأرقام بالبيكسل ديال التصويرة الأصلية.

function layer(product, file, y, shown = true, className = '') {
  const top = ((y / product.height) * 100).toFixed(2);
  return piece(file, file, `top:${top}%;opacity:${shown ? 1 : 0}`, className);
}

function burger(product, { cheese, lettuce, tomato }) {
  const up = cheese ? -18 : 0;
  const lettuceDrop = tomato ? 0 : 32;
  let bunDrop = 0;
  if (!tomato && !lettuce) bunDrop = 76;
  else if (!lettuce) bunDrop = 34;
  else if (!tomato) bunDrop = 32;
  return layer(product, 'l-plate', 0)
    + layer(product, 'l-extra', -8, cheese)
    + layer(product, 'l-tomato', up, tomato)
    + layer(product, 'l-lettuce', up + lettuceDrop, lettuce)
    + layer(product, 'l-bun', up + bunDrop)
    + layer(product, 'box', 0, tomato && lettuce && !cheese, 'full');
}

function crispy(product, { cheese, lettuce }) {
  const up = cheese ? -14 : 0;
  return layer(product, 'c-plate', 0)
    + layer(product, 'l-extra', -10, cheese)
    + layer(product, 'c-lettuce', up, lettuce)
    + layer(product, 'c-bun', up + (lettuce ? 0 : 66))
    + layer(product, 'crisp', 0, lettuce && !cheese, 'full');
}

const LAYERS = { burger, crispy };

// ---------- التصويرة كاملة ----------

/** الماكلة بوحدها، بالفروماج ولا بلا، وبلا داكشي اللي حيد الزائر. */
function mainPiece(product, picks, height) {
  const cheese = picks.extras.includes('cheese');
  const without = (id) => Boolean(picks.without?.includes(id));
  if (LAYERS[product.id]) {
    const layers = LAYERS[product.id](product, { cheese, lettuce: !without('lettuce'), tomato: !without('tomato') });
    return `<div data-k="main" class="layers" style="height:${height}%;aspect-ratio:${product.width}/${product.height}">${layers}</div>`;
  }
  let file = fileOf(product);
  if (cheese) file += '-cheese';
  else if (without('fries')) file += '-plain';
  return tall('main-' + file, file, height);
}

const friesPiece = (picks, height) => {
  const file = picks.extras.includes('cheese') ? 'fries-cheese' : 'fries';
  return tall(file, file, height);
};

const drinkPiece = (id, height) => tall('drink-' + id, fileOf(findProduct(id)) + '-s', height);

export function stage({ id, picks }) {
  const product = findProduct(id);
  let row;
  let beside = 1;
  if (id === 'fries') {
    row = friesPiece(picks, FRIES_ALONE[picks.friesSize[0]]);
  } else if (id === 'combo') {
    row = friesPiece(picks, FRIES_WITH_JUICE[picks.friesSize[0]]) + drinkPiece(picks.juice[0], 80);
  } else {
    const [fries] = picks.fries;
    const [drink] = picks.drink;
    beside = (fries !== 'none') + (drink !== 'none');
    const height = (beside ? 76 : 92) * (MAIN_SIZE[picks.size?.[0]] ?? 1);
    row = (drink === 'none' ? '' : drinkPiece(drink, findProduct(drink).can ? 42 : 54))
      + mainPiece(product, picks, height)
      + (fries === 'none' ? '' : tall('fries', 'fries-s', FRIES_BESIDE[fries]));
  }
  const sauces = picks.sauce.map((sauce) => piece('sauce-' + sauce, 'sauce-' + sauce)).join('');
  return `<div class="group"><div class="row">${row}</div><div class="front" data-beside="${beside}">${sauces}</div></div>`;
}

// ---------- التبديل ----------

/** كتخلي اللي باقي، كتدخل الجديد، وكتحيد اللي مشا. */
function merge(old, now) {
  const kept = new Map([...old.children].map((element) => [element.dataset.k, element]));
  [...now.children].forEach((element, index) => {
    const same = kept.get(element.dataset.k);
    if (same) {
      same.style.cssText = element.style.cssText;
      merge(same, element);
      kept.delete(element.dataset.k);
    } else {
      element.classList.add('new');
      old.insertBefore(element, old.children[index] ?? null);
    }
  });
  kept.forEach((element) => element.remove());
}

/** كيبدل غير اللي تبدل، باش الحركة تبان. */
export function updateStage(root, choice) {
  const fresh = document.createElement('div');
  fresh.innerHTML = stage(choice);
  const front = fresh.querySelector('.front');
  root.querySelector('.front').dataset.beside = front.dataset.beside;
  merge(root.querySelector('.row'), fresh.querySelector('.row'));
  merge(root.querySelector('.front'), front);
}

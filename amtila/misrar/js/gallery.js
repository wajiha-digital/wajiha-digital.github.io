// ألبوم المنتج: التنقل بين الصور، والتكبير بالضغط، بجوج أصابع، ولا بالكيبورد.

import { t } from './text.js';
import { esc, rich } from './util.js';

const MAX_ZOOM = 4;
const TAP_ZOOM = 2.5;
const SWIPE_PX = 50;

const icon = (path) => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${path}"/></svg>`;
const button = (action, label, path) => `<button type="button" data-zoom="${action}" aria-label="${esc(label)}">${icon(path)}</button>`;

const dialog = document.createElement('dialog');
dialog.className = 'zoom';
dialog.setAttribute('aria-label', t.photos);
dialog.innerHTML = `
  <button class="zoom-close" type="button" data-zoom="close">${icon('M5 5l10 10M15 5L5 15')}${esc(t.close)}</button>
  <div class="zoom-stage"><img alt="" draggable="false"></div>
  <div class="zoom-bar">
    ${button('prev', t.prevPhoto, 'M7 4l6 6-6 6')}<span class="zoom-count" role="status"></span>${button('next', t.nextPhoto, 'M13 4l-6 6 6 6')}
    <span class="zoom-gap"></span>
    ${button('out', t.zoomOut, 'M4 10h12')}${button('in', t.zoomIn, 'M4 10h12M10 4v12')}
  </div>`;
document.body.append(dialog);

const stage = dialog.querySelector('.zoom-stage');
const image = stage.querySelector('img');

let photos = [];
let index = 0;
let zoom = { scale: 1, x: 0, y: 0 };
const fingers = new Map();
let start = null;      // فين بدا الصبع، باش نعرفو واش ضغطة ولا سحبة
let lastTap = 0;

// ---------- الصور فالصفحة ----------

const gallery = () => document.querySelector('.gallery');

function mark(position) {
  gallery()?.querySelectorAll('.thumbs button').forEach((thumb, i) => {
    if (i === position) thumb.setAttribute('aria-current', 'true');
    else thumb.removeAttribute('aria-current');
  });
}

/** بلا حركة: المتصفح يقدر يحبس الحركة الناعمة فنص الطريق، والضغطة كتبان ما خدماتش. */
export function goToPhoto(position) {
  const track = gallery().querySelector('.track');
  const move = track.children[position].getBoundingClientRect().left - track.getBoundingClientRect().left;
  track.scrollTo({ left: track.scrollLeft + move, behavior: 'instant' });
  mark(position);
}

/** كتخدم من بعد كل رسم ديال صفحة المنتج. */
export function setUpGallery() {
  if (dialog.open) dialog.close();
  const track = gallery()?.querySelector('.track');
  if (!track) return;
  track.addEventListener('scroll', () => {
    const edge = track.getBoundingClientRect().left;
    const far = [...track.children].map((slide) => Math.abs(slide.getBoundingClientRect().left - edge));
    mark(far.indexOf(Math.min(...far)));
  }, { passive: true });
}

// ---------- التكبير ----------

function place(next, smooth = false) {
  const scale = Math.min(MAX_ZOOM, Math.max(1, next.scale));
  // الصورة ما كتخرجش من الشاشة.
  const roomX = Math.max(0, (image.offsetWidth * scale - stage.clientWidth) / 2);
  const roomY = Math.max(0, (image.offsetHeight * scale - stage.clientHeight) / 2);
  zoom = { scale, x: Math.min(roomX, Math.max(-roomX, next.x)), y: Math.min(roomY, Math.max(-roomY, next.y)) };
  image.classList.toggle('smooth', smooth);
  image.style.transform = `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})`;
  stage.classList.toggle('zoomed', scale > 1);
  dialog.querySelector('[data-zoom="out"]').disabled = scale <= 1;
  dialog.querySelector('[data-zoom="in"]').disabled = scale >= MAX_ZOOM;
}

/** كنكبرو على النقطة اللي تحت الصبع، ماشي على الوسط. */
function zoomAt(scale, clientX, clientY, smooth) {
  const box = stage.getBoundingClientRect();
  const px = clientX - box.left - box.width / 2;
  const py = clientY - box.top - box.height / 2;
  const next = Math.min(MAX_ZOOM, Math.max(1, scale));
  const ratio = next / zoom.scale;
  place({ scale: next, x: px - (px - zoom.x) * ratio, y: py - (py - zoom.y) * ratio }, smooth);
}

function zoomCenter(factor) {
  const box = stage.getBoundingClientRect();
  zoomAt(zoom.scale * factor, box.left + box.width / 2, box.top + box.height / 2, true);
}

function show(position) {
  index = (position + photos.length) % photos.length;
  image.width = photos[index].width;
  image.height = photos[index].height;
  image.src = photos[index].src;
  image.alt = photos[index].alt;
  dialog.querySelector('.zoom-count').innerHTML = rich(t.photoOf(index + 1, photos.length));
  place({ scale: 1, x: 0, y: 0 });
}

export function openZoom(position) {
  photos = [...gallery().querySelectorAll('.track img')].map((photo) => ({
    src: photo.dataset.full, alt: photo.alt, width: photo.getAttribute('width'), height: photo.getAttribute('height'),
  }));
  fingers.clear();
  dialog.showModal();
  show(position);
}

const spread = ([a, b]) => Math.hypot(a.x - b.x, a.y - b.y);
const middle = ([a, b]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

stage.addEventListener('pointerdown', (event) => {
  if (event.button) return;
  stage.setPointerCapture(event.pointerId);
  fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  start = fingers.size === 1 ? { x: event.clientX, y: event.clientY, moved: false } : null;
});

stage.addEventListener('pointermove', (event) => {
  if (!fingers.has(event.pointerId)) return;
  const before = [...fingers.values()].map((finger) => ({ ...finger }));
  fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  const now = [...fingers.values()];
  if (now.length === 2) {
    const from = middle(before);
    const to = middle(now);
    zoomAt(zoom.scale * (spread(now) / Math.max(1, spread(before))), from.x, from.y);
    place({ ...zoom, x: zoom.x + to.x - from.x, y: zoom.y + to.y - from.y });
  } else if (now.length === 1) {
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) start.moved = true;
    if (zoom.scale > 1) place({ ...zoom, x: zoom.x + now[0].x - before[0].x, y: zoom.y + now[0].y - before[0].y });
  }
});

function release(event) {
  if (!fingers.delete(event.pointerId) || !start || event.type === 'pointercancel') return;
  const dx = event.clientX - start.x;
  const dy = event.clientY - start.y;
  if (!start.moved) {
    // الفأرة: ضغطة وحدة. الصبع: جوج ضغطات متتابعين.
    const quick = event.timeStamp - lastTap < 320;
    lastTap = quick ? 0 : event.timeStamp;
    if (event.pointerType === 'mouse' || quick) zoomAt(zoom.scale > 1 ? 1 : TAP_ZOOM, event.clientX, event.clientY, true);
  } else if (zoom.scale === 1 && Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) show(index + (dx > 0 ? 1 : -1));
  start = null;
}
stage.addEventListener('pointerup', release);
stage.addEventListener('pointercancel', release);

stage.addEventListener('wheel', (event) => {
  event.preventDefault();
  zoomAt(zoom.scale * Math.exp(-event.deltaY / 400), event.clientX, event.clientY);
}, { passive: false });

const BAR = {
  prev: () => show(index - 1),
  next: () => show(index + 1),
  in: () => zoomCenter(1.6),
  out: () => zoomCenter(1 / 1.6),
  close: () => dialog.close(),
};
dialog.addEventListener('click', ({ target }) => {
  const pressed = target.closest('[data-zoom]');
  if (pressed) BAR[pressed.dataset.zoom]();
});
// الصفحة بالعربية: السهم اليسار = الصورة الموالية.
const KEYS = { ArrowLeft: 'next', ArrowRight: 'prev', '+': 'in', '=': 'in', '-': 'out' };
dialog.addEventListener('keydown', (event) => {
  if (!KEYS[event.key]) return;
  event.preventDefault();
  BAR[KEYS[event.key]]();
});
dialog.addEventListener('close', () => {
  if (!gallery()) return;
  goToPhoto(index);
  gallery().querySelectorAll('.track button')[index].focus({ preventScroll: true });
});
window.addEventListener('resize', () => dialog.open && place(zoom));

// الموجة ديال المشروبات: رسم واحد كيتعاود، باش ملي يتحرك ما يبانش فين كيسالي.

const WIDTH = 1080;   // عرض موجة وحدة كاملة

const height = (x, size) =>
  78 + size * Math.sin((2 * Math.PI * x) / WIDTH + 0.5) + size * 0.35 * Math.sin((4 * Math.PI * x) / WIDTH + 1.2);

function line(size) {
  const points = [];
  for (let x = 0; x <= WIDTH * 2; x += 18) points.push(`${x} ${height(x, size).toFixed(1)}`);
  return 'M' + points.join('L');
}

/** الرغوة ديال المشروبات الغازية. */
function foam(size) {
  const count = 80;
  const step = WIDTH / count;
  let circles = '';
  let pores = '';
  for (let i = 0; i < count * 2; i += 1) {
    const x = i * step;
    const n = ((i % count) * 37) % 17;
    const y = height(x, size);
    circles += `<circle cx="${x.toFixed(1)}" cy="${(y + (n % 5) - 2).toFixed(1)}" r="${(8 + n * 0.55).toFixed(1)}"/>`;
    if (i % 2) pores += `<circle cx="${x.toFixed(1)}" cy="${(y + 9).toFixed(1)}" r="${3 + (n % 4)}"/>`;
  }
  return `<g class="wave-foam"><g class="fill-edge">${circles}</g><g class="wave-pores">${pores}</g></g>`;
}

const BUBBLES = [[352, 132, 10], [392, 168, 5], [735, 140, 12], [700, 178, 6], [420, 198, 8], [655, 200, 5], [300, 120, 6], [790, 124, 5]];

function wave(place, size) {
  const path = line(size);
  const front = place === 'front';
  return `
    <svg class="wave wave-${place}" viewBox="0 0 ${WIDTH * 2} 620" aria-hidden="true">
      <defs><linearGradient id="wave-${place}" x1="0" y1="0" x2="0" y2="1">
        <stop class="stop-1" offset="0"/><stop class="stop-2" offset=".42"/>
      </linearGradient></defs>
      <path d="${path}V620H0z" fill="url(#wave-${place})"/>
      ${front ? `<path class="wave-line" d="${path}"/>${foam(size)}` : ''}
    </svg>`;
}

export const backWave = wave('back', 30);

export const frontWave = wave('front', 17) + `
  <svg class="bubbles" viewBox="0 0 ${WIDTH} 620" aria-hidden="true">
    ${BUBBLES.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}
  </svg>`;

// الشاليمو ديال كل كانيط: كيطلع حتى للسنة ديالها. فالهاتف السنان قراب، داكشي علاش الحامض عندو جوج رسمات.
const STRAWS = {
  cola: [['', 'M548 262C546 215 541 180 540 60']],
  citron: [
    ['wide-only', 'M540 262C524 160 350 236 336 60'],
    ['narrow-only', 'M540 262C530 180 445 215 438 60'],
  ],
};

export const straw = (id) => (STRAWS[id] ?? []).map(([className, path]) => `
  <svg class="straw ${className}" viewBox="0 0 ${WIDTH} 620" aria-hidden="true" fill="none">
    <path d="${path}" stroke="#FFF9EC" stroke-width="25"/>
    <path d="${path}" stroke="#E8261C" stroke-width="25" stroke-dasharray="19 19"/>
    <path d="${path}" stroke="#3A0208" stroke-opacity=".28" stroke-width="7" transform="translate(9 2)"/>
    <path d="${path}" stroke="#FFF" stroke-opacity=".45" stroke-width="4" transform="translate(-6 0)"/>
  </svg>`).join('');

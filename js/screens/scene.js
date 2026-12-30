// The picture at the top of the home screen: Prague and a tram that moves right as words are learned.
// The colours are CSS classes (see "Home scene" in styles.css), so it turns to night in dark mode.
import { el } from '../core/dom.js';

const WIDTH = 360;
const HEIGHT = 150;
const GROUND = 138;
const TRAM = 92; // length of the tram

const rect = (cls, x, y, w, h, r = 0) => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const shape = (cls, points) => `<polygon class="${cls}" points="${points}"/>`;

// A tower with a pointed roof.
const tower = (x, top, w, roof) =>
  rect('s-castle', x, top, w, 100 - top) + shape('s-castle', `${x - 1},${top} ${x + w / 2},${top - roof} ${x + w + 1},${top}`);

const castle = `<path class="s-hill" d="M0 104 C50 84 100 74 176 74 C250 74 300 92 360 100 V150 H0Z"/>`
  + rect('s-castle', 104, 66, 156, 20)
  + tower(160, 42, 9, 26) + tower(173, 42, 9, 26) + rect('s-castle', 180, 50, 34, 30)
  + shape('s-castle', '180,50 184,43 210,43 214,50') + tower(214, 34, 11, 24) + tower(112, 58, 7, 12) + tower(245, 58, 7, 12);

// A house front: x, width, height, colour, and how the roof ends.
function house([x, w, h, colour, roof]) {
  const y = GROUND - 8 - h;
  const top = {
    gable: shape('s-roof', `${x - 1.5},${y} ${x + w / 2},${y - 15} ${x + w + 1.5},${y}`),
    flat: rect('s-roof', x - 1.5, y - 4, w + 3, 5, 1),
    slope: shape('s-roof', `${x - 1.5},${y} ${x + 5},${y - 10} ${x + w - 5},${y - 10} ${x + w + 1.5},${y}`),
  }[roof];
  const columns = Math.floor((w - 4) / 9);
  const gap = (w - columns * 5) / (columns + 1);
  let windows = '';
  for (let row = 0; row < Math.floor((h - 6) / 13); row++) {
    for (let c = 0; c < columns; c++) {
      const lit = (x + row * 3 + c * 5) % 4 !== 0;
      windows += rect(lit ? 's-window lit' : 's-window', x + gap + c * (5 + gap), y + 6 + row * 13, 5, 7, 0.8);
    }
  }
  return rect(`s-house-${colour}`, x, y, w, h) + top + windows;
}

const houses = [
  [-6, 34, 44, 1, 'slope'], [28, 28, 54, 2, 'gable'], [56, 36, 40, 3, 'flat'], [92, 27, 50, 4, 'gable'],
  [119, 38, 36, 1, 'slope'], [157, 28, 46, 3, 'gable'], [185, 36, 38, 2, 'flat'], [221, 28, 52, 4, 'gable'],
  [249, 38, 42, 1, 'slope'], [287, 28, 54, 3, 'gable'], [315, 50, 44, 2, 'slope'],
].map(house).join('');

const street = rect('s-street', 0, GROUND - 8, WIDTH, 20) + rect('s-rail', 0, GROUND, WIDTH, 1.6)
  + `<path class="s-wire" d="M0 86 H${WIDTH}"/>`;

// The last stop, at the right end.
const stop = rect('s-pole', 349, 98, 2, 40) + rect('s-sign', 342, 92, 16, 12, 2.5) + rect('s-sign-line', 345, 97, 10, 2, 1);

const tram = `<path class="s-wire" d="M40 103 L48 95 L40 86 M34 86 H46"/>`
  + rect('s-tram-roof', 8, 102, 74, 4, 2)
  + `<path class="s-cream" d="M7 105 H84 Q90 105 91 114 L92 122 H0 L2 111 Q3 105 7 105Z"/>`
  + `<path class="s-red" d="M0 120 H92 V130 Q92 134 88 134 H4 Q0 134 0 130Z"/>`
  + [8, 34, 60].map((x) => rect('s-glass', x, 108, 13, 10, 1.5)).join('')
  + [23, 49].map((x) => rect('s-door', x, 108, 9, 24, 1.5)).join('')
  + `<path class="s-glass" d="M76 108 H84 Q87 108 88 118 H76Z"/>`
  + rect('s-light', 87, 124, 4, 4, 2)
  + [16, 27, 65, 76].map((x) => `<circle class="s-wheel" cx="${x}" cy="135" r="3.6"/>`).join('');

// fraction: how far the tram has got, from 0 to 1.
export function pragueScene(fraction) {
  const scene = el('div', { class: 'scene', 'aria-hidden': 'true' });
  const x = 8 + Math.min(Math.max(fraction, 0), 1) * (WIDTH - TRAM - 34);
  scene.innerHTML = `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}">${castle}${houses}${street}${stop}`
    + `<g transform="translate(${x.toFixed(1)} 0)"><g class="tram">${tram}</g></g></svg>`;
  return scene;
}

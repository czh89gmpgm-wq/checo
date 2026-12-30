// Pieces that several screens share.
import { el } from '../core/dom.js';
import { today } from '../core/srs.js';
import { infoButton } from './info.js';

const app = document.getElementById('app');
const BAR_COLOURS = { home: ['#a9dbf5', '#1b2f5c'], other: ['#eef3f9', '#0f1826'] }; // light and dark

// Paints a screen. The name is used as a CSS class.
export function show(name, ...content) {
  app.className = name;
  app.dataset.day = today();
  app.replaceChildren(...content.flat(Infinity).filter(Boolean));
  window.scrollTo(0, 0);
  // The iPhone status bar takes the colour of the top of the screen.
  const [light, dark] = BAR_COLOURS[name] ?? BAR_COLOURS.other;
  document.querySelectorAll('meta[name=theme-color]').forEach((meta) => {
    meta.content = meta.media.includes('dark') ? dark : light;
  });
}

export const isShowing = (name) => app.className === name;

// Whether the screen talks about today but was painted on another day.
export const isFromAnotherDay = () => ['home', 'progress-screen'].includes(app.className) && Number(app.dataset.day) !== today();

// "1 word", "3 words"
export const count = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`;

// The top of the screens that are not the home: the way back, a title and a line under it.
export const screenTop = ({ back, title, lang, text, topic }) => el('header', { class: 'top' },
  el('div', { class: 'top-row' }, el('a', { class: 'back', href: '#/' }, `‹ ${back}`), infoButton(topic)),
  el('h1', { lang }, title),
  el('p', {}, text));

// ---- Learned, learning and new

export const STATES = [['learned', 'Learned'], ['learning', 'Learning'], ['new', 'New']];
export const stateDot = (name) => el('i', { class: `dot seg-${name}`, 'aria-hidden': 'true' });

// "● 12 learned  ● 30 learning  ● 5 new"
export const stateCounts = (counts) => el('p', { class: 'state-counts' },
  STATES.map(([name, label]) => el('span', {}, stateDot(name), `${counts[name]} ${label.toLowerCase()}`)));

// One bar split into the three. counts comes from srs.js.
export const segments = (counts, total) =>
  el('div', { class: 'segments', 'aria-hidden': 'true' },
    STATES.filter(([name]) => counts[name]).map(([name]) =>
      el('span', { class: `seg seg-${name}`, style: `flex-grow: ${counts[name] / total}` })));

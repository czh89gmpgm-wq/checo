// The "i" button and the panel that explains the gender colours and the rules of every topic.
import { el, keepEndings } from '../core/dom.js';
import { GENDERS } from '../core/data.js';
import { TOPICS } from '../grammar/topics.js';

const DETAILS = {
  Ma: ['light blue', 'People and animals', 'muž, doktor, pes'],
  Mi: ['dark blue', 'Things', 'obchod, les, autobus'],
  F: ['red', 'Often ends in -a or -e', 'škola, restaurace, tramvaj'],
  N: ['green', 'Often ends in -o or -í', 'kino, auto, nádraží'],
};

export const rules = (list) => el('ul', { class: 'rules' }, list.map(([example, rule]) =>
  el('li', {}, el('strong', { lang: 'cs' }, example), el('span', {}, keepEndings(rule)))));

// topic: its rules come already open, for example those of the question on screen.
function openInfo(topic) {
  const dialog = el('dialog', { class: 'sheet', 'aria-labelledby': 'info-title', onclose: () => dialog.remove() },
    el('div', { class: 'sheet-body' },
      el('h2', { id: 'info-title' }, 'Gender colours'),
      el('ul', { class: 'genders' },
        Object.entries(DETAILS).map(([gender, [colour, rule, examples]]) =>
          el('li', {},
            el('span', { class: `swatch bg-${gender}`, 'aria-hidden': 'true' }, gender),
            el('div', {},
              el('strong', { class: `g-${gender}` }, `${GENDERS[gender]} (${colour})`),
              el('span', {}, rule),
              el('span', { lang: 'cs' }, examples))))),
      el('h2', {}, 'Rules'),
      Object.entries(TOPICS).filter(([id]) => id !== 'genders').map(([id, { label, rules: list }]) =>
        el('details', { class: 'rule-group', open: id === topic }, el('summary', {}, label), rules(list))),
      el('button', { class: 'primary', type: 'button', onclick: () => dialog.close() }, 'Got it')));
  // A tap outside the panel also closes it.
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  document.body.append(dialog);
  dialog.showModal();
  const open = dialog.querySelector('details[open]');
  if (open) open.scrollIntoView({ block: 'start' });
}

export const infoButton = (topic) =>
  el('button', { class: 'round info', type: 'button', 'aria-label': 'Help: genders and grammar rules', onclick: () => openInfo(topic) }, 'i');

// The "i" button and the panel that explains the gender colours and the past tense.
import { el } from './dom.js';
import { GENDERS } from './data.js';

const DETAILS = {
  Ma: ['light blue', 'People and animals', 'muž, doktor, pes'],
  Mi: ['dark blue', 'Things', 'obchod, les, autobus'],
  F: ['red', 'Often ends in -a or -e', 'škola, restaurace, tramvaj'],
  N: ['green', 'Often ends in -o or -í', 'kino, auto, nádraží'],
};

const PAST_RULES = [
  ['dělal, dělala, dělali', 'Swap the final -t for -l. Add -a for a woman and -i for several people.'],
  ['dělal jsem, dělal jsi, dělali jsme, dělali jste', 'Add the little word for I, you and we. He, she and they have none.'],
  ['Včera jsem dělal', 'The little word always goes second in the sentence. So does se: Včera jsem se učil.'],
  ['učil ses', 'With “you”, jsi and se join into ses.'],
];

function openInfo() {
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
      el('h2', {}, 'Past tense'),
      el('ul', { class: 'past-rules' }, PAST_RULES.map(([example, rule]) =>
        el('li', {}, el('strong', { lang: 'cs' }, example), el('span', {}, rule)))),
      el('button', { class: 'primary', type: 'button', onclick: () => dialog.close() }, 'Got it')));
  // A tap outside the panel also closes it.
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  document.body.append(dialog);
  dialog.showModal();
}

export const infoButton = () =>
  el('button', { class: 'round info', type: 'button', 'aria-label': 'Help: genders and past tense', onclick: openInfo }, 'i');

// The "i" button and the panel that explains the gender colours, the cases, the past and the future.
import { el, keepEndings } from './dom.js';
import { GENDERS } from './data.js';

const DETAILS = {
  Ma: ['light blue', 'People and animals', 'muž, doktor, pes'],
  Mi: ['dark blue', 'Things', 'obchod, les, autobus'],
  F: ['red', 'Often ends in -a or -e', 'škola, restaurace, tramvaj'],
  N: ['green', 'Often ends in -o or -í', 'kino, auto, nádraží'],
};

const CASE_RULES = [
  ['Dám si kávu. Znám doktora.', 'Accusative, for the object. Feminine words change -a to -u and -e to -i. Men and animals add -a or -e. The rest stay the same: Vidím kino.'],
  ['Jsem v kině. Jsem ve škole.', 'Locative, for where you are, after v and na. Most end in -e or -ě, many in -u (v hotelu, v parku), and soft endings in -i (v restauraci).'],
  ['v Praze, v bance, na hoře', 'In the locative h, k and r change before -e: Praha, banka, hora.'],
  ['Jdu do obchodu, do školy, do kina, do restaurace', 'Genitive, after do, z, od, u, bez, vedle and blízko. Feminine words change -a to -y, neuter words -o to -a. Things add -u or -e, men -a or -e.'],
  ['Jdu do kina. Jdu na poštu.', 'Do (genitive) for buildings and most countries. Na (accusative) for events, open places and a few others: pošta, policie, nádraží, Slovensko.'],
  ['tatínek, tatínka', 'The last -e- often drops out: pátek, do pátku.'],
];

const PAST_RULES = [
  ['dělal, dělala, dělali', 'Swap the final -t for -l. Add -a for a woman and -i for several people.'],
  ['dělal jsem, dělal jsi, dělali jsme, dělali jste', 'Add the little word for I, you and we. He, she and they have none.'],
  ['Včera jsem dělal', 'The little word always goes second in the sentence. So does se: Včera jsem se učil.'],
  ['učil ses', 'With “you”, jsi and se join into ses.'],
];

const FUTURE_RULES = [
  ['budu dělat, budeš dělat, bude dělat', 'Most verbs: budu, budeš, bude, budeme, budete, budou and the infinitive.'],
  ['budu', 'Of být, only budu. Never “budu být”.'],
  ['půjdu, pojedu, poletím', 'Jít, jet and letět have their own future.'],
  ['koupím, prodám, najdu', 'Perfective verbs (one finished action) look like the present, but mean the future. Never with budu.'],
  ['Zítra se budu učit', 'Se and si go second in the sentence.'],
];

const rules = (list) => el('ul', { class: 'past-rules' }, list.map(([example, rule]) =>
  el('li', {}, el('strong', { lang: 'cs' }, example), el('span', {}, keepEndings(rule)))));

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
      el('h2', {}, 'Cases'),
      rules(CASE_RULES),
      el('h2', {}, 'Past tense'),
      rules(PAST_RULES),
      el('h2', {}, 'Future tense'),
      rules(FUTURE_RULES),
      el('button', { class: 'primary', type: 'button', onclick: () => dialog.close() }, 'Got it')));
  // A tap outside the panel also closes it.
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  document.body.append(dialog);
  dialog.showModal();
}

export const infoButton = () =>
  el('button', { class: 'round info', type: 'button', 'aria-label': 'Help: genders, cases, past and future', onclick: openInfo }, 'i');

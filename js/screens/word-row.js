// A word in a list, for the lessons and the dictionary: the word, its translation, a dot that says whether
// it is learned, and a button to hear it. A tap opens the rest: the example and all the forms.
import { el } from '../core/dom.js';
import { asList, english, genderClass, GENDER_NAMES, PERSONS, PERSON_LABELS } from '../core/data.js';
import { stateOf } from '../core/srs.js';
import { capital, join, reflexive } from '../core/text.js';
import { CASES } from '../grammar/cases.js';
import { futureAnswers } from '../grammar/future.js';
import { pairOf } from '../grammar/pairs.js';
import { pastPerson, pastForms, littleWords } from '../grammar/past.js';
import { speakerButton } from '../practice/speaker.js';
import { state } from '../state.js';
import { stateDot } from './parts.js';

const slashed = (forms) => asList(forms).join(' / ');
const line = (label, czech) => el('p', { class: 'word-type' }, label, el('span', { lang: 'cs' }, czech));

// rows: [heading, Czech form, language of the heading]
const table = (title, rows, className = 'forms') => el('section', {},
  el('h3', {}, title),
  el('dl', { class: className }, rows.map(([heading, form, lang]) => el('div', {},
    el('dt', { lang }, heading), el('dd', { lang: 'cs' }, form)))));
const caseTable = (rows) => table('Cases', rows, 'forms case-forms');
const byPerson = (form) => PERSONS.map((p) => [PERSON_LABELS[p], form(p), 'cs']);

// With a word in front that asks for each case.
const nounCases = ({ cases, place }) => [['acc', 'vidím'], ['gen', 'bez'], ['loc', place ?? 'o'], ['dat', 'díky'], ['ins', 'před']]
  .filter(([id]) => cases[id])
  .map(([id, before]) => [CASES[id].label, `${before} ${slashed(cases[id])}`]);

// The pronouns: the short forms, and the long one after a preposition.
const pronounCases = ({ forms: { long, short } }) => Object.entries(long).map(([id, form]) => {
  const before = { gen: 'bez', dat: 'díky', acc: 'pro', loc: 'o', ins: form === 'mnou' ? 'se' : 's' }[id];
  return [CASES[id].label, [...asList(short?.[id]), `${before} ${slashed(form)}`].join(', ')];
});

const PAST_ROWS = [['jaM', 'jaF'], ['tyM', 'tyF'], ['on', 'ona'], ['my'], ['vy'], ['oni']];
const pastRows = (word) => PAST_ROWS.map((persons) => {
  const labels = [...new Set(persons.map((p) => pastPerson(p).label))].join('/');
  const forms = persons.map((p) => pastForms(word, p)[0]).join(' / ');
  return [labels, join(forms, littleWords(word, persons[0])), 'cs'];
});

const compared = (forms) => `${slashed(forms)}, nej${asList(forms)[0]}`; // větší, největší
const commandForms = (word) => ['ty', 'vy'].map((p) => slashed(asList(word.imperative[p]).map((form) => join(form, reflexive(word))))).join(', ');
const pluralForms = ({ cs, plural }) => `${plural.soft}, ${cs.slice(0, -1)}é, ${cs.slice(0, -1)}á`; // malí, malé, malá

// Everything there is to say about a word, apart from its translation. The empty lines are left out.
const details = (word) => [
  word.csAlso && line('Also: ', word.csAlso.join(', ')),
  word.example && el('p', { class: 'example' },
    el('span', { lang: 'cs' }, word.example.cs), el('span', {}, word.example.en)),
  word.comparative && line('Compared: ', compared(word.comparative)),
  word.degrees && line('Compared: ', compared(word.degrees)),
  word.plural && !word.cs.endsWith('í') && line('Plural: ', pluralForms(word)),
  word.count && line('Counting: ', `3 ${slashed(word.count.few)}, 5 ${slashed(word.count.many)}`),
  word.imperative && line('Command: ', commandForms(word)),
  word.aspect && line('Pair: ', pairOf(word).join(', ')),
  word.cases && caseTable(nounCases(word)),
  word.forms && caseTable(pronounCases(word)),
  word.present && table('Present tense', byPerson((p) => slashed(word.present[p]))),
  word.past && table('Past tense', pastRows(word)),
  word.future && table('Future tense', byPerson((p) => futureAnswers(word, p).join(' / '))),
];

// note: a line under the translation. lesson: the number of its lesson, for lists that mix them.
export function wordRow(word, { note, lesson } = {}) {
  const status = stateOf(state.progress[word.id]);
  const main = [
    el('span', { class: 'word-text' },
      el('strong', { lang: 'cs', class: genderClass(word) }, word.cs),
      el('span', {}, english(word)),
      note && el('span', { class: 'word-note' }, note)),
    el('span', { class: 'word-state' }, stateDot(status), el('span', { class: 'hidden' }, status)),
  ];
  const facts = el('p', { class: 'state-counts' },
    el('span', {}, stateDot(status), capital(status)),
    word.gender && el('span', {}, GENDER_NAMES[word.gender]),
    lesson && el('span', {}, `Lesson ${lesson}`));
  return el('li', { class: 'word word-row' },
    el('details', {},
      el('summary', { class: 'word-head' }, main),
      el('div', { class: 'word-more' }, facts, details(word))),
    speakerButton(word.cs));
}

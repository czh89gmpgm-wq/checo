// Looks up words for the dictionary, in Czech or in English. No screen code here, so it can be checked in tests.html.
import { asList } from './data.js';
import { tidy, withoutAccents } from './answers.js';

// The parts of a word that hold its other forms: školu, viděl, půjdu…
const FORMS = ['cases', 'forms', 'present', 'past', 'future', 'imperative', 'comparative', 'degrees', 'plural', 'count'];
const NOT_FORMS = ['as', 'from', 'how']; // notes for the exercises, kept in the same places

function textsIn(value) {
  if (typeof value === 'string') return [value];
  return Object.entries(value ?? {}).flatMap(([key, inner]) => (NOT_FORMS.includes(key) ? [] : textsIn(inner)));
}

// The endings of an adjective like dobrý: dobrá, dobrého…
const ENDINGS = ['á', 'é', 'ou', 'ého', 'ému', 'ém', 'ým', 'ých', 'ými'];
const adjectiveForms = ({ type, cs }) => (type === 'adjective' && cs.endsWith('ý') ? ENDINGS.map((ending) => cs.slice(0, -1) + ending) : []);

const simple = (text, lang) => withoutAccents(tidy(text, lang));

// What can be looked up in each word. It is prepared once, on the first search.
const prepared = new WeakMap();
function entryOf(word) {
  if (!prepared.has(word)) {
    prepared.set(word, {
      texts: [
        ...[word.cs, ...asList(word.csAlso)].map((text) => simple(text)),
        ...[...asList(word.en), ...asList(word.enAlso)].map((text) => simple(text, 'en')),
      ],
      forms: [...FORMS.flatMap((part) => (word[part] === 'budu' ? [] : textsIn(word[part]))), ...adjectiveForms(word)]
        .map((form) => [simple(form), form]),
    });
  }
  return prepared.get(word);
}

// How well a text answers the search, 0 being the best. Infinity: not at all.
const SAME = 0, FORM = 1, START = 2, INNER_WORD = 3, INSIDE = 4;
function fit(text, wanted) {
  if (text === wanted) return SAME;
  if (text.startsWith(wanted)) return START;
  if (text.includes(` ${wanted}`)) return INNER_WORD;
  return wanted.length > 2 && text.includes(wanted) ? INSIDE : Infinity;
}

// Returns [{ word, form }], the best first. The form is there when what matches is not the word itself: školu → škola.
export function searchWords(words, typed) {
  const inCzech = simple(typed);
  const inEnglish = simple(typed, 'en');
  if (!inCzech) return [];
  const accents = tidy(typed);
  return words.map((word, order) => {
    const { texts, forms } = entryOf(word);
    const best = Math.min(...texts.map((text) => Math.min(fit(text, inCzech), fit(text, inEnglish))));
    const same = best > FORM && (forms.find(([, form]) => tidy(form) === accents) ?? forms.find(([form]) => form === inCzech));
    // Between být and byt, the one with the accents that were typed goes first.
    return { word, form: same ? same[1] : null, rank: same ? FORM : best, asTyped: tidy(word.cs).startsWith(accents) ? 0 : 1, order };
  })
    .filter(({ rank }) => rank < Infinity)
    .sort((a, b) => a.rank - b.rank || a.asTyped - b.asTyped || a.word.cs.length - b.word.cs.length || a.order - b.order)
    .map(({ word, form }) => ({ word, form }));
}

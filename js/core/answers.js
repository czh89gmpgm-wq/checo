// Corrects typed answers. No screen code here, so it can be checked in tests.html.
import { PERSON_LABELS } from './data.js';

export const withoutAccents = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');

// Ignores capitals, extra spaces, final punctuation and notes in brackets.
export function tidy(text, lang = 'cs') {
  let result = text.normalize('NFC').toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[.,!?;:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (lang === 'en') {
    result = result
      .replace(/\bcan't\b/g, 'can not').replace(/\bcannot\b/g, 'can not').replace(/n't\b/g, ' not')
      .replace(/'m\b/g, ' am').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will')
      .replace(/\b(he|she|it|that|what|who|where|how)'s\b/g, '$1 is')
      .replace(/^(to|a|an|the) (?=.)/, '');
  }
  return result;
}

// Only the letters matter: to compare two answers without looking at the accents.
export const plain = (text) => withoutAccents(tidy(text));

// Returns { status, answer }. Status is:
//   'right'    perfect
//   'accents'  right letters, but some čárka or háček is missing or wrong
//   'wrong'    anything else
// The answer is the accepted one that the person was closest to.
export function checkAnswer(typed, accepted, lang = 'cs') {
  const given = tidy(typed, lang);
  const exact = accepted.find((a) => tidy(a, lang) === given);
  if (exact) return { status: 'right', answer: exact };
  const close = given && accepted.find((a) => withoutAccents(tidy(a, lang)) === withoutAccents(given));
  // Accents only matter in Czech: "cafe" is fine for "café" in English.
  if (close) return { status: lang === 'en' ? 'right' : 'accents', answer: close };
  return { status: 'wrong', answer: accepted[0] };
}

// In "my ____" people may also type the pronoun itself: "my děláme" counts as "děláme".
export function dropPronoun(typed, person) {
  const [first, ...rest] = tidy(typed).split(' ');
  const pronouns = PERSON_LABELS[person].split('/').concat(person === 'on' ? ['ono', 'to'] : []);
  return rest.length && pronouns.some((p) => withoutAccents(p) === withoutAccents(first)) ? rest.join(' ') : typed;
}

// Splits the answer into [letter, differs] so the screen can mark the accents that were missed.
// Only letters are compared, because spaces and punctuation do not have to match.
export function accentMarks(answer, typed) {
  const isLetter = (character) => /\p{L}/u.test(character);
  const given = [...tidy(typed)].filter(isLetter);
  let i = 0;
  return [...answer.normalize('NFC')].map((letter) => [letter, isLetter(letter) && letter.toLowerCase() !== given[i++]]);
}

const LETTER_GROUPS = ['aá', 'cč', 'dď', 'eéě', 'ií', 'nň', 'oó', 'rř', 'sš', 'tť', 'uúů', 'yý', 'zž'];

// The other versions of a letter: "e" gives é and ě, "č" gives c.
export function letterVariants(letter = '') {
  const lower = letter.toLowerCase();
  const group = lower && LETTER_GROUPS.find((g) => g.includes(lower));
  if (!group) return [];
  return [...group].filter((l) => l !== lower).map((l) => (letter === lower ? l : l.toUpperCase()));
}

// Finds out why an answer is wrong, from a list of { note, answers }. Returns the note or null.
// A mistake with "any" explains every answer that the ones before it did not.
export function explain(typed, mistakes = []) {
  if (!plain(typed)) return mistakes.find((m) => m.any)?.note ?? null;
  return mistakes.find((m) => m.any || m.answers.some((a) => plain(a) === plain(typed)))?.note ?? null;
}

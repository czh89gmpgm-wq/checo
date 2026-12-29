// The verb pairs: dělat (imperfective) and udělat (perfective). No screen code here, so it can be checked in tests.html.
//
// A verb of a pair has:
//   aspect      "impf" (dělat) or "pf" (udělat)
//   partner     the other verb
//   pairAlso    other ways to say this verb: otevírat for otvírat
//   sentences   sentences that need this verb and not the other one:
//               { before, after, en, why, cue, answers: right forms, partner: the same form of the other verb }
import { asList, PERSONS } from './data.js';
import { tidy, withoutAccents } from './answers.js';

export const WHICH = { impf: 'often, or right now', pf: 'once, finished' };

// What makes the sentence need that verb. The cue is the part of the sentence that shows it.
const WHY = {
  now: 'it is going on right now',
  repeat: 'it happens again and again',
  long: 'it tells how long it went on, not if it got finished',
  start: 'what starts or stops is something that goes on',
  budu: 'this future only goes with the “often, or right now” verb',
  within: 'it gets finished in that time',
  then: 'one thing is finished before the next one',
  done: 'it is finished and you see the result',
  once: 'it is one single action',
};
export const REASONS = Object.keys(WHY);

// Always the imperfective first, as in the book.
export const pairOf = (word) => (word.aspect === 'impf' ? [word.cs, word.partner] : [word.partner, word.cs]);

const capital = (text) => text[0].toUpperCase() + text.slice(1);
const reflexive = (word) => word.cs.match(/ (se|si)$/)?.[1];
const infinitive = (cs) => cs.replace(/ (se|si)$/, '');

export const aspectReason = (word, { why, cue }) =>
  `${cue ? `“${capital(cue)}”: ${WHY[why]}` : capital(WHY[why])}, so you need “${word.cs}”.`;

export const partnerAccepted = (word) => [word.cs, ...asList(word.pairAlso)];
export const partnerMistakes = (word) => [{ note: 'That is the verb you already have.', answers: [word.partner] }];

// A verb can also be typed with its se or si, or with the whole sentence.
const written = (word, { before, after }, form) => {
  const se = reflexive(word);
  return [form, ...(se ? [`${form} ${se}`, `${se} ${form}`] : []), `${before}${form}${after}`, `${before}${form}`, `${form}${after}`];
};

export const aspectAccepted = (word, sentence) => asList(sentence.answers).flatMap((form) => written(word, sentence, form));

const formsOf = (word) => [
  infinitive(word.cs),
  ...Object.values(word.past ?? {}).flatMap(asList),
  ...PERSONS.flatMap((p) => [...asList(word.present?.[p]), ...(word.future === 'budu' ? [] : asList(word.future?.[p]))]),
];

// partner: the word of the other verb, when it is among the words of the session.
export function aspectMistakes(word, sentence, partner) {
  const plain = (text) => withoutAccents(tidy(text));
  const accepted = aspectAccepted(word, sentence).map(plain);
  const mistake = (note, forms) => ({ note, answers: forms.flatMap((form) => written(word, sentence, form)).filter((a) => !accepted.includes(plain(a))) });
  return [
    mistake('That is the other verb of the pair.', [...asList(sentence.partner), infinitive(word.partner), ...(partner ? formsOf(partner) : [])]),
    mistake(`Right verb, but here the form is “${sentence.answers[0]}”.`, formsOf(word)),
  ];
}

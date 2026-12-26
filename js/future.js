// Builds future tense forms. No screen code here, so it can be checked in tests.html.
//
// A verb has "future", which is one of these:
//   "budu"               most verbs: budu dělat, budeš dělat...
//   { ja, ty, on... }    verbs with their own forms: být (budu), jít (půjdu) and
//                        perfective verbs, whose forms look like the present (koupím)
// The little word se or si always goes second: budu se učit, Zítra se budu učit.
import { asList, PERSONS, PERSON_LABELS } from './data.js';
import { tidy, withoutAccents } from './answers.js';

const BUDU = { ja: 'budu', ty: 'budeš', on: 'bude', my: 'budeme', vy: 'budete', oni: 'budou' };

export const FUTURE_LEADS = ['', 'Zítra', 'V sobotu', 'Příští týden', 'V létě'];
export const ownFuture = (word) => word.future !== 'budu';

const join = (...parts) => parts.filter(Boolean).join(' ');
const reflexive = (word) => word.cs.match(/ (se|si)$/)?.[1];
const infinitive = (word) => word.cs.replace(/ (se|si)$/, '');

// Puts together [verb, se, rest], with se in second place.
const sentence = (word, lead, verb, rest) =>
  (lead ? join(reflexive(word), verb, rest) : join(verb, reflexive(word), rest));

// All the variants that go after the lead: "budu dělat", or "se budu učit" after "Zítra".
export function futureAnswers(word, person, lead = '') {
  if (!ownFuture(word)) return [sentence(word, lead, BUDU[person], infinitive(word))];
  return asList(word.future[person]).map((form) => sentence(word, lead, form));
}

// The pronouns that may start the sentence.
const starts = (person) => PERSON_LABELS[person].split('/');

// Everything that counts as right: also with the pronoun first, or repeating the lead.
export function futureAccepted(word, person, lead = '') {
  const after = (start) => futureAnswers(word, person, start).map((answer) => join(start, answer));
  return [...futureAnswers(word, person, lead), ...(lead ? [lead] : starts(person)).flatMap(after)];
}

// Common mistakes, each with the explanation that is shown.
export function futureMistakes(word, person, lead = '') {
  const se = reflexive(word);
  const verb = infinitive(word);
  const budu = BUDU[person];
  const right = futureAnswers(word, person, lead)[0];
  // Forms that only differ in an accent (vyhraji, vyhrají) are not mistakes: they get the accent warning.
  const plain = (text) => withoutAccents(tidy(text));
  const accepted = futureAccepted(word, person, lead).map(plain);
  const mistakes = [];
  // Each wrong sentence is also recognised with the lead or the pronoun in front.
  const add = (note, ...answers) => mistakes.push({
    note,
    answers: answers.flatMap((a) => [a, ...(lead ? [lead] : starts(person)).map((start) => join(start, a))]).filter((a) => !accepted.includes(plain(a))),
  });
  const bothOrders = (main, rest) => [join(main, se, rest), join(se, main, rest), join(main, rest, se)];

  if (word.cs === 'být') add(`“${budu}” is enough: it already means “will be”.`, `${budu} být`);
  else if (ownFuture(word)) {
    add(`“${word.cs}” does not go with “${budu}”. It has its own future: “${right}”.`, ...bothOrders(budu, verb));
  } else {
    add(`You forgot “${budu}”.`, ...bothOrders(verb));
    if (word.present) {
      add(`After “${budu}” goes the infinitive: “${verb}”.`, ...asList(word.present[person]).flatMap((form) => bothOrders(budu, form)));
    }
  }
  if (word.present) add('That is the present tense.', ...asList(word.present[person]).flatMap((form) => bothOrders(form)));
  if (se) {
    const forms = ownFuture(word) ? asList(word.future[person]) : [`${budu} ${verb}`];
    add(`You forgot “${se}”.`, ...forms);
    add(`Right words, wrong order: “${se}” goes second in the sentence.`,
      ...(ownFuture(word) ? forms.flatMap((form) => bothOrders(form)) : bothOrders(budu, verb)));
  }
  for (const other of PERSONS.filter((p) => p !== person)) {
    add(`That is the “${PERSON_LABELS[other]}” form.`, ...futureAnswers(word, other, lead));
  }
  return mistakes;
}

// Makes the questions, one by one. No screen code here, so it can be checked in tests.html.
//
// A question always has "type" and "word". The ones answered by typing also have:
//   answerLang  'cs' or 'en'
//   accepted    every answer that counts as right
//   mistakes    the usual wrong answers, each with its explanation
//
// Types, and the extra things each one has:
//   write       type the translation                       direction
//   choice      pick 1 of 4 answers                        direction, choices
//   cards       think of the answer, then check yourself   direction
//   gender      a noun is shown, pick its gender
//   conjugate   type the present                           person
//   past, future, conditional   type the verb in that tense     person, lead (Včera…)
//   infinitive, pastInfinitive, futureInfinitive   a form is shown, type the infinitive   person, form
//   case        type a noun in the right case              frame (see cases.js)
//   comparison  type the comparative or the superlative    frame (see comparison.js)
//   baseForm    a comparative is shown, type the adjective
//   partner     one verb of a pair is shown, type the other
//   aspect      which verb of the pair goes in a sentence  frame (one of word.sentences)
//   gap         a sentence with a gap                      frame (see gaps.js)
//   listen      a word or a sentence is heard, type it     sound (see listening.js)
//   order       put the words of a sentence in order       sentence (one of word.order)
import { asList, english, PERSONS } from '../core/data.js';
import { join, reflexive } from '../core/text.js';
import { PAST_PERSONS, PAST_LEADS, pastPerson, pastAccepted, pastMistakes } from '../grammar/past.js';
import { FUTURE_LEADS, futureAccepted, futureMistakes, ownFuture } from '../grammar/future.js';
import { CONDITIONAL_LEADS, conditionalAccepted, conditionalMistakes } from '../grammar/conditional.js';
import { caseAccepted, caseMistakes } from '../grammar/cases.js';
import { comparisonAccepted, comparisonMistakes } from '../grammar/comparison.js';
import { partnerAccepted, partnerMistakes, aspectAccepted, aspectMistakes, pairOf } from '../grammar/pairs.js';
import { gapTitle, gapAccepted } from '../grammar/gaps.js';
import { gapMistakes } from '../grammar/gap-mistakes.js';

export const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ---- Words with the same answer

// Two words that answer the same question: same English and hint, or one is listed as a variant of the other.
const sameMeaning = (a, b) =>
  (asList(a.en).some((t) => asList(b.en).includes(t)) && (a.hint ?? '') === (b.hint ?? ''))
  || asList(a.csAlso).includes(b.cs) || asList(b.csAlso).includes(a.cs);

// Every typed translation that counts as right. The word itself always goes first.
function acceptedAnswers(word, direction, pool) {
  const rest = pool.filter((w) => w.id !== word.id);
  return direction === 'cs-en'
    ? [word, ...rest.filter((w) => w.cs === word.cs)].flatMap((w) => [...asList(w.en), ...asList(w.enAlso)])
    : [word, ...rest.filter((w) => sameMeaning(w, word))].flatMap((w) => [w.cs, ...asList(w.csAlso)]);
}

// Four answers: the right one and three wrong ones, of the same word type when possible.
function choicesFor(word, direction, pool) {
  const others = shuffle(pool.filter((w) => w.id !== word.id && w.cs !== word.cs && !sameMeaning(w, word)));
  others.sort((a, b) => (b.type === word.type) - (a.type === word.type));
  const chosen = [word];
  for (const other of others) {
    if (chosen.length === 4) break;
    if (chosen.every((w) => answerText(w, direction) !== answerText(other, direction))) chosen.push(other);
  }
  return shuffle(chosen);
}

// The word and any other that shares the form shown: "horší" can come from špatný and from zlý.
const withTwins = (word, pool, shares) => [word, ...pool.filter((w) => w.id !== word.id && shares(w))].map((w) => w.cs);

// ---- Each type of question

// What is typed in Czech, in most types.
const inCzech = (accepted, mistakes) => ({ answerLang: 'cs', accepted, mistakes });

// Each one gets the word and { detail, lead, pool }. The detail is what makes the question different
// from others about the same word: a person or a sentence, depending on the type.
const BUILD = {
  // Writing is mostly into Czech, which is the hard part.
  write: (word, { pool }) => {
    const direction = pick(['en-cs', 'en-cs', 'en-cs', 'cs-en']);
    return { direction, answerLang: direction === 'cs-en' ? 'en' : 'cs', accepted: acceptedAnswers(word, direction, pool) };
  },
  choice: (word, { pool }) => {
    const direction = pick(['en-cs', 'cs-en']);
    return { direction, choices: choicesFor(word, direction, pool) };
  },
  cards: () => ({ direction: pick(['en-cs', 'cs-en']) }),
  gender: () => ({}),

  conjugate: (word, { detail: person }) => ({ person, ...inCzech(asList(word.present[person])) }),
  past: (word, { detail: person, lead }) => ({ person, lead, ...inCzech(pastAccepted(word, person, lead), pastMistakes(word, person, lead)) }),
  future: (word, { detail: person, lead }) => ({ person, lead, ...inCzech(futureAccepted(word, person, lead), futureMistakes(word, person, lead)) }),
  conditional: (word, { detail: person, lead }) => ({ person, lead, ...inCzech(conditionalAccepted(word, person, lead), conditionalMistakes(word, person, lead)) }),

  infinitive: (word, { detail: person, pool }) => {
    const [form] = asList(word.present[person]);
    return { person, form, ...inCzech(withTwins(word, pool, (w) => w.present && PERSONS.some((p) => asList(w.present[p]).includes(form)))) };
  },
  pastInfinitive: (word, { detail, pool }) => {
    const person = pastPerson(detail).form; // on, ona or oni
    const [form] = asList(word.past[person]);
    const se = reflexive(word);
    return { person, form: join(form, se), ...inCzech(withTwins(word, pool, (w) => w.past && asList(w.past[person])[0] === form && (!se || reflexive(w) === se))) };
  },
  futureInfinitive: (word, { detail: person, pool }) => {
    const [form] = asList(word.future[person]);
    const se = reflexive(word);
    return { person, form: join(form, se), ...inCzech(withTwins(word, pool, (w) => w.future && ownFuture(w) && (!se || reflexive(w) === se)
      && PERSONS.some((p) => asList(w.future[p]).includes(form)))) };
  },

  case: (word, { detail: frame }) => ({ frame, ...inCzech(caseAccepted(word, frame), caseMistakes(word, frame)) }),
  comparison: (word, { detail: frame }) => ({ frame, ...inCzech(comparisonAccepted(word, frame), comparisonMistakes(word, frame)) }),
  baseForm: (word, { pool }) => {
    const [form] = asList(word.comparative);
    return inCzech(withTwins(word, pool, (w) => asList(w.comparative).includes(form)));
  },
  partner: (word) => inCzech(partnerAccepted(word), partnerMistakes(word)),
  aspect: (word, { detail: frame, pool }) => {
    const partner = pool.find((w) => w.cs === word.partner && w.aspect);
    return { frame, ...inCzech(aspectAccepted(word, frame), aspectMistakes(word, frame, partner)) };
  },
  gap: (word, { detail: frame }) => ({ frame, ...inCzech(gapAccepted(frame), gapMistakes(word, frame)) }),

  listen: (word, { detail: sound }) => ({ sound, ...inCzech([sound.cs]) }),
  order: (word, { detail: sentence }) => ({ sentence }),
};

const LEADS = { past: PAST_LEADS, future: FUTURE_LEADS, conditional: CONDITIONAL_LEADS };
const anyPerson = (type) => pick(['past', 'pastInfinitive', 'conditional'].includes(type) ? PAST_PERSONS : PERSONS);

// Without a detail or a lead, they are chosen at random. The sentences have to be given.
export function makeQuestion(type, word, pool, detail = anyPerson(type), lead = pick(LEADS[type] ?? [''])) {
  return { type, word, ...BUILD[type](word, { detail, lead, pool }) };
}

// ---- What a question says

// direction 'cs-en': the question is in Czech and the answer in English. 'en-cs': the opposite.
export const answerText = (word, direction) => (direction === 'cs-en' ? english(word) : word.cs);

// The big text of a question. The types that are not here show the Czech word.
const TEXT = {
  infinitive: (q) => q.form,
  pastInfinitive: (q) => q.form,
  futureInfinitive: (q) => q.form,
  baseForm: (q) => asList(q.word.comparative)[0],
  partner: (q) => q.word.partner,
  aspect: (q) => pairOf(q.word).join(' / '),
  gap: (q) => gapTitle(q.word, q.frame),
  listen: (q) => q.sound.cs,
  order: (q) => q.sentence.en,
};
export function questionText(q) {
  if (TEXT[q.type]) return TEXT[q.type](q);
  return q.direction === 'en-cs' ? english(q.word) : q.word.cs;
}

// What a question practises: a grammar topic, 'word' or 'listen'. Mistakes are counted by it (see srs.js).
const SKILLS = {
  write: 'word', choice: 'word', cards: 'word',
  gender: 'genders',
  infinitive: 'present', conjugate: 'present', pastInfinitive: 'past', futureInfinitive: 'future',
  baseForm: 'comparison', partner: 'pairs', aspect: 'pairs',
};
export function skillOf({ type, frame }) {
  if (type === 'case') return frame.case;
  if (type === 'gap') return frame.topic;
  return SKILLS[type] ?? type;
}

// Builds the questions of a session. No screen code here, so it can be checked in tests.html.
//
// Question types:
//   choice      pick 1 of 4 answers
//   write       type the translation
//   infinitive  a conjugated form is shown, type the infinitive
//   conjugate   an infinitive and a person are shown, type the form
//   past        an infinitive and a person are shown, type the past tense
//   pastInfinitive  a past form is shown, type the infinitive
//   future      an infinitive and a person are shown, type the future tense
//   futureInfinitive  a future form like půjdu is shown, type the infinitive
//   case        a sentence with a gap and a noun are shown, type the noun in the right case
//   gender      a noun is shown, pick its gender
//   cards       think of the answer, then check yourself
import { asList, english, PERSONS } from './data.js';
import { PAST_PERSONS, PAST_LEADS, pastPerson, pastAccepted, pastMistakes } from './past.js';
import { framesAt, unchanged, caseAccepted, caseMistakes, FIRST_CASE_LESSON } from './cases.js';
import { FUTURE_LEADS, futureAccepted, futureMistakes, ownFuture } from './future.js';

export const SESSION_SIZE = 10;

export const MODES = {
  mix: { label: 'Mix', about: 'Words and grammar' },
  words: { label: 'Words', about: 'Vocabulary' },
  grammar: { label: 'Grammar', about: 'Grammar' },
  cards: { label: 'Cards', about: 'Flip and check yourself' },
};

// What to practise inside Grammar.
export const TOPICS = {
  all: { label: 'All', about: 'All the grammar' },
  genders: { label: 'Genders', about: 'Genders' },
  cases: { label: 'Cases', about: 'Cases' },
  present: { label: 'Present', about: 'Present tense' },
  past: { label: 'Past', about: 'Past tense' },
  future: { label: 'Future', about: 'Future tense' },
};

// Modes of earlier versions, and the mode that replaces them.
export const OLD_MODES = { write: 'words', choice: 'words', verbs: 'grammar' };

// The types each word can get. A type that appears twice comes up twice as often.
const WORDS = ['write', 'write', 'choice'];
const MIX = { noun: ['write', 'write', 'choice', 'gender'], verb: ['write', 'choice', 'infinitive', 'conjugate', 'conjugate'], other: WORDS };
const PAST = ['past', 'past', 'past', 'pastInfinitive'];
const futureTypes = (word) => (ownFuture(word) ? ['future', 'future', 'future', 'futureInfinitive'] : ['future']);
const kind = (word) => (word.present ? 'verb' : word.gender ? 'noun' : 'other');

export function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const pick = (list) => list[Math.floor(Math.random() * list.length)];

// direction 'cs-en': the question is in Czech and the answer in English. 'en-cs': the opposite.
export const answerText = (word, direction) => (direction === 'cs-en' ? english(word) : word.cs);

export function questionText(q) {
  if (['infinitive', 'pastInfinitive', 'futureInfinitive'].includes(q.type)) return q.form;
  if (['conjugate', 'past', 'future', 'gender', 'case'].includes(q.type)) return q.word.cs;
  return q.direction === 'cs-en' ? q.word.cs : english(q.word);
}

// Two words that answer the same question: same English and hint, or one is listed as a variant of the other.
const sameMeaning = (a, b) =>
  (asList(a.en).some((t) => asList(b.en).includes(t)) && (a.hint ?? '') === (b.hint ?? ''))
  || asList(a.csAlso).includes(b.cs) || asList(b.csAlso).includes(a.cs);

// Four answers: the right one and three wrong ones, of the same word type when possible.
export function choicesFor(word, direction, pool) {
  const others = shuffle(pool.filter((w) => w.id !== word.id && w.cs !== word.cs && !sameMeaning(w, word)));
  others.sort((a, b) => (b.type === word.type) - (a.type === word.type));
  const chosen = [word];
  for (const other of others) {
    if (chosen.length === 4) break;
    if (chosen.every((w) => answerText(w, direction) !== answerText(other, direction))) chosen.push(other);
  }
  return shuffle(chosen);
}

// Every typed answer that counts as right. The word itself always goes first.
function acceptedAnswers(word, direction, pool) {
  const rest = pool.filter((w) => w.id !== word.id);
  return direction === 'cs-en'
    ? [word, ...rest.filter((w) => w.cs === word.cs)].flatMap((w) => [...asList(w.en), ...asList(w.enAlso)])
    : [word, ...rest.filter((w) => sameMeaning(w, word))].flatMap((w) => [w.cs, ...asList(w.csAlso)]);
}

export function makeQuestion(type, word, pool, person = pick(type.startsWith('past') ? PAST_PERSONS : PERSONS), lead = pick(type === 'future' ? FUTURE_LEADS : PAST_LEADS)) {
  if (type === 'past') {
    return { type, word, person, lead, answerLang: 'cs', accepted: pastAccepted(word, person, lead), mistakes: pastMistakes(word, person, lead) };
  }
  if (type === 'pastInfinitive') {
    const { form: key } = pastPerson(person);
    const reflexive = word.cs.match(/ (se|si)$/)?.[0] ?? '';
    const form = word.past[key] + reflexive;
    const twins = pool.filter((w) => w.id !== word.id && w.past?.[key] === word.past[key] && w.cs.endsWith(reflexive));
    return { type, word, person: key, form, answerLang: 'cs', accepted: [word, ...twins].map((w) => w.cs) };
  }
  if (type === 'future') {
    return { type, word, person, lead, answerLang: 'cs', accepted: futureAccepted(word, person, lead), mistakes: futureMistakes(word, person, lead) };
  }
  if (type === 'futureInfinitive') {
    const reflexive = word.cs.match(/ (se|si)$/)?.[0] ?? '';
    const form = asList(word.future[person])[0];
    const twins = pool.filter((w) => w.id !== word.id && w.future && ownFuture(w) && w.cs.endsWith(reflexive)
      && PERSONS.some((p) => asList(w.future[p]).includes(form)));
    return { type, word, person, form: form + reflexive, answerLang: 'cs', accepted: [word, ...twins].map((w) => w.cs) };
  }
  if (type === 'infinitive') {
    const form = asList(word.present[person])[0];
    const twins = pool.filter((w) => w.id !== word.id && w.present && PERSONS.some((p) => asList(w.present[p]).includes(form)));
    return { type, word, person, form, answerLang: 'cs', accepted: [word, ...twins].map((w) => w.cs) };
  }
  if (type === 'conjugate') {
    return { type, word, person, answerLang: 'cs', accepted: asList(word.present[person]) };
  }
  if (type === 'gender') return { type, word };
  // Here "person" is the sentence, one of framesFor(word).
  if (type === 'case') return { type, word, frame: person, answerLang: 'cs', accepted: caseAccepted(word, person), mistakes: caseMistakes(word, person) };
  // Writing is mostly into Czech, which is the hard part.
  const direction = pick(type === 'write' ? ['en-cs', 'en-cs', 'en-cs', 'cs-en'] : ['en-cs', 'cs-en']);
  const question = { type, word, direction };
  if (type === 'choice') question.choices = choicesFor(word, direction, pool);
  if (type === 'write') {
    question.answerLang = direction === 'cs-en' ? 'en' : 'cs';
    question.accepted = acceptedAnswers(word, direction, pool);
  }
  return question;
}

// The kinds of grammar a word can be asked about. "All" leaves out what has not been taught yet.
// taught: { past, future, level }, where level is the highest lesson chosen.
// cases: which case to practise when the topic is Cases (see CASE_TOPICS).
const caseFrames = (word, topic, taught, cases) => (topic === 'cases' ? framesAt(word, cases, taught.level)
  : topic === 'all' && taught.level >= FIRST_CASE_LESSON ? framesAt(word, 'all', taught.level) : []);
const grammarKinds = (word, topic, taught, cases) => [
  word.gender && ['all', 'genders'].includes(topic) && 'gender',
  word.cases && caseFrames(word, topic, taught, cases).length > 0 && 'case',
  word.present && ['all', 'present'].includes(topic) && 'present',
  word.past && (topic === 'past' || (topic === 'all' && taught.past)) && 'past',
  word.future && (topic === 'future' || (topic === 'all' && taught.future)) && 'future',
].filter(Boolean);

// The words a mode can use. Grammar needs a gender, a case or a verb tense.
export const usableWords = (words, mode, { topic = 'all', cases = 'all', past = false, future = false, level = 0 } = {}) =>
  (mode === 'grammar' ? words.filter((w) => grammarKinds(w, topic, { past, future, level }, cases).length) : words);

// In the cases some nouns stay the same (vidím kino). It is worth knowing, but at most
// three per session while there are others.
const MAX_UNCHANGED = 3;
function changingFirst(words, size, framesOf) {
  let same = 0;
  const later = [];
  const first = words.filter((w) => {
    if (!unchanged(w, framesOf(w)) || same++ < MAX_UNCHANGED) return true;
    later.push(w);
    return false;
  });
  return [...first, ...later].slice(0, size);
}

// Nouns get their gender or a case, verbs a verb form. If the words run out before the
// session is full, they come back with other forms, never repeating one.
function grammarSession(chosen, size, pool, topic, taught, cases) {
  const present = () => shuffle(['infinitive', 'conjugate'].flatMap((t) => PERSONS.map((p) => [t, p])));
  const pastForms = () => shuffle(PAST_PERSONS).map((p) => ['past', p]).concat([['pastInfinitive', pick(PAST_PERSONS)]]);
  const futureForms = (v) => shuffle(PERSONS).map((p) => ['future', p]).concat(ownFuture(v) ? [['futureInfinitive', pick(PERSONS)]] : []);
  const gender = () => [['gender']];
  const caseForms = (w) => shuffle(caseFrames(w, topic, taught, cases)).map((f) => ['case', f]);
  const forms = { gender, case: caseForms, present, past: pastForms, future: futureForms };
  const options = new Map(chosen.map((w) => [w, Object.fromEntries(grammarKinds(w, topic, taught, cases).map((k) => [k, forms[k](w)]))]));
  const left = (word) => Object.values(options.get(word)).filter((list) => list.length);
  const ask = (word) => {
    const list = pick(left(word));
    // The last one of the past and future lists can be the infinitive: one in four, at most once per verb.
    const [type, person] = ['pastInfinitive', 'futureInfinitive'].includes(list.at(-1)[0]) && list.length > 1 && Math.random() < 0.75 ? list.shift() : list.pop();
    return makeQuestion(type, word, pool, person);
  };
  const questions = chosen.map(ask);
  while (questions.length < size && chosen.some((w) => left(w).length)) {
    for (const word of shuffle(chosen)) {
      if (left(word).length && questions.length < size) questions.push(ask(word));
    }
  }
  return shuffle(questions);
}

// ordered: the words already come most needed first (see srs.js), so take them from the top.
// topic: which part of the grammar (see TOPICS). cases: which case, when the topic is Cases.
// past, future: that tense has been taught. level: the highest lesson chosen.
export function buildSession(words, mode = 'mix', { size = SESSION_SIZE, ordered = false, topic = 'all', cases = 'all', past = false, future = false, level = 0 } = {}) {
  const taught = { past, future, level };
  const usable = usableWords(words, mode, { topic, cases, ...taught });
  const sorted = ordered ? usable : shuffle(usable);
  const chosen = shuffle(mode === 'grammar' && topic === 'cases'
    ? changingFirst(sorted, size, (w) => caseFrames(w, topic, taught, cases)) : sorted.slice(0, size));
  if (mode === 'grammar') return grammarSession(chosen, size, usable, topic, taught, cases);
  return chosen.map((word) => {
    const tenses = [past && word.past && PAST, future && word.future && futureTypes(word)].filter(Boolean);
    const mixed = tenses.length && Math.random() < 0.4 ? pick(tenses) : MIX[kind(word)];
    const frames = mode === 'mix' && word.cases ? caseFrames(word, 'all', taught) : [];
    if (frames.length && Math.random() < 0.35) return makeQuestion('case', word, usable, pick(frames));
    const type = mode === 'mix' ? pick(mixed) : mode === 'words' ? pick(WORDS) : mode;
    return makeQuestion(type, word, usable);
  });
}

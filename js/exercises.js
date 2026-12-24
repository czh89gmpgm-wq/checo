// Builds the questions of a session. No screen code here, so it can be checked in tests.html.
//
// Question types:
//   choice      pick 1 of 4 answers
//   write       type the translation
//   infinitive  a conjugated form is shown, type the infinitive
//   conjugate   an infinitive and a person are shown, type the form
//   past        an infinitive and a person are shown, type the past tense
//   pastInfinitive  a past form is shown, type the infinitive
//   gender      a noun is shown, pick its gender
//   cards       think of the answer, then check yourself
import { asList, english, PERSONS } from './data.js';
import { PAST_PERSONS, PAST_LEADS, pastPerson, pastAccepted, pastMistakes } from './past.js';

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
  present: { label: 'Present', about: 'Present tense' },
  past: { label: 'Past', about: 'Past tense' },
};

// Modes of earlier versions, and the mode that replaces them.
export const OLD_MODES = { write: 'words', choice: 'words', verbs: 'grammar' };

// The types each word can get. A type that appears twice comes up twice as often.
const WORDS = ['write', 'write', 'choice'];
const MIX = { noun: ['write', 'write', 'choice', 'gender'], verb: ['write', 'choice', 'infinitive', 'conjugate', 'conjugate'], other: WORDS };
const PAST = ['past', 'past', 'past', 'pastInfinitive'];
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
  if (q.type === 'infinitive' || q.type === 'pastInfinitive') return q.form;
  if (q.type === 'conjugate' || q.type === 'past' || q.type === 'gender') return q.word.cs;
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

export function makeQuestion(type, word, pool, person = pick(type.startsWith('past') ? PAST_PERSONS : PERSONS), lead = pick(PAST_LEADS)) {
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
  if (type === 'infinitive') {
    const form = asList(word.present[person])[0];
    const twins = pool.filter((w) => w.id !== word.id && w.present && PERSONS.some((p) => asList(w.present[p]).includes(form)));
    return { type, word, person, form, answerLang: 'cs', accepted: [word, ...twins].map((w) => w.cs) };
  }
  if (type === 'conjugate') {
    return { type, word, person, answerLang: 'cs', accepted: asList(word.present[person]) };
  }
  if (type === 'gender') return { type, word };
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

// The kinds of grammar a word can be asked about. "All" leaves out the past until it has been taught.
const grammarKinds = (word, topic, past) => [
  word.gender && ['all', 'genders'].includes(topic) && 'gender',
  word.present && ['all', 'present'].includes(topic) && 'present',
  word.past && (topic === 'past' || (topic === 'all' && past)) && 'past',
].filter(Boolean);

// The words a mode can use. Grammar needs a gender or a verb tense.
export const usableWords = (words, mode, { topic = 'all', past = false } = {}) =>
  (mode === 'grammar' ? words.filter((w) => grammarKinds(w, topic, past).length) : words);

// Nouns get a gender question, verbs a verb form. If the words run out before the
// session is full, the verbs come back with other forms, never repeating one.
function grammarSession(chosen, size, pool, topic, past) {
  const verbs = chosen.filter((w) => !w.gender);
  const present = () => shuffle(['infinitive', 'conjugate'].flatMap((t) => PERSONS.map((p) => [t, p])));
  const pastForms = () => shuffle(PAST_PERSONS).map((p) => ['past', p]).concat([['pastInfinitive', pick(PAST_PERSONS)]]);
  const options = new Map(verbs.map((v) => [v, Object.fromEntries(grammarKinds(v, topic, past)
    .map((k) => [k, k === 'past' ? pastForms() : present()]))]));
  const left = (verb) => Object.values(options.get(verb)).filter((list) => list.length);
  const verbQuestion = (verb) => {
    const list = pick(left(verb));
    // The last one of the past list is the infinitive: one in four, at most once per verb.
    const [type, person] = list.at(-1)[0] === 'pastInfinitive' && list.length > 1 && Math.random() < 0.75 ? list.shift() : list.pop();
    return makeQuestion(type, verb, pool, person);
  };
  const questions = chosen.map((w) => (w.gender ? makeQuestion('gender', w, pool) : verbQuestion(w)));
  while (questions.length < size && verbs.some((v) => left(v).length)) {
    for (const verb of shuffle(verbs)) {
      if (left(verb).length && questions.length < size) questions.push(verbQuestion(verb));
    }
  }
  return shuffle(questions);
}

// ordered: the words already come most needed first (see srs.js), so take them from the top.
// topic: which part of the grammar (see TOPICS). past: the past tense has been taught.
export function buildSession(words, mode = 'mix', { size = SESSION_SIZE, ordered = false, topic = 'all', past = false } = {}) {
  const usable = usableWords(words, mode, { topic, past });
  const chosen = shuffle((ordered ? usable : shuffle(usable)).slice(0, size));
  if (mode === 'grammar') return grammarSession(chosen, size, usable, topic, past);
  return chosen.map((word) => {
    const type = mode === 'mix' ? pick(past && word.past && Math.random() < 0.4 ? PAST : MIX[kind(word)]) : mode === 'words' ? pick(WORDS) : mode;
    return makeQuestion(type, word, usable);
  });
}

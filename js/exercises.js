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
//   conditional a verb and a person are shown, type the conditional
//   comparison  a sentence with a gap and an adjective are shown, type the comparative or the superlative
//   partner     one verb of a pair like dělat, udělat is shown, type the other
//   aspect      a pair and a sentence with a gap are shown, type the right verb of the two in the right form
//   gap         a sentence with a gap and a word like já are shown, type its right form (see gaps.js)
//   baseForm    a comparative like lepší is shown, type the adjective
//   gender      a noun is shown, pick its gender
//   cards       think of the answer, then check yourself
import { asList, english, PERSONS } from './data.js';
import { PAST_PERSONS, PAST_LEADS, pastPerson, pastAccepted, pastMistakes } from './past.js';
import { CASES, framesAt, unchanged, caseAccepted, caseMistakes } from './cases.js';
import { CONDITIONAL_LEADS, conditionalAccepted, conditionalMistakes } from './conditional.js';
import { comparisonFrames, comparisonAccepted, comparisonMistakes } from './comparison.js';
import { partnerAccepted, partnerMistakes, aspectAccepted, aspectMistakes, pairOf } from './pairs.js';
import { GAP_TOPICS, gapsOf, gapTitle, gapAccepted, gapMistakes } from './gaps.js';
import { TOPICS } from './topics.js';
import { FUTURE_LEADS, futureAccepted, futureMistakes, ownFuture } from './future.js';

export const SESSION_SIZE = 10;

export const MODES = {
  mix: { label: 'Mix', about: 'Words and grammar' },
  words: { label: 'Words', about: 'Vocabulary' },
  grammar: { label: 'Grammar', about: 'Grammar' },
  cards: { label: 'Cards', about: 'Flip and check yourself' },
};

// Modes of earlier versions, and the mode that replaces them.
export const OLD_MODES = { write: 'words', choice: 'words', verbs: 'grammar' };

// The types each word can get. A type that appears twice comes up twice as often.
const WORDS = ['write', 'write', 'choice'];
const MIX = { noun: ['write', 'write', 'choice', 'gender'], verb: ['write', 'choice', 'infinitive', 'conjugate', 'conjugate'], other: WORDS };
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
  if (q.type === 'partner') return q.word.partner;
  if (q.type === 'aspect') return pairOf(q.word).join(' / ');
  if (q.type === 'gap') return gapTitle(q.word, q.frame);
  if (q.type === 'baseForm') return asList(q.word.comparative)[0];
  if (['conjugate', 'past', 'future', 'conditional', 'comparison', 'gender', 'case'].includes(q.type)) return q.word.cs;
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

const LEADS = { past: PAST_LEADS, future: FUTURE_LEADS, conditional: CONDITIONAL_LEADS };

export function makeQuestion(type, word, pool, person = pick(['past', 'pastInfinitive', 'conditional'].includes(type) ? PAST_PERSONS : PERSONS), lead = pick(LEADS[type] ?? [''])) {
  if (type === 'past') {
    return { type, word, person, lead, answerLang: 'cs', accepted: pastAccepted(word, person, lead), mistakes: pastMistakes(word, person, lead) };
  }
  if (type === 'pastInfinitive') {
    const { form: key } = pastPerson(person);
    const reflexive = word.cs.match(/ (se|si)$/)?.[0] ?? '';
    const form = asList(word.past[key])[0] + reflexive;
    const twins = pool.filter((w) => w.id !== word.id && w.past && asList(w.past[key])[0] === asList(word.past[key])[0] && w.cs.endsWith(reflexive));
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
  if (type === 'conditional') {
    return { type, word, person, lead, answerLang: 'cs', accepted: conditionalAccepted(word, person, lead), mistakes: conditionalMistakes(word, person, lead) };
  }
  if (type === 'baseForm') {
    const [form] = asList(word.comparative);
    const twins = pool.filter((w) => w.id !== word.id && asList(w.comparative).includes(form)); // horší: špatný, zlý
    return { type, word, answerLang: 'cs', accepted: [word, ...twins].map((w) => w.cs) };
  }
  if (type === 'partner') {
    return { type, word, answerLang: 'cs', accepted: partnerAccepted(word), mistakes: partnerMistakes(word) };
  }
  // Here "person" is the sentence, one of word.sentences.
  if (type === 'aspect') {
    const partner = pool.find((w) => w.cs === word.partner && w.aspect);
    return { type, word, frame: person, answerLang: 'cs', accepted: aspectAccepted(word, person), mistakes: aspectMistakes(word, person, partner) };
  }
  // And here one of gapsOf(word).
  if (type === 'gap') return { type, word, frame: person, answerLang: 'cs', accepted: gapAccepted(person), mistakes: gapMistakes(word, person) };
  if (type === 'infinitive') {
    const form = asList(word.present[person])[0];
    const twins = pool.filter((w) => w.id !== word.id && w.present && PERSONS.some((p) => asList(w.present[p]).includes(form)));
    return { type, word, person, form, answerLang: 'cs', accepted: [word, ...twins].map((w) => w.cs) };
  }
  if (type === 'conjugate') {
    return { type, word, person, answerLang: 'cs', accepted: asList(word.present[person]) };
  }
  if (type === 'gender') return { type, word };
  // Here "person" is the sentence, one of comparisonFrames(word) or framesFor(word).
  if (type === 'comparison') return { type, word, frame: person, answerLang: 'cs', accepted: comparisonAccepted(word, person), mistakes: comparisonMistakes(word, person) };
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

// The questions a word can get in each topic, as [type, person or sentence], in random order.
// Those that ask for the first form of the word go last in the list and come up less.
const REVERSE = ['pastInfinitive', 'futureInfinitive', 'baseForm'];
// Some verbs are only said of women (vdát se) or of men (oženit se).
const ONLY = { women: ['jaF', 'tyF', 'ona'], men: PAST_PERSONS.filter((p) => !['jaF', 'tyF', 'ona'].includes(p)) };
const pastPersons = (w) => shuffle(ONLY[w.only] ?? PAST_PERSONS);
const FORMS = {
  genders: (w) => (w.gender ? [['gender']] : []),
  present: (w) => (w.present ? shuffle(['infinitive', 'conjugate'].flatMap((t) => PERSONS.map((p) => [t, p]))) : []),
  past: (w) => (w.past ? [...pastPersons(w).map((p) => ['past', p]), ['pastInfinitive', pastPersons(w)[0]]] : []),
  future: (w) => (w.future ? [...shuffle(PERSONS).map((p) => ['future', p]), ...(ownFuture(w) ? [['futureInfinitive', pick(PERSONS)]] : [])] : []),
  conditional: (w) => (w.past ? pastPersons(w).map((p) => ['conditional', p]) : []),
  pairs: (w) => (w.aspect ? shuffle([['partner'], ...w.sentences.map((s) => ['aspect', s])]) : []),
  comparison: (w) => (w.comparative ? [...shuffle(comparisonFrames(w)).map((f) => ['comparison', f]), ['baseForm']] : []),
};
for (const id of Object.keys(CASES)) FORMS[id] = (w, level) => shuffle(framesAt(w, id, level)).map((f) => ['case', f]);
for (const id of GAP_TOPICS) FORMS[id] = (w) => shuffle(gapsOf(w).filter((g) => g.topic === id)).map((g) => ['gap', g]);

// topics: the ones to practise. Without them, all that the book has taught by the lesson "level".
const wanted = ({ topics = null, level = 1 }) => (topics ? topics.filter((id) => TOPICS[id]) : Object.keys(TOPICS).filter((id) => TOPICS[id].lesson <= level));
// With chosen topics every sentence is fine, even with older lessons.
const limit = ({ topics = null, level = 1 }) => (topics ? Infinity : level);
const has = (word, id, options) => FORMS[id](word, limit(options)).length > 0;

// The words a mode can use. Grammar needs something to ask about.
export const usableWords = (words, mode, options = {}) => {
  if (mode !== 'grammar') return words;
  const ids = wanted(options);
  return words.filter((w) => ids.some((id) => has(w, id, options)));
};

// In the cases some nouns stay the same (vidím kino). It is worth knowing, but at most
// three per session while there are others.
const MAX_UNCHANGED = 3;

// One question per word. With chosen topics they take turns, so each gets its share. If the words
// run out before the session is full, they come back with other forms, never repeating one.
// options.own: the words of the chosen lessons. The others came along only for the topics in options.teaches.
function grammarSession(words, size, pool, options) {
  const ids = wanted(options);
  const extra = (word) => options.own && !options.own.has(word);
  const lists = new Map();
  const listsOf = (word) => {
    if (!lists.has(word)) lists.set(word, Object.fromEntries(ids.map((id) => [id, extra(word) && !options.teaches.includes(id) ? [] : FORMS[id](word, limit(options))])));
    return lists.get(word);
  };
  const left = (word) => ids.filter((id) => listsOf(word)[id].length);
  const ask = (word, id) => {
    const list = listsOf(word)[id];
    const [type, person] = REVERSE.includes(list.at(-1)[0]) && list.length > 1 && Math.random() < 0.75 ? list.shift() : list.pop();
    return makeQuestion(type, word, pool, person);
  };

  const questions = [];
  const used = new Set();
  const add = (word, id) => { used.add(word); questions.push(ask(word, id)); };
  if (options.topics) {
    const queues = shuffle(ids).map((id) => ({ id, waiting: words.filter((w) => has(w, id, options)), later: [] }));
    let same = 0;
    const next = ({ id, waiting, later }) => {
      while (waiting.length) {
        const word = waiting.shift();
        if (used.has(word)) continue;
        if (!CASES[id] || !unchanged(word, framesAt(word, id)) || same++ < MAX_UNCHANGED) return word;
        later.push(word);
      }
      return later.find((word) => !used.has(word));
    };
    for (let busy = true; busy && questions.length < size;) {
      busy = false;
      for (const queue of queues) {
        const word = questions.length < size && next(queue);
        if (word) { add(word, queue.id); busy = true; }
      }
    }
  } else words.slice(0, size).forEach((word) => add(word, pick(left(word))));

  while (questions.length < size && [...used].some((w) => left(w).length)) {
    for (const word of shuffle([...used])) {
      if (left(word).length && questions.length < size) add(word, pick(left(word)));
    }
  }
  return shuffle(questions);
}

// How often the mix asks for the grammar of a word instead of the word itself.
const GRAMMAR_IN_MIX = 0.4;

// ordered: the words already come most needed first (see srs.js), so take them from the top.
// options: { topics, level }, see "wanted" above.
export function buildSession(words, mode = 'mix', { size = SESSION_SIZE, ordered = false, ...options } = {}) {
  const usable = usableWords(words, mode, options);
  const sorted = ordered ? usable : shuffle(usable);
  if (mode === 'grammar') return grammarSession(sorted, size, usable, options);
  // The genders and the present are already part of the mix.
  const ids = mode === 'mix' ? wanted(options).filter((id) => !['genders', 'present'].includes(id)) : [];
  return shuffle(sorted.slice(0, size)).map((word) => {
    const forms = ids.map((id) => FORMS[id](word, limit(options))).filter((list) => list.length);
    if (forms.length && Math.random() < GRAMMAR_IN_MIX) {
      const [type, person] = pick(pick(forms));
      return makeQuestion(type, word, usable, person);
    }
    const type = mode === 'mix' ? pick(MIX[kind(word)]) : mode === 'words' ? pick(WORDS) : mode;
    return makeQuestion(type, word, usable);
  });
}

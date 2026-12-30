// Chooses the questions of a session. No screen code here, so it can be checked in tests.html.
import { PERSONS } from '../core/data.js';
import { TOPICS } from '../grammar/topics.js';
import { PAST_PERSONS } from '../grammar/past.js';
import { ownFuture } from '../grammar/future.js';
import { CASES, framesAt, unchanged } from '../grammar/cases.js';
import { comparisonFrames } from '../grammar/comparison.js';
import { GAP_TOPICS, gapsOf } from '../grammar/gaps.js';
import { sentencesOf, alone } from './listening.js';
import { makeQuestion, pick, shuffle } from './questions.js';

const SESSION_SIZE = 10;

export const MODES = {
  mix: { label: 'Mix', about: 'Words and grammar' },
  words: { label: 'Words', about: 'Vocabulary' },
  grammar: { label: 'Grammar', about: 'Grammar' },
  listen: { label: 'Listening', about: 'Write what you hear' },
  sentences: { label: 'Sentences', about: 'Put the words in order' },
  cards: { label: 'Cards', about: 'Flip and check yourself' },
};
// Modes of earlier versions, and the mode that replaces them.
export const OLD_MODES = { write: 'words', choice: 'words', verbs: 'grammar' };

// ---- Vocabulary: the types each word can get. One that appears twice comes up twice as often.
const WORD_TYPES = ['write', 'write', 'choice'];
const MIX_TYPES = {
  noun: ['write', 'write', 'choice', 'gender'],
  verb: ['write', 'choice', 'infinitive', 'conjugate', 'conjugate'],
  other: WORD_TYPES,
};
const kind = (word) => (word.present ? 'verb' : word.gender ? 'noun' : 'other');

// ---- Grammar: what can be asked about a word in each topic

// Some verbs are only said of women (vdát se) or of men (oženit se).
const WOMEN = ['jaF', 'tyF', 'ona'];
const ONLY = { women: WOMEN, men: PAST_PERSONS.filter((p) => !WOMEN.includes(p)) };
const pastPersons = (word) => shuffle(ONLY[word.only] ?? PAST_PERSONS);

// For each topic, the questions of a word as [type, detail] (see questions.js), in random order.
// Those that ask for the first form of the word go last in the list and come up less.
const REVERSE = ['pastInfinitive', 'futureInfinitive', 'baseForm'];
const FORMS = {
  genders: (w) => (w.gender ? [['gender']] : []),
  present: (w) => (w.present ? shuffle(['infinitive', 'conjugate'].flatMap((type) => PERSONS.map((p) => [type, p]))) : []),
  past: (w) => (w.past ? [...pastPersons(w).map((p) => ['past', p]), ['pastInfinitive', pastPersons(w)[0]]] : []),
  future: (w) => (w.future ? [...shuffle(PERSONS).map((p) => ['future', p]), ...(ownFuture(w) ? [['futureInfinitive', pick(PERSONS)]] : [])] : []),
  conditional: (w) => (w.past ? pastPersons(w).map((p) => ['conditional', p]) : []),
  pairs: (w) => (w.aspect ? shuffle([['partner'], ...w.sentences.map((s) => ['aspect', s])]) : []),
  // Every sentence belongs to a lesson. options.lessons: the numbers of the chosen ones.
  order: (w, level, { lessons } = {}) => shuffle(w.order ?? []).filter((s) => !lessons || lessons.has(s.lesson)).map((s) => ['order', s]),
  comparison: (w) => (w.comparative ? [...shuffle(comparisonFrames(w)).map((f) => ['comparison', f]), ['baseForm']] : []),
};
for (const id of Object.keys(CASES)) FORMS[id] = (w, level) => shuffle(framesAt(w, id, level)).map((f) => ['case', f]);
for (const id of GAP_TOPICS) FORMS[id] = (w) => shuffle(gapsOf(w).filter((g) => g.topic === id)).map((g) => ['gap', g]);

// ---- What to ask. The options are:
//   topics   the grammar topics to practise. Without them, all that the book has taught by "level"
//   level    the number of the highest lesson chosen
//   lessons  the numbers of the chosen lessons
//   own      the words of the chosen lessons. The others came along only for the topics in "teaches"
//   teaches  the topics that the chosen lessons teach

const topicsFor = ({ topics = null, level = 1 }) => (topics
  ? topics.filter((id) => TOPICS[id])
  : Object.keys(TOPICS).filter((id) => TOPICS[id].lesson <= level));

// With chosen topics every sentence is fine, even with older lessons.
const formsOf = (word, id, options) => FORMS[id](word, options.topics ? Infinity : options.level ?? 1, options);
const canAsk = (word, id, options) => formsOf(word, id, options).length > 0;

// The words a mode can use. Grammar needs something to ask about.
export function usableWords(words, mode, options = {}) {
  if (mode === 'sentences') return words.filter((w) => canAsk(w, 'order', options));
  if (mode !== 'grammar') return words;
  const ids = topicsFor(options);
  return words.filter((w) => ids.some((id) => canAsk(w, id, options)));
}

// ---- Sessions

// options: those above, and
//   ordered  the words already come most needed first (see srs.js), so take them from the top
//   pool     where the other answers to choose from come from, if not from the same words
export function buildSession(words, mode = 'mix', { size = SESSION_SIZE, ordered = false, pool = null, ...options } = {}) {
  const usable = usableWords(words, mode, options);
  const sorted = ordered ? usable : shuffle(usable);
  const others = pool ?? usable;
  if (mode === 'grammar') return grammarSession(sorted, size, others, options);
  if (mode === 'sentences') return grammarSession(sorted, size, others, { ...options, topics: ['order'] });

  const chosen = shuffle(sorted.slice(0, size));
  if (mode === 'listen') return chosen.map((word) => makeQuestion('listen', word, others, soundFor(word, options.level)));
  if (mode === 'mix') return chosen.map((word) => mixQuestion(word, others, options));
  return chosen.map((word) => makeQuestion(mode === 'words' ? pick(WORD_TYPES) : mode, word, others));
}

// The mix asks the word itself or, some times, its grammar.
const GRAMMAR_IN_MIX = 0.4;
function mixQuestion(word, pool, options) {
  const forms = topicsFor(options)
    .filter((id) => !['genders', 'present'].includes(id)) // these are already in MIX_TYPES
    .map((id) => formsOf(word, id, options))
    .filter((list) => list.length);
  if (forms.length && Math.random() < GRAMMAR_IN_MIX) {
    const [type, detail] = pick(pick(forms));
    return makeQuestion(type, word, pool, detail);
  }
  return makeQuestion(pick(MIX_TYPES[kind(word)]), word, pool);
}

// Half the times the word alone, and half in a sentence if it has any.
function soundFor(word, level) {
  const sentences = sentencesOf(word, level);
  return sentences.length && Math.random() < 0.5 ? pick(sentences) : alone(word);
}

// A session with only the mistakes: each word comes back with what went wrong. See mistakesOf in srs.js.
export function mistakesSession(mistakes, pool, size = SESSION_SIZE) {
  return shuffle(mistakes.slice(0, size)).map(({ word, skill }) => {
    if (skill === 'listen') return makeQuestion('listen', word, pool, soundFor(word));
    const [type, detail] = FORMS[skill]?.(word, Infinity)[0] ?? ['write'];
    return makeQuestion(type, word, pool, detail);
  });
}

// One question per word. If the words run out before the session is full, they come back with
// other forms, never repeating one.
function grammarSession(words, size, pool, options) {
  const ids = topicsFor(options);
  const questions = [];
  const used = new Set();

  // What is left to ask about each word: { topic: [[type, detail], …] }
  const pending = new Map();
  const pendingOf = (word) => {
    if (!pending.has(word)) {
      const cameAlong = options.own && !options.own.has(word);
      const allowed = (id) => !cameAlong || id === 'order' || options.teaches.includes(id);
      pending.set(word, Object.fromEntries(ids.map((id) => [id, allowed(id) ? formsOf(word, id, options) : []])));
    }
    return pending.get(word);
  };
  const topicsLeft = (word) => ids.filter((id) => pendingOf(word)[id].length);

  const add = (word, id) => {
    const list = pendingOf(word)[id];
    const lastIsReverse = REVERSE.includes(list.at(-1)[0]) && list.length > 1;
    const [type, detail] = lastIsReverse && Math.random() < 0.75 ? list.shift() : list.pop();
    used.add(word);
    questions.push(makeQuestion(type, word, pool, detail));
  };

  if (options.topics) {
    for (const [word, id] of takingTurns(words, ids, size, options)) add(word, id);
  } else {
    for (const word of words.slice(0, size)) add(word, pick(topicsLeft(word)));
  }

  while (questions.length < size && [...used].some((word) => topicsLeft(word).length)) {
    for (const word of shuffle([...used])) {
      if (topicsLeft(word).length && questions.length < size) add(word, pick(topicsLeft(word)));
    }
  }
  return shuffle(questions);
}

// In the cases some nouns stay the same (vidím kino). It is worth knowing, but at most
// three per session while there are others.
const MAX_UNCHANGED = 3;

// The chosen topics take turns, so each gets its share. Gives [word, topic], never the same word twice.
function takingTurns(words, ids, size, options) {
  const turns = [];
  const used = new Set();
  let unchangedSoFar = 0;
  const queues = shuffle(ids).map((id) => ({ id, waiting: words.filter((w) => canAsk(w, id, options)), later: [] }));

  const nextWord = ({ id, waiting, later }) => {
    while (waiting.length) {
      const word = waiting.shift();
      if (used.has(word)) continue;
      if (!CASES[id] || !unchanged(word, framesAt(word, id)) || unchangedSoFar++ < MAX_UNCHANGED) return word;
      later.push(word);
    }
    return later.find((word) => !used.has(word));
  };

  let found = true;
  while (found && turns.length < size) {
    found = false;
    for (const queue of queues) {
      const word = turns.length < size && nextWord(queue);
      if (!word) continue;
      used.add(word);
      turns.push([word, queue.id]);
      found = true;
    }
  }
  return turns;
}

// Spaced repetition: decides which words come up and when.
//
// Every practised word sits in a box from 1 to 6. A word never practised has no box ("new").
//   Right answer: one box up, and the word waits longer before it comes back.
//   Wrong answer: back to box 1, so it comes back in the very next session.
// Mistakes are also counted by skill (the word itself, its dative, listening…), to practise only those.
// Each one needs a right answer of the same skill to go away.
// A word is "learned" from box 4 on: right three times, on different days.
// No screen code here, so it can be checked in tests.html.

// Days a word waits in each box before it is due again. Index = box.
export const WAIT_DAYS = [0, 0, 1, 3, 7, 14, 30];
export const TOP_BOX = WAIT_DAYS.length - 1;
export const LEARNED_BOX = 4;
const MAX_MISSES = 3;

// Today as a whole number of days, counted in local time, so a new day starts at midnight.
export const today = (now = new Date()) => Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);

// Returns the progress with one more answer recorded. The original object is not changed.
export function record(progress, wordId, ok, day = today(), skill = 'word') {
  const old = progress[wordId];
  const miss = { ...old?.miss };
  miss[skill] = Math.max(0, Math.min((miss[skill] ?? 0) + (ok ? -1 : 1), MAX_MISSES));
  if (!miss[skill]) delete miss[skill];
  let box;
  if (!ok) box = 1;
  else if (!old) box = 2; // known from the start
  else if (old.due <= day) box = Math.min(old.box + 1, TOP_BOX);
  else box = old.box; // right again before its time: it stays, so cramming does not count
  return { ...progress, [wordId]: { box, due: day + WAIT_DAYS[box], last: day, ...(Object.keys(miss).length ? { miss } : {}) } };
}

// The mistakes still to fix, as { word, skill, times }, the most repeated first.
// Copies from before the skills were counted only have the box: 1 is a mistake with the word.
export function mistakesOf(words, progress, random = Math.random) {
  return words.flatMap((word) => {
    const entry = progress[word.id];
    const miss = entry?.miss ?? (entry?.box === 1 ? { word: 1 } : {});
    return Object.entries(miss).map(([skill, times]) => ({ word, skill, times, tie: random() }));
  }).sort((a, b) => b.times - a.times || a.tie - b.tie);
}

export function stateOf(entry) {
  if (!entry) return 'new';
  return entry.box >= LEARNED_BOX ? 'learned' : 'learning';
}

export const isDue = (entry, day = today()) => Boolean(entry) && entry.due <= day;

// Counts for a list of words: learned, learning, new, and how many are due for review.
export function counts(words, progress, day = today()) {
  const result = { learned: 0, learning: 0, new: 0, due: 0 };
  for (const word of words) {
    const entry = progress[word.id];
    result[stateOf(entry)]++;
    if (isDue(entry, day)) result.due++;
  }
  return result;
}

// How far along a list of words is, from 0 to 1. Words on their way to being learned count in part.
export const journey = (words, progress) => (words.length
  ? words.reduce((sum, w) => sum + Math.min(progress[w.id]?.box ?? 0, LEARNED_BOX), 0) / (words.length * LEARNED_BOX)
  : 0);

// The words in the order a session should use them:
//   1. due for review, weakest first (missed words are in box 1, so they lead)
//   2. new words
//   3. the rest, the ones due soonest first
// Words that tie are shuffled, so sessions do not repeat themselves.
export function byPriority(words, progress, day = today(), random = Math.random) {
  const keyed = words.map((word) => {
    const entry = progress[word.id];
    const key = !entry ? [1, 0] : isDue(entry, day) ? [0, entry.box] : [2, entry.due];
    return { word, key, tie: random() };
  });
  keyed.sort((a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1] || a.tie - b.tie);
  return keyed.map((k) => k.word);
}

// Keeps only well-formed entries, for data read from storage or from a backup file.
export function cleanProgress(progress) {
  const clean = {};
  if (!progress || typeof progress !== 'object' || Array.isArray(progress)) return clean;
  for (const [id, entry] of Object.entries(progress)) {
    const { box, due, last } = entry ?? {};
    if (Number.isInteger(box) && box >= 1 && box <= TOP_BOX && Number.isInteger(due)) {
      clean[id] = { box, due, last: Number.isInteger(last) ? last : due - WAIT_DAYS[box] };
      const miss = Object.entries(entry.miss && typeof entry.miss === 'object' ? entry.miss : {})
        .filter(([skill, times]) => /^[a-z]+$/i.test(skill) && Number.isInteger(times) && times >= 1 && times <= MAX_MISSES);
      if (miss.length) clean[id].miss = Object.fromEntries(miss);
    }
  }
  return clean;
}

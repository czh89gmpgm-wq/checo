// Loads the lessons from the data/ folder and checks them for mistakes.
import { capital } from './text.js';

export const PERSONS = ['ja', 'ty', 'on', 'my', 'vy', 'oni'];
export const PERSON_LABELS = { ja: 'já', ty: 'ty', on: 'on/ona', my: 'my', vy: 'vy', oni: 'oni' };
export const GENDERS = {
  Ma: 'masculine animate',
  Mi: 'masculine inanimate',
  F: 'feminine',
  N: 'neuter',
};

// The same with a capital: "Masculine animate".
export const GENDER_NAMES = Object.fromEntries(Object.entries(GENDERS).map(([gender, name]) => [gender, capital(name)]));
// The CSS class that gives a word the colour of its gender.
export const genderClass = (word) => (word.gender ? `g-${word.gender}` : null);

export const TYPES = ['noun', 'plural noun', 'verb', 'adjective', 'adverb', 'pronoun', 'phrase', 'number'];

// A value can be one text or a list of accepted variants. Always returns a list.
export const asList = (value) => (Array.isArray(value) ? value : value ? [value] : []);

// The translation as shown on screen, for example "teacher (woman)".
export const english = (word) => asList(word.en).join(', ') + (word.hint ? ` (${word.hint})` : '');

async function getJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`);
  return response.json();
}

export async function loadLessons() {
  const index = await getJson('data/index.json');
  return Promise.all(
    index.lessons.map(async (info) => {
      const { words } = await getJson(`data/${info.file}`);
      return { ...info, words };
    }),
  );
}

// Returns a list of problems found in the lessons. Empty list = all good.
export function checkLessons(lessons) {
  const problems = [];
  const seen = new Set();
  for (const lesson of lessons) {
    for (const word of lesson.words) {
      const name = `${lesson.id} / ${word.id ?? word.cs ?? '?'}`;
      if (!word.id) problems.push(`${name}: missing "id"`);
      if (seen.has(word.id)) problems.push(`${name}: repeated "id"`);
      seen.add(word.id);
      if (!word.cs) problems.push(`${name}: missing "cs"`);
      if (!asList(word.en).length) problems.push(`${name}: missing "en"`);
      if (!TYPES.includes(word.type)) problems.push(`${name}: wrong or missing "type"`);
      if (word.type === 'noun' && !GENDERS[word.gender]) problems.push(`${name}: wrong or missing "gender"`);
      if (word.present) {
        for (const person of PERSONS) {
          if (!asList(word.present[person]).length) problems.push(`${name}: missing "present.${person}"`);
        }
      }
      if (word.past && !(word.past.on && word.past.ona && word.past.oni)) problems.push(`${name}: incomplete "past"`);
      if (word.future && word.future !== 'budu' && !PERSONS.every((p) => asList(word.future[p]).length)) problems.push(`${name}: incomplete "future"`);
      if (word.cases && !(word.gender && asList(word.cases.acc).length && asList(word.cases.gen).length)) problems.push(`${name}: incomplete "cases"`);
      if (word.place && !(asList(word.cases?.loc).length && ['v', 've', 'na'].includes(word.place))) problems.push(`${name}: wrong "place"`);
      if (word.comparative && !(word.type === 'adjective' && asList(word.comparative).every((form) => form.endsWith('í')))) problems.push(`${name}: wrong "comparative"`);
      if (word.aspect && !(['impf', 'pf'].includes(word.aspect) && word.partner && word.sentences?.length && word.sentences.every((s) => s.before && s.en && s.why && asList(s.answers).length && asList(s.partner).length))) problems.push(`${name}: incomplete "aspect"`);
      if (word.gaps && !word.gaps.every((g) => g.topic && (g.before || g.after) && g.en && g.why && asList(g.answers).length)) problems.push(`${name}: incomplete "gaps"`);
      if (word.imperative && !(asList(word.imperative.ty).length && asList(word.imperative.vy).length && word.imperative.from && word.imperative.how)) problems.push(`${name}: incomplete "imperative"`);
      for (const s of word.order ?? []) if (!s.cs || !s.en || !Number.isInteger(s.lesson)) problems.push(`${name}: wrong "order"`);
      if (word.plural && !(word.type === 'adjective' && word.plural.soft?.endsWith('í') && asList(word.plural.as).length)) problems.push(`${name}: wrong "plural"`);
      if (word.count && !(asList(word.count.few).length && asList(word.count.many).length && word.count.as)) problems.push(`${name}: incomplete "count"`);
      if (word.example && !(word.example.cs && word.example.en)) problems.push(`${name}: incomplete "example"`);
    }
  }
  return problems;
}

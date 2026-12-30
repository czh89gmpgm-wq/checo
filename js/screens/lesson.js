// The word list of one lesson.
import { el } from '../core/dom.js';
import { counts } from '../core/srs.js';
import { state } from '../state.js';
import { show, screenTop, stateCounts } from './parts.js';
import { wordRow } from './word-row.js';

// The words are grouped by type, in this order (the same types as in data.js).
const TYPE_TITLES = [
  ['noun', 'Nouns'], ['plural noun', 'Nouns used in the plural'], ['verb', 'Verbs'], ['adjective', 'Adjectives'],
  ['adverb', 'Adverbs'], ['pronoun', 'Pronouns'], ['phrase', 'Phrases'], ['number', 'Numbers'],
];

export function lessonScreen(lesson) {
  const groups = TYPE_TITLES
    .map(([type, title]) => [title, lesson.words.filter((w) => w.type === type)])
    .filter(([, words]) => words.length);
  show('lesson-detail',
    screenTop({ back: 'Lessons', title: lesson.title.cs, lang: 'cs', text: `Lesson ${lesson.number}. ${lesson.title.en}` }),
    stateCounts(counts(lesson.words, state.progress)),
    el('p', { class: 'small' }, 'Tap a word to see an example and its forms.'),
    groups.map(([title, words]) => el('section', { class: 'word-group' },
      el('h2', { class: 'list-title' }, title, el('span', {}, ` ${words.length}`)),
      el('ul', { class: 'words' }, words.map((word) => wordRow(word))))));
}

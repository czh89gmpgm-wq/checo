// The dictionary: looks up a word in all the lessons, in Czech or in English.
import { el } from '../core/dom.js';
import { searchWords } from '../core/search.js';
import { state, everyWord } from '../state.js';
import { show, count, screenTop } from './parts.js';
import { wordRow } from './word-row.js';

const MOST = 50; // words shown at once

export function dictionaryScreen() {
  const words = everyWord();
  const lessonOf = new Map(state.lessons.flatMap((lesson) => lesson.words.map((word) => [word, lesson.number])));
  const found = el('p', { class: 'small found', role: 'status' });
  const list = el('ul', { class: 'words' });

  const row = ({ word, form }) => wordRow(word, { note: form && `${form} is a form of this word`, lesson: lessonOf.get(word) });
  const search = () => {
    const results = searchWords(words, input.value);
    list.replaceChildren(...results.slice(0, MOST).map(row));
    if (!input.value.trim()) found.textContent = 'Accents do not matter, and any form will do: skolu finds škola. Tap a word to see everything about it.';
    else if (!results.length) found.textContent = 'Not in the lessons. Try with fewer letters.';
    else found.textContent = results.length > MOST ? `The first ${MOST} of ${results.length} words` : count(results.length, 'word');
  };

  const input = el('input', {
    class: 'answer-box search-box', type: 'search', 'aria-label': 'Czech or English word', placeholder: 'Czech or English',
    autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'search', oninput: search,
  });
  // The search key of the iPhone hides the keyboard, to see the whole list.
  const form = el('form', { class: 'search', onsubmit: (event) => { event.preventDefault(); input.blur(); } }, input);

  show('dictionary',
    screenTop({ back: 'Lessons', title: 'Dictionary', text: `${words.length} words from all the lessons` }),
    form, found, list);
  search();
  input.focus();
}

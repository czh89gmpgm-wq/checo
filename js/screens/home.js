// The home screen: what concerns every lesson at the top, the lessons or the grammar topics to choose
// from, and a bar at the bottom with the type of exercise and the Start button.
import { el } from '../core/dom.js';
import { counts, journey } from '../core/srs.js';
import { TOPICS } from '../grammar/topics.js';
import { MODES } from '../exercises/build-session.js';
import {
  state, everyWord, dueWords, mistakes, sessionWords, chosenNumbers, currentLesson,
  setView, setMode, setAllWords, clearLessons, setTopics, chooseLesson, chooseTopic,
} from '../state.js';
import { infoButton } from './info.js';
import { show, count, segments } from './parts.js';
import { pragueScene } from './scene.js';
import { streakLine } from './streak-card.js';

// goTo(address) changes the screen at once.
export function homeScreen(goTo) {
  const list = el('div', { class: 'home-list' });
  const bar = el('div', { class: 'bar' });
  const tabs = el('div', { class: 'tabs', role: 'group', 'aria-label': 'What to practise' },
    [['lessons', 'By lesson'], ['topics', 'By topic']].map(([view, label]) =>
      el('button', { class: 'tab', type: 'button', 'data-view': view, onclick: () => { setView(view); paintChoices(); } }, label)));

  const summary = el('p', { class: 'bar-summary', 'aria-live': 'polite' });
  const start = el('button', { class: 'primary', type: 'button', onclick: () => goTo('#/practice') }, 'Start');
  const paintSummary = () => {
    const words = sessionWords();
    summary.textContent = summaryText(words);
    start.disabled = !words.length;
  };

  // Only the list and the bar change with the tabs, so the screen stays where it is.
  function paintChoices() {
    const byTopic = state.view === 'topics';
    for (const tab of tabs.children) tab.setAttribute('aria-pressed', String(tab.dataset.view === state.view));
    list.replaceChildren(...(byTopic ? topicList(paintSummary, paintChoices) : lessonList(paintSummary, paintChoices)));
    bar.replaceChildren(summary, el('div', { class: 'bar-row' }, byTopic ? wordPicker(paintSummary) : modePicker(paintSummary), start));
    paintSummary();
  }

  paintChoices();
  show('home', hero(), shortcuts(goTo), tabs, list, bar);
}

// ---- The top

function greeting(hour = new Date().getHours()) {
  if (hour >= 5 && hour < 10) return 'Dobré ráno!';
  return hour >= 10 && hour < 18 ? 'Dobrý den!' : 'Dobrý večer!';
}

function hero() {
  const isNew = !Object.keys(state.progress).length; // nothing practised yet
  return el('header', { class: 'hero' },
    el('div', { class: 'top-row' }, el('h1', { lang: 'cs' }, greeting()), infoButton()),
    isNew && el('p', { class: 'task' }, 'Choose a lesson and press Start.'),
    pragueScene(journey(everyWord(), state.progress)),
    el('a', { class: 'hero-foot', href: '#/progress' },
      isNew ? el('span', {}, 'The tram moves as you learn') : streakLine(),
      el('strong', {}, 'Progress ›')));
}

// What concerns every lesson: the words due today, the mistakes and the dictionary.
function shortcuts(goTo) {
  const due = dueWords().length;
  const wrong = mistakes().length;
  const shortcut = (address, title, text, className = '') => el('button', {
    class: `shortcut ${className}`, type: 'button', onclick: () => goTo(address),
  }, el('strong', {}, title), el('span', {}, text));
  return el('nav', { class: 'shortcuts', 'aria-label': 'All lessons' },
    due > 0 && shortcut('#/review', 'Review', `${due} today`, 'review'),
    wrong > 0 && shortcut('#/mistakes', 'Mistakes', `${wrong} to fix`),
    shortcut('#/words', 'Dictionary', count(everyWord().length, 'word')));
}

// ---- The lists

// A card to tick. left: what goes before the text (the number of the lesson).
const card = ({ id, className, checked, onPick, left, text, foot }) => el('li', { id, class: className },
  el('label', { class: 'lesson-pick' },
    el('input', { type: 'checkbox', checked, onchange: (event) => onPick(event.target.checked) }),
    left,
    el('span', { class: 'lesson-text' }, text),
    el('span', { class: 'tick', 'aria-hidden': 'true' })),
  el('div', { class: 'lesson-foot' }, foot));

const textButton = (text, onclick) => el('button', { class: 'text-button', type: 'button', onclick }, text);

const cardLink = (href, text, label) => el('a', { class: 'lesson-words', href, 'aria-label': label }, text);

// The cards under their headings. The heading of each one is its "group".
// buttons: what goes next to the first heading.
function grouped(items, group, title, toCard, buttons = []) {
  const names = [...new Set(items.map(group))];
  return names.map((name, i) => el('section', { class: 'line' },
    el('div', { class: 'line-head' }, el('h2', {}, title(name)), i === 0 && buttons),
    el('ul', { class: 'lessons' }, items.filter((item) => group(item) === name).map(toCard))));
}

// repaint: paints the list again, for when everything changes at once.
function lessonList(onChange, repaint) {
  const clear = textButton('Clear', () => { clearLessons(); repaint(); });
  const paintClear = () => { clear.hidden = !state.selected.size; };
  paintClear();
  const current = currentLesson();
  const jump = textButton(`Lesson ${current.number} ↓`, () => {
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(current.id).scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
  });

  const lessonCard = ({ id, number, title, words }) => {
    const c = counts(words, state.progress);
    return card({
      id,
      className: 'lesson',
      checked: state.selected.has(id),
      onPick: (on) => { chooseLesson(id, on); paintClear(); onChange(); },
      left: el('span', { class: 'lesson-number', 'aria-hidden': 'true' }, String(number)),
      text: [el('strong', { lang: 'cs' }, title.cs), el('span', {}, title.en)],
      foot: [
        segments(c, words.length),
        el('span', {}, `${c.learned} of ${words.length}`, el('span', { class: 'hidden' }, ' learned')),
        cardLink(`#/lesson/${id}`, 'Words ›', `See the words of lesson ${number}`),
      ],
    });
  };
  return grouped(state.lessons, (l) => l.level, (level) => `Level ${level}`, lessonCard, [current.number > 2 && jump, clear]);
}

function topicList(onChange, repaint) {
  const all = textButton('', () => { setTopics(state.topics.size ? [] : Object.keys(TOPICS)); repaint(); });
  const paintAll = () => { all.textContent = state.topics.size ? 'Clear' : 'Choose all'; };
  paintAll();

  const topicCard = ([id, { label, lesson, example: [czech, english] }]) => card({
    className: 'lesson topic',
    checked: state.topics.has(id),
    onPick: (on) => { chooseTopic(id, on); paintAll(); onChange(); },
    text: [el('strong', {}, label), el('span', { class: 'topic-example', lang: 'cs' }, czech), el('span', {}, english)],
    foot: [el('span', {}, `From lesson ${lesson}`), cardLink(`#/topic/${id}`, 'See rules', `See the rules: ${label}`)],
  });
  return grouped(Object.entries(TOPICS), ([, topic]) => topic.group, (name) => name, topicCard, [all]);
}

// ---- The bar

// A list that opens with a tap, with its name on top. choices: { id: name }
const picker = ({ title, choices, current, onPick }) => el('label', { class: 'picker' },
  el('span', {}, title),
  el('select', { onchange: (event) => onPick(event.target.value) },
    Object.entries(choices).map(([id, name]) => el('option', { value: id, selected: id === current }, name))));

const modePicker = (onChange) => picker({
  title: 'Exercise',
  choices: Object.fromEntries(Object.entries(MODES).map(([id, { label }]) => [id, label])),
  current: state.mode,
  onPick: (mode) => { setMode(mode); onChange(); },
});
const wordPicker = (onChange) => picker({
  title: 'Words from',
  choices: { all: 'All lessons', chosen: `Chosen (${state.selected.size})` },
  current: state.allWords ? 'all' : 'chosen',
  onPick: (id) => { setAllWords(id === 'all'); onChange(); },
});

// What the next session is about: "Vocabulary, 120 words, 8 to review".
function summaryText(words) {
  const byTopic = state.view === 'topics';
  if (!words.length) {
    if (byTopic && !state.topics.size) return 'Choose at least one topic';
    return state.selected.size ? 'Nothing for this in these lessons yet' : 'Choose at least one lesson';
  }
  if (!byTopic && state.mode === 'sentences') {
    const numbers = chosenNumbers();
    const sentences = words.flatMap((w) => w.order).filter((s) => numbers.has(s.lesson));
    return `${MODES.sentences.about}, ${count(sentences.length, 'sentence')}`;
  }
  const names = [...state.topics].map((id) => TOPICS[id].label);
  const topics = names.length > 2 ? count(names.length, 'topic') : names.join(' and ');
  const { due } = counts(words, state.progress);
  return `${byTopic ? topics : MODES[state.mode].about}, ${count(words.length, 'word')}${due ? `, ${due} to review` : ''}`;
}

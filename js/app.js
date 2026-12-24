// Screens and navigation. The address after # decides which screen is shown:
//   #/                 home, lesson picker
//   #/lesson/<id>      word list of one lesson
//   #/practice         a practice session
//   #/progress         progress and backup
import { el } from './dom.js';
import { load, save, replaceAll, backup, readBackup } from './storage.js';
import { loadLessons, asList, english, PERSONS, PERSON_LABELS, GENDERS } from './data.js';
import { MODES, OLD_MODES, TOPICS, usableWords, buildSession } from './exercises.js';
import { pastPerson, littleWords } from './past.js';
import { startPractice } from './practice.js';
import { infoButton } from './info.js';
import { pragueScene } from './scene.js';
import { stopSpeaking } from './speech.js';
import { record, counts, journey, byPriority, cleanProgress, today, LEARNED_BOX } from './srs.js';

const app = document.getElementById('app');
let lessons = [];
let selected = new Set();
let mode = 'mix';
let topic = 'all'; // part of the grammar, see TOPICS
let progress = {}; // per word id: { box, due, last }, see srs.js

const count = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`;

// The book teaches the past tense in lesson 6. Until a lesson from there on is chosen,
// it only comes up if you ask for it (Grammar, Past).
const PAST_LESSON = 6;
const options = () => ({ topic, past: lessons.some((l) => selected.has(l.id) && l.number >= PAST_LESSON) });
const selectedWords = () => usableWords(lessons.filter((l) => selected.has(l.id)).flatMap((l) => l.words), mode, options());

// Paints a screen. The name is used as a CSS class.
function show(name, ...content) {
  app.className = name;
  app.replaceChildren(...content.flat().filter(Boolean));
  window.scrollTo(0, 0);
  // The iPhone status bar takes the colour of the top of the screen.
  const [light, dark] = name === 'home' ? ['#a9dbf5', '#1b2f5c'] : ['#eef3f9', '#0f1826'];
  document.querySelectorAll('meta[name=theme-color]').forEach((meta) => {
    meta.content = meta.media.includes('dark') ? dark : light;
  });
}

// Changes the screen at once, so the iPhone keyboard is allowed to open on the first question.
function startSession() {
  history.pushState(null, '', '#/practice');
  route();
}

function homeScreen() {
  const summary = el('p', { class: 'bar-summary', 'aria-live': 'polite' });
  const start = el('button', { class: 'primary', type: 'button', onclick: startSession }, 'Start');

  const refresh = () => {
    const words = selectedWords();
    const total = words.length;
    const { due } = counts(words, progress);
    summary.textContent = total
      ? `${mode === 'grammar' ? TOPICS[topic].about : MODES[mode].about}, ${count(total, 'word')}${due ? `, ${due} to review` : ''}`
      : selected.size ? 'Nothing for this mode in these lessons yet' : 'Choose at least one lesson';
    start.disabled = !total;
    topicPicker.hidden = mode !== 'grammar';
  };

  const toggle = (id, on) => {
    if (on) selected.add(id);
    else selected.delete(id);
    save({ selectedLessons: [...selected] });
    refresh();
  };

  // Each lesson is a stop on the line.
  const card = (lesson) => {
    const c = counts(lesson.words, progress);
    return el('li', { class: 'lesson' },
      el('label', { class: 'lesson-pick' },
        el('input', {
          type: 'checkbox',
          checked: selected.has(lesson.id),
          onchange: (event) => toggle(lesson.id, event.target.checked),
        }),
        el('span', { class: 'lesson-number', 'aria-hidden': 'true' }, String(lesson.number)),
        el('span', { class: 'lesson-text' },
          el('strong', { lang: 'cs' }, lesson.title.cs),
          el('span', {}, lesson.title.en)),
        el('span', { class: 'tick', 'aria-hidden': 'true' })),
      el('div', { class: 'lesson-foot' },
        segments(c, lesson.words.length),
        el('span', {}, `${c.learned} of ${lesson.words.length} learned`),
        el('a', { class: 'lesson-words', href: `#/lesson/${lesson.id}`, 'aria-label': `See the words of lesson ${lesson.number}` }, 'See words')));
  };

  const levels = [...new Set(lessons.map((l) => l.level))];

  // A row of buttons where one is chosen.
  const picker = (name, title, choices, current, choose) => el('fieldset', { class: `modes ${name}s` },
    el('legend', { class: 'hidden' }, title),
    Object.entries(choices).map(([id, { label }]) =>
      el('label', {},
        el('input', {
          type: 'radio', name, value: id, checked: id === current,
          onchange: () => { choose(id); refresh(); },
        }),
        el('span', {}, label))));
  const modePicker = picker('mode', 'Type of exercise', MODES, mode, (id) => { mode = id; save({ mode }); });
  const topicPicker = picker('topic', 'Part of the grammar', TOPICS, topic, (id) => { topic = id; save({ topic }); });

  refresh();
  show('home',
    hero(),
    levels.map((level) => el('section', { class: 'line' },
      el('h2', {}, `Level ${level}`),
      el('ul', { class: 'lessons' }, lessons.filter((l) => l.level === level).map(card)))),
    el('div', { class: 'bar' }, summary, topicPicker, modePicker, start),
  );
}

// The top of the home screen: a greeting, what there is to do today, and the tram.
function hero() {
  const words = lessons.flatMap((l) => l.words);
  const c = counts(words, progress);
  const hour = new Date().getHours();
  const greeting = hour >= 5 && hour < 10 ? 'Dobré ráno!' : hour >= 10 && hour < 18 ? 'Dobrý den!' : 'Dobrý večer!';
  const task = c.due ? `${count(c.due, 'word')} to review today`
    : c.new === words.length ? 'Your first words are waiting'
    : c.new ? 'All reviewed. Time for some new words' : 'All reviewed for today';
  return el('header', { class: 'hero' },
    el('div', { class: 'top-row' }, el('p', { class: 'brand', lang: 'cs' }, 'Čeština'), infoButton()),
    el('h1', { lang: 'cs' }, greeting),
    el('p', { class: 'task' }, task),
    pragueScene(journey(words, progress)),
    el('a', { class: 'hero-foot', href: '#/progress' },
      el('span', {}, c.new === words.length ? 'The tram moves as you learn' : `${c.learned} learned, ${c.learning} on the way`),
      el('strong', {}, 'Progress ›')));
}

const STATES = [
  ['learned', 'Learned'],
  ['learning', 'Learning'],
  ['new', 'New'],
];

// One bar split into learned, learning and new.
const segments = (c, total) =>
  el('div', { class: 'segments', 'aria-hidden': 'true' },
    STATES.filter(([key]) => c[key]).map(([key]) =>
      el('span', { class: `seg seg-${key}`, style: `flex-grow: ${c[key] / total}` })));

// The same bar with the numbers written under it.
function stateBar(c, total) {
  return el('div', { class: 'state-bar' },
    segments(c, total),
    el('p', { class: 'state-counts' },
      STATES.map(([key, label]) => el('span', {}, el('i', { class: `dot seg-${key}`, 'aria-hidden': 'true' }), `${c[key]} ${label.toLowerCase()}`))));
}

function backupSection() {
  const message = el('p', { class: 'small backup-message', role: 'status' });
  const picker = el('input', {
    type: 'file', accept: '.json,application/json', class: 'hidden', tabindex: '-1', 'aria-hidden': 'true',
    onchange: async () => {
      const file = picker.files[0];
      picker.value = '';
      if (!file) return;
      try {
        const { saved, data } = readBackup(await file.text());
        const words = Object.keys(cleanProgress(data.progress)).length;
        const date = saved ? new Date(saved).toLocaleDateString() : 'an unknown date';
        if (!confirm(`Replace the progress on this device with the copy from ${date} (${count(words, 'word')} practised)?`)) return;
        if (!replaceAll({ ...data, progress: cleanProgress(data.progress) })) throw new Error('The copy could not be saved on this device.');
        applySaved();
        progressScreen();
        document.querySelector('.backup-message').textContent = 'Copy restored.';
      } catch (error) {
        message.textContent = error.message;
      }
    },
  });

  const saveCopy = async () => {
    const name = `czech-progress-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([JSON.stringify(backup(), null, 1)], name, { type: 'application/json' });
    message.textContent = '';
    // On the iPhone the share sheet lets you choose: Save to Files, AirDrop, Mail…
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(file);
    el('a', { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    message.textContent = `Saved as ${name}, in your Downloads.`;
  };

  return el('section', { class: 'backup' },
    el('h2', { class: 'list-title' }, 'Backup'),
    el('p', { class: 'small' }, 'Your progress is kept only on this device. Save a copy now and then, so you can restore it if Safari\'s data is cleared or you change phone.'),
    el('div', { class: 'pair' },
      el('button', { class: 'secondary', type: 'button', onclick: saveCopy }, 'Save a copy'),
      el('button', { class: 'secondary', type: 'button', onclick: () => picker.click() }, 'Restore')),
    picker, message);
}

function progressScreen() {
  const all = lessons.flatMap((l) => l.words);
  const total = counts(all, progress);
  const days = new Set(Object.values(progress).map((e) => e.last));
  const lastDay = Math.max(...days);
  const last = !days.size ? 'Not practised yet'
    : lastDay === today() ? 'Last practised today'
    : lastDay === today() - 1 ? 'Last practised yesterday'
    : `Last practised ${today() - lastDay} days ago`;

  show('progress-screen',
    el('header', { class: 'top' },
      el('div', { class: 'top-row' }, el('a', { class: 'back', href: '#/' }, '‹ Lessons'), infoButton()),
      el('h1', {}, 'Progress'),
      el('p', {}, last)),
    el('div', { class: 'tiles' },
      STATES.map(([key, label]) => el('div', { class: 'tile' },
        el('strong', {}, String(total[key])),
        el('span', {}, el('i', { class: `dot seg-${key}`, 'aria-hidden': 'true' }), label)))),
    el('p', { class: 'small due-line' }, total.due
      ? `${count(total.due, 'word')} to review today. Start a session and they come first.`
      : 'Nothing to review today.'),
    el('h2', { class: 'list-title' }, 'By lesson'),
    el('ul', { class: 'words' }, lessons.map((lesson) =>
      el('li', { class: 'word' },
        el('div', { class: 'word-main' },
          el('strong', { lang: 'cs' }, `${lesson.number}. ${lesson.title.cs}`),
          el('span', {}, count(lesson.words.length, 'word'))),
        stateBar(counts(lesson.words, progress), lesson.words.length)))),
    el('p', { class: 'small how' },
      `A word is learned when you get it right on ${LEARNED_BOX - 1} different days. A mistake sends it back, and it comes up more often until you know it.`),
    backupSection(),
  );
}

function wordRow(word) {
  return el('li', { class: 'word' },
    el('div', { class: 'word-main' },
      el('strong', { lang: 'cs', class: word.gender ? `g-${word.gender}` : null }, word.cs),
      el('span', {}, english(word))),
    (word.gender || word.csAlso) && el('p', { class: 'word-type' }, [word.gender && GENDERS[word.gender], word.csAlso && `also ${word.csAlso.join(', ')}`].filter(Boolean).join(', ')),
    word.example && el('p', { class: 'example' },
      el('span', { lang: 'cs' }, word.example.cs), el('span', {}, word.example.en)),
    word.present && el('details', {},
      el('summary', {}, 'Present tense'),
      el('dl', { class: 'forms' },
        PERSONS.map((p) => el('div', {},
          el('dt', { lang: 'cs' }, PERSON_LABELS[p]),
          el('dd', { lang: 'cs' }, asList(word.present[p]).join(' / ')))))),
    word.past && el('details', {},
      el('summary', {}, 'Past tense'),
      el('dl', { class: 'forms' },
        [['jaM', 'jaF'], ['tyM', 'tyF'], ['on', 'ona'], ['my'], ['vy'], ['oni']].map((persons) => el('div', {},
          el('dt', { lang: 'cs' }, [...new Set(persons.map((p) => pastPerson(p).label))].join('/')),
          el('dd', { lang: 'cs' }, `${persons.map((p) => word.past[pastPerson(p).form]).join(' / ')} ${littleWords(word, persons[0])}`.trim()))))));
}

// The word list is grouped by type, in this order (the same types as in data.js).
const TYPE_TITLES = [
  ['noun', 'Nouns'], ['plural noun', 'Nouns used in the plural'], ['verb', 'Verbs'], ['adjective', 'Adjectives'],
  ['adverb', 'Adverbs'], ['pronoun', 'Pronouns'], ['phrase', 'Phrases'], ['number', 'Numbers'],
];

function lessonScreen(lesson) {
  show('lesson-detail',
    el('header', { class: 'top' },
      el('div', { class: 'top-row' }, el('a', { class: 'back', href: '#/' }, '‹ Lessons'), infoButton()),
      el('h1', { lang: 'cs' }, lesson.title.cs),
      el('p', {}, `Lesson ${lesson.number}. ${lesson.title.en}`)),
    TYPE_TITLES.filter(([type]) => lesson.words.some((w) => w.type === type)).map(([type, title]) => {
      const words = lesson.words.filter((w) => w.type === type);
      return el('section', { class: 'word-group' },
        el('h2', { class: 'list-title' }, title, el('span', {}, ` ${words.length}`)),
        el('ul', { class: 'words' }, words.map(wordRow)));
    }),
  );
}

function practiceScreen() {
  const words = selectedWords();
  if (!words.length) {
    location.replace('#/');
    return;
  }
  startPractice({
    questions: buildSession(byPriority(words, progress), mode, { ordered: true, ...options() }),
    show,
    onAnswer: (question, ok) => {
      progress = record(progress, question.word.id, ok);
      save({ progress });
    },
    onExit: () => { location.hash = '#/'; },
    onAgain: practiceScreen,
  });
}

function route() {
  stopSpeaking();
  document.querySelector('dialog')?.close();
  const id = location.hash.match(/^#\/lesson\/(.+)$/)?.[1];
  const lesson = lessons.find((l) => l.id === id);
  if (location.hash === '#/practice') practiceScreen();
  else if (location.hash === '#/progress') progressScreen();
  else if (lesson) lessonScreen(lesson);
  else homeScreen();
}

// Reads what this device has saved: chosen lessons, mode and progress.
function applySaved() {
  const { selectedLessons: saved, mode: savedMode, topic: savedTopic, progress: savedProgress } = load();
  topic = Object.hasOwn(TOPICS, savedTopic ?? '') ? savedTopic : 'all';
  const newer = OLD_MODES[savedMode] ?? savedMode;
  mode = Object.hasOwn(MODES, newer ?? '') ? newer : 'mix';
  const known = (Array.isArray(saved) ? saved : []).filter((id) => lessons.some((l) => l.id === id));
  // First visit: preselect the first lesson so there is something ready to practise.
  selected = new Set(Array.isArray(saved) ? known : lessons.slice(0, 1).map((l) => l.id));
  progress = cleanProgress(savedProgress);
}

async function init() {
  try {
    lessons = await loadLessons();
  } catch (error) {
    console.error(error);
    show('error', el('p', { class: 'message' }, 'The lessons could not be loaded. Check your connection and try again.'),
      el('button', { class: 'primary', type: 'button', onclick: () => location.reload() }, 'Try again'));
    return;
  }
  applySaved();
  window.addEventListener('hashchange', route);
  route();
}

// Offline copy (see sw.js). On this Mac, while building, it is off so changes show at once;
// open http://localhost:8123/?offline to try it here.
function setUpOffline() {
  if (!('serviceWorker' in navigator)) return;
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  if (!local || new URLSearchParams(location.search).has('offline')) {
    navigator.serviceWorker.register('sw.js').catch((error) => console.warn('No offline copy:', error));
  } else {
    navigator.serviceWorker.getRegistrations().then((list) => list.forEach((r) => r.unregister()));
  }
}

setUpOffline();
init();

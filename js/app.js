// Screens and navigation. The address after # decides which screen is shown:
//   #/                 home, to choose lessons or grammar topics
//   #/lesson/<id>      word list of one lesson
//   #/topic/<id>       the rules of one grammar topic
//   #/practice         a practice session
//   #/progress         progress and backup
import { el } from './dom.js';
import { load, save, replaceAll, backup, readBackup } from './storage.js';
import { loadLessons, asList, english, PERSONS, PERSON_LABELS, GENDERS } from './data.js';
import { MODES, OLD_MODES, usableWords, buildSession } from './exercises.js';
import { pairOf } from './pairs.js';
import { TOPICS } from './topics.js';
import { pastPerson, pastForms, littleWords } from './past.js';
import { futureAnswers } from './future.js';
import { CASES } from './cases.js';
import { startPractice } from './practice.js';
import { infoButton, rules } from './info.js';
import { pragueScene } from './scene.js';
import { stopSpeaking } from './speech.js';
import { record, counts, journey, byPriority, cleanProgress, today, LEARNED_BOX } from './srs.js';
import { streakOn, weekOf, cleanDays, MILESTONES, FREE_DAY_EVERY, MAX_FREE_DAYS } from './streak.js';

const app = document.getElementById('app');
let lessons = [];
let selected = new Set();
let mode = 'mix';
let view = 'lessons'; // the side of the home screen: 'lessons' or 'topics'
let topics = new Set(); // the chosen grammar topics, see topics.js
let allWords = true; // topics take the words of every lesson, or only of the chosen ones
let progress = {}; // per word id: { box, due, last }, see srs.js
let practiceDays = []; // days with a finished session, see streak.js
let shownDay = 0; // the day the screen was painted, see refreshOnNewDay

const count = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`;

// What the next session is about. By lesson, the mix and the grammar only ask what the book has taught
// by the highest lesson chosen. By topic, only the chosen topics, with every sentence.
const level = () => Math.max(0, ...lessons.filter((l) => selected.has(l.id)).map((l) => l.number));
// Some words of early lessons have a grammar that comes later (já, mě). It is asked with the lesson that teaches it.
const teaches = (id) => (view === 'topics' ? topics.has(id) : lessons.some((l) => selected.has(l.id) && l.number === TOPICS[id].lesson));
const plan = () => (view === 'topics' ? { mode: 'grammar', options: { topics: [...topics] } } : { mode, options: {
  level: level(),
  own: new Set(lessons.flatMap((l) => (selected.has(l.id) ? l.words : []))),
  teaches: Object.keys(TOPICS).filter(teaches),
} });
function sessionWords() {
  const all = view === 'topics' && allWords;
  const { mode: kind, options } = plan();
  const early = (word) => kind === 'grammar' && word.gaps?.some((gap) => teaches(gap.topic));
  return usableWords(lessons.flatMap((l) => (all || selected.has(l.id) ? l.words : l.words.filter(early))), kind, options);
}

// Paints a screen. The name is used as a CSS class.
function show(name, ...content) {
  app.className = name;
  shownDay = today();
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
    const words = sessionWords();
    const total = words.length;
    const { due } = counts(words, progress);
    const byTopic = view === 'topics';
    const about = !byTopic ? MODES[mode].about : topics.size > 2 ? count(topics.size, 'topic') : [...topics].map((id) => TOPICS[id].label).join(' and ');
    summary.textContent = total ? `${about}, ${count(total, 'word')}${due ? `, ${due} to review` : ''}`
      : byTopic && !topics.size ? 'Choose at least one topic'
      : !selected.size ? 'Choose at least one lesson'
      : 'Nothing for this in these lessons yet';
    start.disabled = !total;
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
  const lessonList = () => levels.map((name) => el('section', { class: 'line' },
    el('h2', {}, `Level ${name}`),
    el('ul', { class: 'lessons' }, lessons.filter((l) => l.level === name).map(card))));

  const topicCard = ([id, { label, lesson, example: [cs, en] }]) => el('li', { class: 'lesson topic' },
    el('label', { class: 'lesson-pick' },
      el('input', {
        type: 'checkbox', checked: topics.has(id),
        onchange: (event) => { topics[event.target.checked ? 'add' : 'delete'](id); saveTopics(); },
      }),
      el('span', { class: 'lesson-text' },
        el('strong', {}, label),
        el('span', { class: 'topic-example', lang: 'cs' }, cs),
        el('span', {}, en)),
      el('span', { class: 'tick', 'aria-hidden': 'true' })),
    el('div', { class: 'lesson-foot' },
      el('span', {}, `From lesson ${lesson}`),
      el('a', { class: 'lesson-words', href: `#/topic/${id}`, 'aria-label': `See the rules: ${label}` }, 'See rules')));
  const saveTopics = () => {
    save({ topics: [...topics] });
    everyTopic.textContent = topics.size ? 'Clear' : 'Choose all';
    refresh();
  };
  const everyTopic = el('button', {
    class: 'text-button', type: 'button',
    onclick: () => { topics = new Set(topics.size ? [] : Object.keys(TOPICS)); saveTopics(); showView(); },
  });
  const topicList = () => {
    const groups = [...new Set(Object.values(TOPICS).map((t) => t.group))];
    everyTopic.textContent = topics.size ? 'Clear' : 'Choose all';
    return [
      el('div', { class: 'topics-head' }, el('p', {}, 'Choose one topic or several.'), everyTopic),
      groups.map((group) => el('section', { class: 'line' },
        el('h2', {}, group),
        el('ul', { class: 'lessons' }, Object.entries(TOPICS).filter(([, t]) => t.group === group).map(topicCard)))),
    ].flat();
  };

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
  const wordPicker = picker('source', 'Words to use', { all: { label: 'All lessons' }, chosen: { label: `Chosen lessons (${selected.size})` } }, allWords ? 'all' : 'chosen',
    (id) => { allWords = id === 'all'; save({ allWords }); });

  // Only the list and the bar change, so the screen stays where it is.
  const list = el('div', { class: 'home-list' });
  const bar = el('div', { class: 'bar' });
  const tabs = [['lessons', 'By lesson'], ['topics', 'By topic']].map(([id, label]) => {
    const tab = el('button', { class: 'tab', type: 'button', onclick: () => { view = id; save({ view }); showView(); } }, label);
    return [id, tab];
  });
  function showView() {
    tabs.forEach(([id, tab]) => tab.setAttribute('aria-pressed', String(id === view)));
    list.replaceChildren(...(view === 'topics' ? topicList() : lessonList()));
    wordPicker.querySelectorAll('span')[1].textContent = `Chosen lessons (${selected.size})`;
    bar.replaceChildren(summary, view === 'topics' ? wordPicker : modePicker, start);
    refresh();
  }

  showView();
  show('home', hero(), streakCard(), el('div', { class: 'tabs', role: 'group', 'aria-label': 'What to practise' }, tabs.map(([, tab]) => tab)), list, bar);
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

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DAY_STATES = { done: 'practised', rest: 'free day', missed: 'not practised', today: 'today, not practised yet', later: 'still to come' };

// The seven days of this week, as stops on a line.
const weekLine = () => el('ol', { class: 'week' }, weekOf(practiceDays, today()).map(({ state, isToday }, i) =>
  el('li', { class: `day day-${state}${isToday ? ' is-today' : ''}` },
    el('span', { class: 'day-stop', 'aria-hidden': 'true' }),
    el('span', { 'aria-hidden': 'true' }, DAY_NAMES[i][0]),
    el('span', { class: 'hidden' }, `${DAY_NAMES[i]}: ${DAY_STATES[state]}`))));

const streakCount = (n) => el('strong', { class: 'streak-count', 'aria-hidden': 'true' }, String(n));
const inARow = (n) => [el('span', { class: 'hidden' }, `${n} `), n === 1 ? 'day in a row' : 'days in a row'];

// The streak on the home screen.
function streakCard() {
  const s = streakOn(practiceDays, today());
  const title = s.count ? inARow(s.count) : s.best ? 'Start a new streak' : 'Start a streak';
  const text = s.doneToday ? 'Done for today.'
    : s.rests.includes(today() - 1) ? 'A free day saved it. Practise today.'
    : s.count ? 'Do one session today to keep it.'
    : s.best ? `One session is enough. Your record is ${count(s.best, 'day')}.`
    : 'One session a day is enough.';
  return el('section', { class: 'streak', 'aria-label': 'Streak' },
    el('div', { class: 'streak-top' },
      s.count > 0 && streakCount(s.count),
      el('div', {},
        el('h2', {}, title),
        el('p', {}, text),
        s.free > 0 && el('p', {}, `${count(s.free, 'free day')} saved`))),
    weekLine());
}

const PRAISE = { 7: ['Skvělé!', 'A whole week.'], 30: ['Výborně!', 'A whole month.'], 100: ['Neuvěřitelné!', 'One hundred days.'] };

// Counts today and returns what the end of the session shows about it. Nothing if today already counted.
function finishDay() {
  if (streakOn(practiceDays, today()).doneToday) return null;
  practiceDays = cleanDays([...practiceDays, today()]);
  save({ practiceDays });
  const s = streakOn(practiceDays, today());
  const [praise, meaning] = MILESTONES.includes(s.count) ? PRAISE[s.count] : [];
  return el('section', { class: `streak${praise ? ' milestone' : ''}`, 'aria-label': 'Streak' },
    praise && el('p', { class: 'praise', lang: 'cs' }, praise),
    el('div', { class: 'streak-top' },
      streakCount(s.count),
      el('div', {},
        el('h2', {}, inARow(s.count)),
        el('p', {}, meaning ?? (s.count === 1 ? 'Your streak starts today.' : 'Today counts. See you tomorrow!')),
        s.earned && el('p', {}, 'You earned a free day.'))),
    weekLine());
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
        // Days already practised here still count, so an older copy does not break the streak.
        const days = cleanDays([...cleanDays(data.practiceDays), ...practiceDays]);
        if (!replaceAll({ ...data, progress: cleanProgress(data.progress), practiceDays: days })) throw new Error('The copy could not be saved on this device.');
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
  const streak = streakOn(practiceDays, today());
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
    el('h2', { class: 'list-title' }, 'Streak'),
    el('div', { class: 'tiles' },
      [[streak.count, 'Now'], [streak.best, 'Record'], [streak.free, 'Free days']].map(([n, label]) =>
        el('div', { class: 'tile' }, el('strong', {}, String(n)), el('span', {}, label)))),
    el('p', { class: 'small due-line' },
      `Finish one session a day to keep your streak. Every ${FREE_DAY_EVERY} days you earn a free day, and you can keep ${MAX_FREE_DAYS}. If you miss a day, a free day is used and the streak goes on.`),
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
    word.comparative && el('p', { class: 'word-type' }, el('span', { lang: 'cs' }, `${asList(word.comparative).join(' / ')}, nej${asList(word.comparative)[0]}`)),
    word.degrees && el('p', { class: 'word-type' }, el('span', { lang: 'cs' }, `${word.degrees.join(' / ')}, nej${word.degrees[0]}`)),
    word.plural && !word.cs.endsWith('í') && el('p', { class: 'word-type' }, 'Plural: ', el('span', { lang: 'cs' }, `${word.plural.soft}, ${word.cs.slice(0, -1)}é, ${word.cs.slice(0, -1)}á`)),
    word.example && el('p', { class: 'example' },
      el('span', { lang: 'cs' }, word.example.cs), el('span', {}, word.example.en)),
    word.cases && el('details', {},
      el('summary', {}, 'Cases'),
      el('dl', { class: 'forms case-forms' },
        [['acc', 'vidím'], ['gen', 'bez'], ['loc', word.place ?? 'o'], ['dat', 'díky'], ['ins', 'před']].filter(([key]) => word.cases[key]).map(([key, before]) => el('div', {},
          el('dt', {}, CASES[key].label),
          el('dd', { lang: 'cs' }, [before, asList(word.cases[key]).join(' / ')].filter(Boolean).join(' ')))))),
    word.present && el('details', {},
      el('summary', {}, 'Present tense'),
      el('dl', { class: 'forms' },
        PERSONS.map((p) => el('div', {},
          el('dt', { lang: 'cs' }, PERSON_LABELS[p]),
          el('dd', { lang: 'cs' }, asList(word.present[p]).join(' / ')))))),
    word.forms && el('details', {},
      el('summary', {}, 'Cases'),
      el('dl', { class: 'forms case-forms' },
        Object.entries(word.forms.long).map(([key, long]) => {
          const short = asList(word.forms.short?.[key]);
          return el('div', {},
            el('dt', {}, CASES[key].label),
            el('dd', { lang: 'cs' }, [...short, `${{ gen: 'bez', dat: 'díky', acc: 'pro', loc: 'o', ins: long === 'mnou' ? 'se' : 's' }[key]} ${asList(long).join(' / ')}`].join(', ')));
        }))),
    word.count && el('p', { class: 'word-type' }, 'Counting: ', el('span', { lang: 'cs' }, `3 ${asList(word.count.few).join(' / ')}, 5 ${asList(word.count.many).join(' / ')}`)),
    word.imperative && el('p', { class: 'word-type' }, 'Command: ', el('span', { lang: 'cs' }, ['ty', 'vy'].map((p) => asList(word.imperative[p]).map((form) => form + (word.cs.match(/ (se|si)$/)?.[0] ?? '')).join(' / ')).join(', '))),
    word.aspect && el('p', { class: 'word-type' }, 'Pair: ', el('span', { lang: 'cs' }, pairOf(word).join(', '))),
    word.past && el('details', {},
      el('summary', {}, 'Past tense'),
      el('dl', { class: 'forms' },
        [['jaM', 'jaF'], ['tyM', 'tyF'], ['on', 'ona'], ['my'], ['vy'], ['oni']].map((persons) => el('div', {},
          el('dt', { lang: 'cs' }, [...new Set(persons.map((p) => pastPerson(p).label))].join('/')),
          el('dd', { lang: 'cs' }, `${persons.map((p) => pastForms(word, p)[0]).join(' / ')} ${littleWords(word, persons[0])}`.trim()))))),
    word.future && el('details', {},
      el('summary', {}, 'Future tense'),
      el('dl', { class: 'forms' },
        PERSONS.map((p) => el('div', {},
          el('dt', { lang: 'cs' }, PERSON_LABELS[p]),
          el('dd', { lang: 'cs' }, futureAnswers(word, p).join(' / ')))))));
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

function topicScreen(id) {
  const { label, lesson, example, rules: list } = TOPICS[id];
  show('topic-screen',
    el('header', { class: 'top' },
      el('div', { class: 'top-row' }, el('a', { class: 'back', href: '#/' }, '‹ Topics'), infoButton(id)),
      el('h1', {}, label),
      el('p', {}, `${example[1].replace(/([^.?!])$/, '$1.')} From lesson ${lesson}.`)),
    rules(list),
    el('button', {
      class: 'primary', type: 'button',
      onclick: () => {
        view = 'topics';
        topics = new Set([id]);
        save({ view, topics: [id] });
        startSession();
      },
    }, 'Practise this'));
}

function practiceScreen() {
  const words = sessionWords();
  const { mode: kind, options } = plan();
  if (!words.length) {
    location.replace('#/');
    return;
  }
  startPractice({
    questions: buildSession(byPriority(words, progress), kind, { ordered: true, ...options }),
    show,
    onAnswer: (question, ok) => {
      progress = record(progress, question.word.id, ok);
      save({ progress });
    },
    onFinish: finishDay,
    onExit: () => { location.hash = '#/'; },
    onAgain: practiceScreen,
  });
}

function route() {
  stopSpeaking();
  document.querySelector('dialog')?.close();
  const id = location.hash.match(/^#\/lesson\/(.+)$/)?.[1];
  const lesson = lessons.find((l) => l.id === id);
  const topic = location.hash.match(/^#\/topic\/(.+)$/)?.[1];
  if (location.hash === '#/practice') practiceScreen();
  else if (location.hash === '#/progress') progressScreen();
  else if (lesson) lessonScreen(lesson);
  else if (Object.hasOwn(TOPICS, topic ?? '')) topicScreen(topic);
  else homeScreen();
}

// Reads what this device has saved: chosen lessons and topics, mode and progress.
function applySaved() {
  const { selectedLessons: saved, mode: savedMode, view: savedView, topics: savedTopics, allWords: savedAllWords, progress: savedProgress, practiceDays: savedDays } = load();
  view = savedView === 'topics' ? 'topics' : 'lessons';
  topics = new Set((Array.isArray(savedTopics) ? savedTopics : []).filter((id) => Object.hasOwn(TOPICS, id)));
  allWords = savedAllWords !== false;
  const newer = OLD_MODES[savedMode] ?? savedMode;
  mode = Object.hasOwn(MODES, newer ?? '') ? newer : 'mix';
  const known = (Array.isArray(saved) ? saved : []).filter((id) => lessons.some((l) => l.id === id));
  // First visit: preselect the first lesson so there is something ready to practise.
  selected = new Set(Array.isArray(saved) ? known : lessons.slice(0, 1).map((l) => l.id));
  progress = cleanProgress(savedProgress);
  practiceDays = cleanDays(savedDays);
}

// The iPhone keeps the app open in the background, so it may come back on another day.
// The screens that talk about today are then painted again. A session is never interrupted.
function refreshOnNewDay() {
  if (document.visibilityState === 'visible' && shownDay !== today() && ['home', 'progress-screen'].includes(app.className)) route();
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
  document.addEventListener('visibilitychange', refreshOnNewDay);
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

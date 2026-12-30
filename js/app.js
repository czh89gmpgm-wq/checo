// The start of the app: loads the lessons, shows the screen of the address, and keeps a copy for working offline.
//
// The part of the address after # decides the screen:
//   #/                 home, to choose lessons or grammar topics
//   #/lesson/<id>      word list of one lesson
//   #/topic/<id>       the rules of one grammar topic
//   #/words            the dictionary, with the words of every lesson
//   #/practice         a practice session
//   #/review           a session with the words due today, of every lesson
//   #/mistakes         a session with only the mistakes
//   #/progress         progress and backup
import { el } from './core/dom.js';
import { loadLessons } from './core/data.js';
import { stopSpeaking } from './core/speech.js';
import { TOPICS } from './grammar/topics.js';
import { state, readSaved } from './state.js';
import { homeScreen } from './screens/home.js';
import { lessonScreen } from './screens/lesson.js';
import { topicScreen } from './screens/topic.js';
import { dictionaryScreen } from './screens/dictionary.js';
import { practiceScreen, reviewScreen, mistakesScreen } from './screens/practice.js';
import { progressScreen } from './screens/progress.js';
import { show, isShowing, isFromAnotherDay } from './screens/parts.js';

// The home screen is long, so coming back from reading something returns to the same place.
let homePlace = 0;
const READING = ['lesson', 'topic', 'words', 'progress'];

function route() {
  stopSpeaking();
  document.querySelector('dialog')?.close();
  const [, name, id] = location.hash.split('/');
  if (isShowing('home')) homePlace = READING.includes(name) ? window.scrollY : 0;
  const lesson = name === 'lesson' && state.lessons.find((l) => l.id === id);
  if (name === 'practice') practiceScreen();
  else if (name === 'review') reviewScreen();
  else if (name === 'mistakes') mistakesScreen();
  else if (name === 'words') dictionaryScreen();
  else if (name === 'progress') progressScreen();
  else if (lesson) lessonScreen(lesson);
  else if (name === 'topic' && Object.hasOwn(TOPICS, id ?? '')) topicScreen(id, goTo);
  else {
    homeScreen(goTo);
    window.scrollTo(0, homePlace);
  }
}

// Changes the screen at once, so the iPhone keyboard is allowed to open on the first question.
function goTo(address) {
  history.pushState(null, '', address);
  route();
}

// The iPhone keeps the app open in the background, so it may come back on another day.
// The screens that talk about today are then painted again. A session is never interrupted.
function refreshOnNewDay() {
  if (document.visibilityState === 'visible' && isFromAnotherDay()) route();
}

async function start() {
  try {
    state.lessons = await loadLessons();
  } catch (error) {
    console.error(error);
    show('error',
      el('p', { class: 'message' }, 'The lessons could not be loaded. Check your connection and try again.'),
      el('button', { class: 'primary', type: 'button', onclick: () => location.reload() }, 'Try again'));
    return;
  }
  readSaved();
  history.scrollRestoration = 'manual'; // route() takes care of the place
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
start();

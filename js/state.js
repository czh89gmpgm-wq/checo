// What the app remembers: what is chosen on the home screen, the progress and the days practised.
// Every change is saved on this device at once (see storage.js).
import { load, save, replaceAll } from './core/storage.js';
import { record, mistakesOf, cleanProgress, isDue, today } from './core/srs.js';
import { cleanDays } from './core/streak.js';
import { TOPICS } from './grammar/topics.js';
import { MODES, OLD_MODES, usableWords } from './exercises/build-session.js';
import { skillOf } from './exercises/questions.js';

export const state = {
  lessons: [],          // all the lessons, with their words
  view: 'lessons',      // the side of the home screen: 'lessons' or 'topics'
  selected: new Set(),  // ids of the chosen lessons
  mode: 'mix',          // type of exercise, one of MODES
  topics: new Set(),    // ids of the chosen grammar topics
  allWords: true,       // topics take the words of every lesson, or only of the chosen ones
  sounds: true,         // a sound after each answer
  voice: true,          // the Czech word of an exercise is read aloud on its own
  progress: {},         // per word id: { box, due, last, miss }, see srs.js
  practiceDays: [],     // days with a finished session, see streak.js
};

const listOf = (value) => (Array.isArray(value) ? value : []);

// Fills the state with what this device has saved. Anything unknown or broken is left out.
export function readSaved() {
  const saved = load();
  state.view = saved.view === 'topics' ? 'topics' : 'lessons';
  state.topics = new Set(listOf(saved.topics).filter((id) => Object.hasOwn(TOPICS, id)));
  state.allWords = saved.allWords !== false;
  state.sounds = saved.sounds !== false;
  state.voice = saved.voice !== false;
  const mode = OLD_MODES[saved.mode] ?? saved.mode;
  state.mode = Object.hasOwn(MODES, mode ?? '') ? mode : 'mix';
  // First visit: the first lesson is already chosen, so there is something ready to practise.
  const firstVisit = !Array.isArray(saved.selectedLessons);
  state.selected = new Set(firstVisit
    ? state.lessons.slice(0, 1).map((l) => l.id)
    : saved.selectedLessons.filter((id) => state.lessons.some((l) => l.id === id)));
  state.progress = cleanProgress(saved.progress);
  state.practiceDays = cleanDays(saved.practiceDays);
}

// ---- Changes

export function setView(view) {
  state.view = view;
  save({ view });
}
export function setMode(mode) {
  state.mode = mode;
  save({ mode });
}
export function setAllWords(allWords) {
  state.allWords = allWords;
  save({ allWords });
}
export function setSounds(sounds) {
  state.sounds = sounds;
  save({ sounds });
}
export function setVoice(voice) {
  state.voice = voice;
  save({ voice });
}
export function chooseLesson(id, on) {
  state.selected[on ? 'add' : 'delete'](id);
  save({ selectedLessons: [...state.selected] });
}
export function clearLessons() {
  state.selected = new Set();
  save({ selectedLessons: [] });
}
export function chooseTopic(id, on) {
  state.topics[on ? 'add' : 'delete'](id);
  save({ topics: [...state.topics] });
}
export function setTopics(ids) {
  state.topics = new Set(ids);
  save({ topics: ids });
}

export function keepAnswer(question, ok) {
  state.progress = record(state.progress, question.word.id, ok, today(), skillOf(question));
  save({ progress: state.progress });
}
export function keepToday() {
  state.practiceDays = cleanDays([...state.practiceDays, today()]);
  save({ practiceDays: state.practiceDays });
}

// Puts a backup in place of everything. Returns false if it could not be saved.
export function restore(data) {
  // Days already practised here still count, so an older copy does not break the streak.
  const practiceDays = cleanDays([...cleanDays(data.practiceDays), ...state.practiceDays]);
  if (!replaceAll({ ...data, progress: cleanProgress(data.progress), practiceDays })) return false;
  readSaved();
  return true;
}

// ---- What the next session is about

export const everyWord = () => state.lessons.flatMap((l) => l.words);
export const mistakes = () => mistakesOf(everyWord(), state.progress);

// The words of every lesson that are due today.
export const dueWords = () => everyWord().filter((word) => isDue(state.progress[word.id]));

const chosenLessons = () => state.lessons.filter((l) => state.selected.has(l.id));
export const chosenNumbers = () => new Set(chosenLessons().map((l) => l.number));

// The lesson the person is at: the highest one chosen. With none chosen, the highest one practised.
export function currentLesson() {
  const practised = (lesson) => lesson.words.some((word) => state.progress[word.id]);
  return chosenLessons().at(-1) ?? state.lessons.filter(practised).at(-1) ?? state.lessons[0];
}

// The topics to ask: the chosen ones or, choosing lessons, those that they teach.
const isAsked = (id) => (state.view === 'topics' ? state.topics.has(id) : chosenNumbers().has(TOPICS[id].lesson));

// The mode and options for buildSession. By lesson, only what the book has taught by the highest
// lesson chosen is asked. By topic, only the chosen topics, with every sentence.
export function sessionPlan() {
  if (state.view === 'topics') return { mode: 'grammar', options: { topics: [...state.topics] } };
  const numbers = chosenNumbers();
  return {
    mode: state.mode,
    options: {
      level: Math.max(0, ...numbers),
      lessons: numbers,
      own: new Set(chosenLessons().flatMap((l) => l.words)),
      teaches: Object.keys(TOPICS).filter(isAsked),
    },
  };
}

// The options to review words of any lesson: with the grammar taught up to the lesson the person is at.
export function reviewOptions() {
  const level = currentLesson().number;
  return { level, lessons: new Set(state.lessons.map((l) => l.number).filter((n) => n <= level)), pool: everyWord() };
}

// The words that can come up in the next session.
export function sessionWords() {
  const { mode, options } = sessionPlan();
  const everyLesson = state.view === 'topics' && state.allWords;
  const numbers = chosenNumbers();
  // Some words of other lessons come along: their grammar (já, mě) or a sentence belongs to a chosen lesson.
  const comesAlong = (word) => (mode === 'grammar' && word.gaps?.some((gap) => isAsked(gap.topic)))
    || (['grammar', 'sentences'].includes(mode) && word.order?.some((s) => numbers.has(s.lesson)));
  const words = state.lessons.flatMap((l) => (everyLesson || state.selected.has(l.id) ? l.words : l.words.filter(comesAlong)));
  return usableWords(words, mode, options);
}

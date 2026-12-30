// Starts the sessions: the one chosen on the home screen, the review of every lesson, and the one with only the mistakes.
import { el } from '../core/dom.js';
import { byPriority } from '../core/srs.js';
import { buildSession, mistakesSession } from '../exercises/build-session.js';
import { startPractice } from '../practice/session.js';
import { state, sessionPlan, sessionWords, dueWords, reviewOptions, everyWord, mistakes, keepAnswer } from '../state.js';
import { show, count } from './parts.js';
import { finishDay } from './streak-card.js';

const goHome = () => { location.hash = '#/'; };
// What every session shares.
const common = () => ({ show, onAnswer: keepAnswer, onExit: goHome, sounds: state.sounds, voice: state.voice });
const leftLine = (text) => el('p', { class: 'left-line' }, text);

export function practiceScreen() {
  const words = sessionWords();
  if (!words.length) return location.replace('#/');
  const { mode, options } = sessionPlan();
  return startPractice({
    questions: buildSession(byPriority(words, state.progress), mode, { ordered: true, ...options }),
    ...common(),
    onFinish: finishDay,
    onAgain: practiceScreen,
  });
}

// The words due today, of all the lessons.
export function reviewScreen() {
  const words = dueWords();
  if (!words.length) return location.replace('#/');
  return startPractice({
    questions: buildSession(byPriority(words, state.progress), 'mix', { ordered: true, ...reviewOptions() }),
    ...common(),
    onFinish: () => {
      const left = dueWords().length;
      return [leftLine(left ? `${count(left, 'word')} still to review today.` : 'All reviewed for today. Skvělé!'), finishDay()];
    },
    onAgain: reviewScreen,
    canGoOn: () => dueWords().length > 0,
  });
}

export function mistakesScreen() {
  const list = mistakes();
  if (!list.length) return location.replace('#/');
  return startPractice({
    questions: mistakesSession(list, everyWord()),
    ...common(),
    onFinish: () => {
      const left = mistakes().length;
      return [leftLine(left ? `${count(left, 'thing')} still to fix.` : 'Nothing left to fix. Skvělé!'), finishDay()];
    },
    onAgain: mistakesScreen,
    canGoOn: () => mistakes().length > 0,
  });
}

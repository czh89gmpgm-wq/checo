// The progress screen: how many words are learned, the streak, each lesson, the sound switches and the backup.
import { el } from '../core/dom.js';
import { counts, today, LEARNED_BOX } from '../core/srs.js';
import { streakOn, FREE_DAY_EVERY, MAX_FREE_DAYS } from '../core/streak.js';
import { state, everyWord } from '../state.js';
import { show, count, screenTop, segments, stateCounts, stateDot, STATES } from './parts.js';
import { backupSection } from './backup.js';
import { soundSection } from './sound-settings.js';
import { streakCard } from './streak-card.js';

const STREAK_RULES = `Finish one session a day to keep your streak. Every ${FREE_DAY_EVERY} days you earn a free day, and you can keep ${MAX_FREE_DAYS}. If you miss a day, a free day is used and the streak goes on.`;
const LEARNED_RULES = `A word is learned when you get it right on ${LEARNED_BOX - 1} different days. A mistake sends it back, and it comes up more often until you know it.`;

function lastPractised() {
  const days = Object.values(state.progress).map((entry) => entry.last);
  if (!days.length) return 'Not practised yet';
  const ago = today() - Math.max(...days);
  if (ago === 0) return 'Last practised today';
  return ago === 1 ? 'Last practised yesterday' : `Last practised ${ago} days ago`;
}

// tiles: [number, label]
const tiles = (list) => el('div', { class: 'tiles' }, list.map(([n, label]) =>
  el('div', { class: 'tile' }, el('strong', {}, String(n)), el('span', {}, label))));

function lessonRow({ number, title, words }) {
  const c = counts(words, state.progress);
  return el('li', { class: 'word' },
    el('div', { class: 'word-main' },
      el('strong', { lang: 'cs' }, `${number}. ${title.cs}`),
      el('span', {}, count(words.length, 'word'))),
    el('div', { class: 'state-bar' },
      segments(c, words.length),
      stateCounts(c)));
}

export function progressScreen() {
  const streak = streakOn(state.practiceDays, today());
  const total = counts(everyWord(), state.progress);
  const afterRestore = () => {
    progressScreen();
    document.querySelector('.backup-message').textContent = 'Copy restored.';
  };

  show('progress-screen',
    screenTop({ back: 'Lessons', title: 'Progress', text: lastPractised() }),
    tiles(STATES.map(([name, label]) => [total[name], [stateDot(name), label]])),
    el('p', { class: 'small due-line' }, total.due
      ? `${count(total.due, 'word')} to review today. The Review button on the first screen goes through them.`
      : 'Nothing to review today.'),
    el('h2', { class: 'list-title' }, 'Streak'),
    streakCard(),
    tiles([[streak.best, 'Record'], [streak.free, 'Free days']]),
    el('p', { class: 'small due-line' }, STREAK_RULES),
    el('h2', { class: 'list-title' }, 'By lesson'),
    el('ul', { class: 'words' }, state.lessons.map(lessonRow)),
    el('p', { class: 'small how' }, LEARNED_RULES),
    soundSection(),
    backupSection(afterRestore));
}

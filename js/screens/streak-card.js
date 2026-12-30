// The streak: the line of the home screen, the card of the progress screen and the one at the end of a session.
import { el } from '../core/dom.js';
import { today } from '../core/srs.js';
import { streakOn, weekOf, MILESTONES } from '../core/streak.js';
import { state, keepToday } from '../state.js';
import { count } from './parts.js';

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DAY_STATES = { done: 'practised', rest: 'free day', missed: 'not practised', today: 'today, not practised yet', later: 'still to come' };
const PRAISE = { 7: ['Skvělé!', 'A whole week.'], 30: ['Výborně!', 'A whole month.'], 100: ['Neuvěřitelné!', 'One hundred days.'] };

// The seven days of this week, as stops on a line.
const weekLine = () => el('ol', { class: 'week' }, weekOf(state.practiceDays, today()).map((day, i) =>
  el('li', { class: `day day-${day.state}${day.isToday ? ' is-today' : ''}` },
    el('span', { class: 'day-stop', 'aria-hidden': 'true' }),
    el('span', { 'aria-hidden': 'true' }, DAY_NAMES[i][0]),
    el('span', { class: 'hidden' }, `${DAY_NAMES[i]}: ${DAY_STATES[day.state]}`))));

const bigNumber = (n) => el('strong', { class: 'streak-count', 'aria-hidden': 'true' }, String(n));
const inARow = (n) => [el('span', { class: 'hidden' }, `${n} `), n === 1 ? 'day in a row' : 'days in a row'];

function streakText({ count: days, best, doneToday, rests }) {
  if (doneToday) return 'Done for today.';
  if (rests.includes(today() - 1)) return 'A free day saved it. Practise today.';
  if (days) return 'Do one session today to keep it.';
  if (best) return `One session is enough. Your record is ${count(best, 'day')}.`;
  return 'One session a day is enough.';
}

const noStreak = ({ best }) => (best ? 'Start a new streak' : 'Start a streak');

// In one line: the days in a row and a dot for each day of this week.
export function streakLine() {
  const streak = streakOn(state.practiceDays, today());
  return el('span', { class: 'streak-line' },
    el('span', {}, streak.count ? `${streak.count}-day streak` : noStreak(streak)),
    el('span', { class: 'week-dots', 'aria-hidden': 'true' },
      weekOf(state.practiceDays, today()).map((day) => el('i', { class: `week-dot dot-${day.state}` }))),
    streak.count > 0 && !streak.doneToday && el('span', { class: 'hidden' }, ', today not practised yet'));
}

export function streakCard() {
  const streak = streakOn(state.practiceDays, today());
  const title = streak.count ? inARow(streak.count) : noStreak(streak);
  return el('section', { class: 'streak', 'aria-label': 'Streak' },
    el('div', { class: 'streak-top' },
      streak.count > 0 && bigNumber(streak.count),
      el('div', {},
        el('h2', {}, title),
        el('p', {}, streakText(streak)),
        streak.free > 0 && el('p', {}, `${count(streak.free, 'free day')} saved`))),
    weekLine());
}

// Counts today and returns what the end of the session shows about it. Nothing if today already counted.
export function finishDay() {
  if (streakOn(state.practiceDays, today()).doneToday) return null;
  keepToday();
  const streak = streakOn(state.practiceDays, today());
  const [praise, meaning] = MILESTONES.includes(streak.count) ? PRAISE[streak.count] : [];
  const text = meaning ?? (streak.count === 1 ? 'Your streak starts today.' : 'Today counts. See you tomorrow!');
  return el('section', { class: `streak${praise ? ' milestone' : ''}`, 'aria-label': 'Streak' },
    praise && el('p', { class: 'praise', lang: 'cs' }, praise),
    el('div', { class: 'streak-top' },
      bigNumber(streak.count),
      el('div', {},
        el('h2', {}, inARow(streak.count)),
        el('p', {}, text),
        streak.earned && el('p', {}, 'You earned a free day.'))),
    weekLine());
}

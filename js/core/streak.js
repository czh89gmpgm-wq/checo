// The daily streak. Finishing one session, of any kind, counts for that day.
//
// Only the days with a finished session are saved, as whole numbers (see today() in srs.js).
// Everything else is worked out from them, so it can never get out of step.
//   Every 7 days of a streak earn a free day, up to 2 kept.
//   A missed day spends one by itself. It does not add to the streak, but it does not break it.
// No screen code here, so it can be checked in tests.html.

export const FREE_DAY_EVERY = 7;
export const MAX_FREE_DAYS = 2;
export const MILESTONES = [7, 30, 100];

// Keeps only whole numbers, once each and in order, for data read from storage or from a backup file.
export const cleanDays = (days) => (Array.isArray(days)
  ? [...new Set(days.filter(Number.isInteger))].sort((a, b) => a - b)
  : []);

// How things stand on a given day:
//   count  days in the current streak    best       the longest streak ever
//   free   free days left                doneToday  whether today already counts
//   rests  days covered by a free day    earned     whether today's session earned a free day
export function streakOn(days, day) {
  let count = 0, best = 0, free = 0, earned = false, last = null;
  const rests = [];

  // Goes over the days missed between the last session and the given day.
  const passTo = (next) => {
    const missed = last === null ? 0 : next - last - 1;
    if (missed > free) {
      count = 0;
      free = 0;
    } else {
      free -= missed;
      for (let i = 1; i <= missed; i++) rests.push(last + i);
    }
  };

  for (const practised of cleanDays(days).filter((d) => d <= day)) {
    passTo(practised);
    count++;
    best = Math.max(best, count);
    earned = count % FREE_DAY_EVERY === 0 && free < MAX_FREE_DAYS;
    if (earned) free++;
    last = practised;
  }
  const doneToday = last === day;
  if (!doneToday) passTo(day);
  return { count, best, free, rests, doneToday, earned: doneToday && earned };
}

// The week of a given day, Monday to Sunday. Each day is 'done', 'rest' (free day), 'missed', 'today' or 'later'.
export function weekOf(days, day) {
  const done = new Set(days);
  const rests = new Set(streakOn(days, day).rests);
  const monday = day - (((day + 3) % 7) + 7) % 7; // day 0 was a Thursday
  return Array.from({ length: 7 }, (_, i) => {
    const d = monday + i;
    const state = d > day ? 'later' : done.has(d) ? 'done' : d === day ? 'today' : rests.has(d) ? 'rest' : 'missed';
    return { state, isToday: d === day };
  });
}

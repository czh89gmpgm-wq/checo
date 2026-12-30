// A practice session: one question after another, and a summary at the end.
import { el } from '../core/dom.js';
import { english, genderClass } from '../core/data.js';
import { playSound } from '../core/sounds.js';
import { speak, stopSpeaking } from '../core/speech.js';
import { skillOf } from '../exercises/questions.js';
import { infoButton } from '../screens/info.js';
import { screenFor, spokenText } from './question-screens.js';
import { showResult } from './result.js';

// show(name, ...content)    paints a screen
// onAnswer(question, ok)    hears every first answer, not the second tries
// onFinish()                returns what the summary shows about the day
// onExit, onAgain           what the closing buttons do
// canGoOn()                 whether the button to go on is there
// sounds, voice             whether there is a sound after each answer, and the Czech words are read aloud on their own
export function startPractice({
  questions, show, onAnswer = () => {}, onFinish, onExit, onAgain, canGoOn = () => true, sounds = false, voice = false,
}) {
  const queue = [...questions];
  const missed = [];
  let position = 0;
  let total = questions.length;

  const exit = () => { stopSpeaking(); onExit(); };

  function showCurrent() {
    stopSpeaking();
    if (position < queue.length) showQuestion(queue[position]);
    else showSummary();
  }

  function next(question, ok) {
    if (!question.retry) {
      onAnswer(question, ok);
      if (!ok) {
        missed.push(question);
        queue.push({ ...question, retry: true }); // one more try at the end
      }
    }
    position++;
    showCurrent();
  }

  // Leaves out what has to be heard, for when there is no way to listen. It does not count as a mistake.
  function skipListening() {
    const rest = queue.splice(position).filter((q) => q.type !== 'listen');
    total -= questions.filter((q) => q.type === 'listen' && !queue.includes(q)).length;
    queue.push(...rest);
    showCurrent();
  }

  function showQuestion(question) {
    const onNext = (ok) => next(question, ok);
    const otherTypesLeft = queue.slice(position).some((q) => q.type !== 'listen');
    const { instruction, content, start } = screenFor(question)(question, {
      answer: (outcome, place) => {
        if (sounds) playSound(outcome.status === 'wrong' ? 'wrong' : 'right');
        showResult(question, outcome, place, onNext);
      },
      next: onNext,
      skip: otherTypesLeft ? skipListening : null,
    });
    show(`practice type-${question.type}${question.accepted ? ' typed' : ''}`,
      el('div', { class: 'practice-top' },
        el('button', { class: 'round', type: 'button', 'aria-label': 'Stop practising', onclick: exit }, '✕'),
        el('progress', { max: queue.length, value: position, 'aria-label': 'Progress' }),
        infoButton(skillOf(question))),
      el('p', { class: 'instruction' }, question.retry ? `Once more: ${instruction}` : instruction),
      ...content);
    start?.();
    const text = voice && spokenText(question);
    if (text) speak(text, undefined, undefined, { automatic: true });
  }

  function showSummary() {
    const words = [...new Set(missed.map((q) => q.word))];
    const aboutToday = onFinish?.();
    if (sounds) playSound('done');
    show('summary',
      el('header', { class: 'top' },
        el('div', { class: 'top-row' }, el('h1', {}, missed.length ? 'Session done' : 'All correct!'), infoButton()),
        el('p', {}, `${total - missed.length} of ${total} right first time`)),
      aboutToday,
      words.length > 0 && el('h2', { class: 'list-title' }, 'Worth another look'),
      words.length > 0 && el('ul', { class: 'words' }, words.map((word) =>
        el('li', { class: 'word word-main' },
          el('strong', { lang: 'cs', class: genderClass(word) }, word.cs),
          el('span', {}, english(word))))),
      el('div', { class: 'bar' },
        el('div', { class: 'pair' },
          el('button', { class: 'secondary', type: 'button', onclick: exit }, 'Done'),
          canGoOn() && el('button', { class: 'primary', type: 'button', onclick: onAgain }, 'Keep going'))));
  }

  showCurrent();
}

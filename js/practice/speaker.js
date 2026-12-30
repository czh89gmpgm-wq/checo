// The button that reads a Czech text aloud.
import { el } from '../core/dom.js';
import { speak } from '../core/speech.js';

const SLOW = 0.5;
const NO_VOICE = 'This device has no Czech voice. You can add one in Settings, Accessibility, under the spoken voices.';
const NO_START = 'The voice did not start. Close the app completely, open it and try again.';
const ICON = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">'
  + '<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/>'
  + '<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

// hidden: the text is the answer, so it is not named, and there is a slow button too.
// The box that it returns has a play function, to start on its own.
export function speakerButton(text, { hidden = false } = {}) {
  const note = el('p', { class: 'voice-note', role: 'status' });
  const play = (rate, problem = NO_START) => {
    const hasVoice = speak(text, () => { note.textContent = problem; }, rate);
    note.textContent = hasVoice ? '' : NO_VOICE;
  };
  const button = el('button', {
    class: 'round speaker', type: 'button',
    'aria-label': hidden ? 'Listen again' : `Listen to ${text}`,
    onclick: () => play(),
  });
  button.innerHTML = ICON;
  const slow = hidden && el('button', { class: 'slow', type: 'button', onclick: () => play(SLOW) }, 'Slowly');
  const box = el('div', { class: 'listen' }, hidden ? el('div', { class: 'listen-row' }, button, slow) : button, note);
  return Object.assign(box, { play });
}

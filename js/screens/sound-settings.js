// The sound switches of the progress screen.
import { el } from '../core/dom.js';
import { playSound } from '../core/sounds.js';
import { speak } from '../core/speech.js';
import { state, setSounds, setVoice } from '../state.js';

const toggle = ({ title, text, checked, onPick }) => el('li', { class: 'word' },
  el('label', { class: 'toggle' },
    el('span', {}, el('strong', {}, title), el('span', { class: 'small' }, text)),
    el('input', { type: 'checkbox', checked, onchange: (event) => onPick(event.target.checked) })));

// Turning one on plays an example.
export const soundSection = () => el('section', { class: 'sound-settings' },
  el('h2', { class: 'list-title' }, 'Sound'),
  el('ul', { class: 'words' },
    toggle({
      title: 'Right and wrong', text: 'A sound after each answer',
      checked: state.sounds,
      onPick: (on) => { setSounds(on); if (on) playSound('right'); },
    }),
    toggle({
      title: 'Say the Czech word', text: 'When an exercise shows one',
      checked: state.voice,
      onPick: (on) => { setVoice(on); if (on) speak('Dobrý den'); },
    })),
  el('p', { class: 'small' }, 'In silent mode the iPhone keeps both quiet.'));

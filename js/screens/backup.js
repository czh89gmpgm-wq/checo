// The backup section of the progress screen: save a copy in a file, and restore it.
import { el } from '../core/dom.js';
import { backup, readBackup } from '../core/storage.js';
import { cleanProgress } from '../core/srs.js';
import { restore } from '../state.js';
import { count } from './parts.js';

const INTRO = 'Your progress is kept only on this device. Save a copy now and then, so you can restore it if Safari\'s data is cleared or you change phone.';

// onRestored: what to do once a copy is in place.
export function backupSection(onRestored) {
  const message = el('p', { class: 'small backup-message', role: 'status' });
  const picker = el('input', {
    type: 'file', accept: '.json,application/json', class: 'hidden', tabindex: '-1', 'aria-hidden': 'true',
    onchange: async () => {
      const [file] = picker.files;
      picker.value = ''; // so the same file can be chosen again
      try {
        if (file && restoreCopy(await file.text())) onRestored();
      } catch (error) {
        message.textContent = error.message;
      }
    },
  });
  return el('section', { class: 'backup' },
    el('h2', { class: 'list-title' }, 'Backup'),
    el('p', { class: 'small' }, INTRO),
    el('div', { class: 'pair' },
      el('button', { class: 'secondary', type: 'button', onclick: async () => { message.textContent = ''; message.textContent = await saveCopy(); } }, 'Save a copy'),
      el('button', { class: 'secondary', type: 'button', onclick: () => picker.click() }, 'Restore')),
    picker, message);
}

// Returns true if the copy replaced what there was, and throws an error with a message for the screen if it cannot.
function restoreCopy(text) {
  const { saved, data } = readBackup(text);
  const words = Object.keys(cleanProgress(data.progress)).length;
  const date = saved ? new Date(saved).toLocaleDateString() : 'an unknown date';
  if (!confirm(`Replace the progress on this device with the copy from ${date} (${count(words, 'word')} practised)?`)) return false;
  if (!restore(data)) throw new Error('The copy could not be saved on this device.');
  return true;
}

// Returns what to tell the user, if anything.
async function saveCopy() {
  const name = `czech-progress-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([JSON.stringify(backup(), null, 1)], name, { type: 'application/json' });
  // On the iPhone the share sheet lets you choose: Save to Files, AirDrop, Mail…
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return '';
    } catch (error) {
      if (error.name === 'AbortError') return ''; // closed without choosing
    }
  }
  const url = URL.createObjectURL(file);
  el('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return `Saved as ${name}, in your Downloads.`;
}

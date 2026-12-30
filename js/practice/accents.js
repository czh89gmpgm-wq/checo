// The row under the text box with the accented versions of the letter just typed.
import { el } from '../core/dom.js';
import { letterVariants } from '../core/answers.js';

export function accentRow(input) {
  const row = el('div', { class: 'accent-row' });
  const refresh = () => {
    const caret = input.selectionStart ?? input.value.length;
    const change = (letter) => {
      input.setRangeText(letter, caret - 1, caret, 'end');
      input.focus();
      refresh();
    };
    const buttons = letterVariants(input.value[caret - 1]).map((letter) => el('button', {
      type: 'button', class: 'accent', lang: 'cs', 'aria-label': `Change to ${letter}`,
      onmousedown: (event) => event.preventDefault(), // keeps the keyboard open
      onclick: () => change(letter),
    }, letter));
    row.replaceChildren(...(buttons.length ? buttons : [el('span', {}, 'Type a plain letter to get its accents here')]));
  };
  for (const name of ['input', 'keyup', 'click']) input.addEventListener(name, refresh);
  refresh();
  return row;
}

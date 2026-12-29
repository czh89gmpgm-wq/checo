// Builds past tense forms. No screen code here, so it can be checked in tests.html.
//
// A verb has "past": { on, ona, oni } (dělal, dělala, dělali). A form can be a list: klikl or kliknul. The rest is added here:
//   dělal jsem           the little words (jsem, se...) always go second
//   Včera jsem dělal     so they move when the sentence starts with something else
//   učil jsem se, Včera jsem se učil, učil ses (never "jsi se")
import { asList } from './data.js';

const PEOPLE = {
  jaM: { label: 'já', who: 'a man', form: 'on', helper: 'jsem' },
  jaF: { label: 'já', who: 'a woman', form: 'ona', helper: 'jsem' },
  tyM: { label: 'ty', who: 'to a man', form: 'on', helper: 'jsi' },
  tyF: { label: 'ty', who: 'to a woman', form: 'ona', helper: 'jsi' },
  on: { label: 'on', who: 'he', form: 'on' },
  ona: { label: 'ona', who: 'she', form: 'ona' },
  my: { label: 'my', who: 'we', form: 'oni', helper: 'jsme' },
  vy: { label: 'vy', who: 'to several people', form: 'oni', helper: 'jste' },
  oni: { label: 'oni', who: 'they', form: 'oni' },
};
const OTHER_GENDER = { jaM: 'jaF', jaF: 'jaM', tyM: 'tyF', tyF: 'tyM', on: 'ona', ona: 'on' };

export const PAST_PERSONS = Object.keys(PEOPLE);
export const PAST_LEADS = ['', 'Včera', 'V pátek', 'O víkendu', 'Minulý rok'];
export const pastPerson = (person) => PEOPLE[person];

// The little words: jsem / jsem se / ses / se / nothing.
export function littleWords(word, person) {
  const { helper } = PEOPLE[person];
  const reflexive = word.cs.match(/ (se|si)$/)?.[1];
  if (reflexive && helper === 'jsi') return `${reflexive}s`;
  return [helper, reflexive].filter(Boolean).join(' ');
}

const join = (...parts) => parts.filter(Boolean).join(' ');

export const pastForms = (word, person) => asList(word.past[PEOPLE[person].form]);

// The answers that go after the lead: "dělal jsem", or "jsem dělal" after "Včera". The first one is the usual one.
export function pastAnswers(word, person, lead = '') {
  const little = littleWords(word, person);
  return pastForms(word, person).map((main) => (lead ? join(little, main) : join(main, little)));
}
export const pastAnswer = (...question) => pastAnswers(...question)[0];

// Everything that counts as right: also with the pronoun first, or repeating the lead.
export function pastAccepted(word, person, lead = '') {
  const start = lead || PEOPLE[person].label;
  return [...pastAnswers(word, person, lead), ...pastAnswers(word, person, start).map((answer) => join(start, answer))];
}

// Common mistakes, each with the explanation that is shown.
export function pastMistakes(word, person, lead = '') {
  const little = littleWords(word, person);
  const forms = pastForms(word, person);
  const start = lead || PEOPLE[person].label;
  const mistakes = [];
  const add = (note, ...answers) => mistakes.push({ note, answers });
  if (little) {
    const second = little.includes(' ') ? `“${little}” go second` : `“${little}” goes second`;
    add(`Right words, wrong order: ${second} in the sentence.`,
      ...forms.flatMap((main) => [lead ? join(main, little) : join(little, main), join(start, main, little)]));
    add(`You forgot “${little}”.`, ...forms.flatMap((main) => [main, join(start, main)]));
  }
  if (little === 'ses' || little === 'sis') {
    const long = `jsi ${little.slice(0, -1)}`;
    add(`“${long}” becomes “${little}”.`, ...forms.flatMap((main) => [lead ? join(long, main) : join(main, long), join(start, long, main)]));
  }
  const other = OTHER_GENDER[person];
  if (other) {
    const isWoman = PEOPLE[other].form === 'ona';
    add(`That is the form for a ${isWoman ? 'woman' : 'man'}.`, ...pastAccepted(word, other, lead));
  }
  return mistakes;
}

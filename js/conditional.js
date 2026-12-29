// Builds the conditional: "I would do". No screen code here, so it can be checked in tests.html.
//
// It is made from the past form of the verb and a little word that changes with the person:
//   dělal bych             the little words go second, like in the past
//   Zítra bych dělal       so they move when the sentence starts with something else
//   učil by ses            with ty, "bys se" becomes "by ses"
//   kdybych dělal          "if I did": kdyby and the little word are one word
import { pastForms, pastPerson, pastAnswers, PAST_PERSONS } from './past.js';
import { tidy, withoutAccents } from './answers.js';

const BY = { jaM: 'bych', jaF: 'bych', tyM: 'bys', tyF: 'bys', on: 'by', ona: 'by', my: 'bychom', vy: 'byste', oni: 'by' };
export const IF = 'Kdyby';
// Kdyby comes twice, so it is asked now and then.
export const CONDITIONAL_LEADS = ['', '', 'Zítra', 'V sobotu', 'V létě', IF, IF];

const join = (...parts) => parts.filter(Boolean).join(' ');
const reflexive = (word) => word.cs.match(/ (se|si)$/)?.[1];

// bych, bych se, by ses. In spoken Czech "bychom" is often "bysme".
function littleWords(word, person) {
  const se = reflexive(word);
  if (se && BY[person] === 'bys') return [`by ${se}s`];
  return [BY[person], ...(person === 'my' ? ['bysme'] : [])].map((by) => join(by, se));
}

function sentence(main, little, lead) {
  if (lead === IF) return join(`kdy${little}`, main);
  return lead ? join(little, main) : join(main, little);
}

// The answers that go after the lead. The first one is the usual one.
export const conditionalAnswers = (word, person, lead = '') =>
  littleWords(word, person).flatMap((little) => pastForms(word, person).map((main) => sentence(main, little, lead)));

// Everything that counts as right: also with the pronoun first, or repeating the lead.
export function conditionalAccepted(word, person, lead = '') {
  const answers = conditionalAnswers(word, person, lead);
  const { label } = pastPerson(person);
  if (lead === IF) return [...answers, ...littleWords(word, person).flatMap((little) => pastForms(word, person).map((main) => join(`kdy${little}`, label, main)))];
  const start = lead || label;
  return [...answers, ...conditionalAnswers(word, person, start).map((answer) => join(start, answer))];
}

// Common mistakes, each with the explanation that is shown. The last one is for any other answer.
export function conditionalMistakes(word, person, lead = '') {
  const [right] = conditionalAnswers(word, person, lead);
  const [little] = littleWords(word, person);
  const forms = pastForms(word, person);
  const se = reflexive(word);
  const by = BY[person];
  const { label, form } = pastPerson(person);
  const start = lead === IF ? '' : lead || label;
  const plain = (text) => withoutAccents(tidy(text));
  const accepted = conditionalAccepted(word, person, lead).map(plain);
  const mistakes = [];
  const add = (note, ...answers) => mistakes.push({
    note,
    answers: answers.flatMap((a) => (start ? [a, join(start, a)] : [a])).filter((a) => !accepted.includes(plain(a))),
  });

  if (lead === IF) {
    add(`“kdyby” and “${by}” join into one word: “${right}”.`, ...forms.flatMap((main) => [little, join(by, se)].flatMap((words) => [join('kdyby', words, main), join('kdyby', main, words)])));
    add(`Here you need “kdyby”, which means “if”: “${right}”.`, ...forms.flatMap((main) => [join(main, little), join(little, main), join('když', little, main), join('když', main, little)]));
  } else {
    add(`Right words, wrong order: “${little}” ${little.includes(' ') ? 'go' : 'goes'} second in the sentence.`, ...forms.map((main) => (lead ? join(main, little) : join(little, main))));
  }
  if (se && by === 'bys') {
    add(`“bys ${se}” becomes “by ${se}s”.`, ...forms.flatMap((main) => ['', IF].map((l) => (l || !lead ? sentence(main, `bys ${se}`, l) : join(`bys ${se}`, main)))));
  } else if (se) add(`You forgot “${se}”.`, ...forms.map((main) => sentence(main, by, lead)));
  add(`You forgot “${little}”.`, ...forms);
  add('That is the past tense. The conditional has “by” instead of “jsem”.', ...pastAnswers(word, person, lead === IF ? '' : lead), ...(lead === IF ? pastAnswers(word, person, 'kdyby').map((a) => join('kdyby', a)) : []));
  for (const other of PAST_PERSONS.filter((p) => p !== person)) {
    const there = pastPerson(other);
    const note = there.label === label && there.form !== form || (['on', 'ona'].includes(person) && ['on', 'ona'].includes(other))
      ? `That is the form for a ${there.form === 'ona' ? 'woman' : 'man'}.` : `That is the “${there.label}” form. Here it is “${little}”.`;
    add(note, ...conditionalAnswers(word, other, lead));
  }
  mistakes.push({ note: lead === IF ? `First “kdy${little}”, then the past form: “${right}”.` : `The past form and “${little}”: “${right}”.`, answers: [], any: true });
  return mistakes;
}

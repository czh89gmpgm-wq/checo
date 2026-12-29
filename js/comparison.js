// Builds the questions about comparing adjectives. No screen code here, so it can be checked in tests.html.
//
// An adjective that can be compared has "comparative": větší (or a list, the usual one first).
// The superlative is always nej- and the comparative: největší. Both end in -í for every gender.
// Adjectives that describe people have "forPeople": true, which decides the sentences.
import { asList } from './data.js';
import { tidy, withoutAccents } from './answers.js';

const frame = (degree, before, after) => ({ degree, before, after });
const PEOPLE = [
  frame('comparative', 'Petr je', 'než Tom'), frame('comparative', 'Eva je', 'než já'), frame('comparative', 'Můj bratr je', 'než ty'),
  frame('superlative', 'Petr je', 'z nás'), frame('superlative', 'Eva je', 'ze všech'),
];
const THINGS = [
  frame('comparative', 'Tenhle je', 'než tamten'), frame('comparative', 'Tahle je', 'než tamta'), frame('comparative', 'Tohle je', 'než tamto'),
  frame('superlative', 'Tenhle je', 'ze všech'), frame('superlative', 'Tohle je', 'na světě'),
];
export const comparisonFrames = (word) => (word.forPeople ? PEOPLE : THINGS);

export const comparisonAnswers = (word, degree) => asList(word.comparative).map((form) => (degree === 'superlative' ? `nej${form}` : form));

// Also right: repeating the rest of the sentence.
export const comparisonAccepted = (word, f) => comparisonAnswers(word, f.degree).flatMap((a) =>
  [a, `${a} ${f.after}`, `${f.before} ${a}`, `${f.before} ${a} ${f.after}`]);

const IRREGULAR = ['dobrý', 'špatný', 'zlý', 'velký', 'malý', 'vysoký', 'dlouhý'];

// How the comparative is made, for example "“nový” changes to “novější”. Most adjectives take -ejší or -ější."
export function comparisonRule(word) {
  const [form] = asList(word.comparative);
  const change = `“${word.cs}” changes to “${form}”.`;
  if (IRREGULAR.includes(word.cs)) return `${change} This one is irregular.`;
  if (/[eě]jší$/.test(form)) {
    const sound = word.cs.match(/(sk|ck|r)ý$/)?.[1];
    const becomes = { sk: 'št', ck: 'čt', r: 'ř' }[sound];
    return `${change} ${sound && new RegExp(`${becomes}[eě]jší$`).test(form) ? `“${sound}” becomes “${becomes}”.` : 'Most adjectives take -ejší or -ější.'}`;
  }
  return `${change} ${form.endsWith('čí') ? 'Some adjectives in -ký take -čí.' : 'A small group takes only -ší.'}`;
}

// Common mistakes, each with the explanation that is shown. The last one is for any other answer.
export function comparisonMistakes(word, f) {
  const plain = (text) => withoutAccents(tidy(text));
  const accepted = comparisonAccepted(word, f).map(plain);
  const mistakes = [];
  const add = (note, ...answers) => mistakes.push({
    note,
    answers: answers.flatMap((a) => [a, `${a} ${f.after}`, `${f.before} ${a} ${f.after}`]).filter((a) => !accepted.includes(plain(a))),
  });
  const right = comparisonAnswers(word, f.degree)[0];
  const forms = asList(word.comparative);
  const rule = comparisonRule(word);
  const nej = `For “the most” add nej-: “nej${forms[0]}”.`;
  add(`Czech changes the ending instead of adding “more” or “most”: “${right}”.`, ...['víc', 'více', 'nejvíc', 'nejvíce'].map((more) => `${more} ${word.cs}`));
  if (f.degree === 'superlative') {
    add(nej, ...forms);
    add(`nej- goes with the comparative: “${forms[0]}”, “${right}”.`, `nej${word.cs}`);
    add(`That is the basic form. ${rule} Then add nej-.`, word.cs);
    mistakes.push({ note: `${rule} Then add nej-.`, answers: [], any: true });
  } else {
    add('With “než” (than) there is no nej-, which means “the most”.', ...forms.map((form) => `nej${form}`));
    add(`That is the basic form. ${rule}`, word.cs);
    mistakes.push({ note: rule, answers: [], any: true });
  }
  return mistakes;
}

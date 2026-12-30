// The coloured panel after an answer: says clearly if it was right, and why.
import { el, keepEndings } from '../core/dom.js';
import { asList, english, genderClass, GENDERS, GENDER_NAMES, PERSON_LABELS } from '../core/data.js';
import { capital } from '../core/text.js';
import { tidy, plain, accentMarks, explain } from '../core/answers.js';
import { pastPerson, pastAnswers } from '../grammar/past.js';
import { caseReason, caseAnswers } from '../grammar/cases.js';
import { conditionalAnswers, IF } from '../grammar/conditional.js';
import { comparisonAnswers, comparisonRule } from '../grammar/comparison.js';
import { aspectReason, pairOf } from '../grammar/pairs.js';
import { gapReason } from '../grammar/gaps.js';
import { orderNote } from '../exercises/order.js';
import { speakerButton } from './speaker.js';

const RESULTS = {
  right: { icon: '✓', title: 'Correct!' },
  accents: { icon: '✓', title: 'Good! Mind the accents' },
  wrong: { icon: '✕', title: 'Not quite' },
};

const small = (text) => el('p', { class: 'small' }, text);
const genderChip = (word) => el('span', { class: `chip bg-${word.gender}`, lang: 'en', title: GENDERS[word.gender] }, word.gender);

// The letters of the answer, with the ones that were missed underlined.
const markAccents = (answer, typed) => accentMarks(answer, typed).map(([letter, differs]) => (differs ? el('mark', {}, letter) : letter));

// ---- What the panel shows for each type of question
//
// Each function gets the question, the accepted answer that was closest and what was typed. It returns:
//   answer         the solution                  before, after  what is written around it
//   meaning        the line under it             also           other answers that are right too
//   usual          a more usual answer           reason         why, always shown
//   sentence       the solution as a sentence, when it is not just before + answer + after
//   typedPart      the part of the typed text to compare with the answer
//   hideGender     true if the gender would only confuse

const others = (forms, answer) => forms.filter((form) => form !== answer);

// Typing the whole sentence is fine too. These find the part of it that is the answer.
const hasWords = (text, words) => ` ${text} `.includes(` ${words} `);
const lastWords = (typed, answer) => typed.trim().split(/\s+/).slice(-answer.split(' ').length).join(' ');
function partLike(typed, answer) {
  const words = typed.split(/\s+/), size = answer.split(' ').length;
  const parts = words.map((_, i) => words.slice(i, i + size).join(' '));
  return parts.find((part) => plain(part) === plain(answer)) ?? typed;
}

// "infinitive" and the types like it: a form was shown, and its infinitive was asked.
const infinitiveOf = (describe) => ({ word, form, person }, found) =>
  ({ answer: found, meaning: `${english(word)}. “${form}” is the ${describe(person)} form` });

// The tenses show the whole sentence: "Včera jsem dělal". allForms gives every right variant.
const markSpoken = (form) => (form.includes('bysme') ? `${form} (spoken)` : form);
const tense = (allForms) => ({ word, person, lead }, found) => {
  const meaning = `${word.cs}, ${english(word)}`;
  const also = others(allForms(word, person, lead), found).map(markSpoken);
  if (lead === IF) return { answer: found, sentence: capital(found), meaning, also };
  // The person or the lead can be typed too: "já dělal bych", "Zítra bych dělal".
  const startTyped = found.startsWith(`${lead || pastPerson(person)?.label} `);
  return {
    answer: found, meaning,
    before: lead && !found.startsWith(lead) ? `${lead} ` : '',
    also: startTyped ? [] : also,
  };
};

const translation = ({ word, direction }, found) => ({
  answer: direction === 'en-cs' ? found : word.cs,
  meaning: english(word),
  also: direction === 'en-cs' ? others([word.cs, ...asList(word.csAlso)], found) : [],
});

// A sentence with a gap. The answer is only what goes in the gap.
function inGap({ frame }, found, typed) {
  const answer = frame.answers.find((form) => hasWords(tidy(found), tidy(form)));
  return { answer, before: frame.before, after: frame.after, also: others(frame.answers, answer), typedPart: partLike(typed, answer) };
}

const DESCRIBE = {
  write: translation,
  choice: translation,
  gender: ({ word }) => ({ answer: word.cs, meaning: `${english(word)}. ${GENDER_NAMES[word.gender]}` }),

  conjugate: ({ word, person }, found) => ({
    answer: found, before: `${PERSON_LABELS[person]} `, meaning: `${word.cs}, ${english(word)}`,
    also: others(asList(word.present[person]), found),
  }),
  past: tense(pastAnswers),
  future: tense(() => []),
  conditional: tense(conditionalAnswers),

  infinitive: infinitiveOf((person) => PERSON_LABELS[person]),
  pastInfinitive: infinitiveOf((person) => `past, ${person}`),
  futureInfinitive: infinitiveOf((person) => `future, ${PERSON_LABELS[person]}`),

  case: (question, found, typed) => {
    const { word, frame } = question;
    const before = `${frame.before} `;
    const answer = question.accepted.find((form) => [form, before + form, `${frame.cause} ${form}`].includes(found));
    const forms = caseAnswers(word, frame);
    // In the locative the first variant is the usual one: v kině rather than v kinu.
    const locative = frame.case === 'loc';
    return {
      answer, before, meaning: `${word.cs}, ${english(word)}. ${caseReason(frame)}.`,
      also: locative ? [] : others(forms, answer),
      usual: locative && forms[0] !== answer && forms[0],
      typedPart: lastWords(typed, answer),
    };
  },
  comparison: ({ word, frame }, found, typed) => {
    const forms = comparisonAnswers(word, frame.degree);
    const answer = forms.find((form) => hasWords(found, form));
    return {
      answer, before: `${frame.before} `, after: ` ${frame.after}`, meaning: `${word.cs}, ${english(word)}`,
      also: others(forms, answer), typedPart: partLike(typed, answer),
    };
  },
  baseForm: ({ word }, found) => ({ answer: found, meaning: `${english(word)}. ${comparisonRule(word)}` }),
  partner: ({ word }, found) => ({ answer: found, meaning: `${english(word)}. The pair: ${pairOf(word).join(', ')}` }),
  aspect: (question, found, typed) => ({ ...inGap(question, found, typed), reason: aspectReason(question.word, question.frame) }),
  gap: (question, found, typed) => ({
    ...inGap(question, found, typed),
    reason: gapReason(question.word, question.frame),
    hideGender: question.frame.topic === 'voc',
  }),
};

// ---- The panel

// czech: the text that the speaker button reads. onNext(ok) goes to the next question.
function panel({ status, title = RESULTS[status].title, content, czech, onNext }) {
  const button = el('button', { class: 'primary', type: 'button', onclick: () => onNext(status !== 'wrong') }, 'Continue');
  const box = el('div', { class: `result ${status}` },
    el('div', { class: 'result-row' },
      el('div', { class: 'result-text', role: 'status' },
        el('p', { class: 'result-title' }, el('span', { 'aria-hidden': 'true' }, `${RESULTS[status].icon} `), title),
        content),
      speakerButton(czech)),
    button);
  return { box, button };
}
const solution = (text, chip) => el('p', { class: 'solution', lang: 'cs' }, el('span', { class: 'solution-text' }, text), chip);

function answerPanel(question, { status, answer: found, typed = '' }, onNext) {
  const { word } = question;
  const { answer, before = '', after = '', meaning, also = [], usual, reason, sentence, typedPart = typed, hideGender } = DESCRIBE[question.type](question, found, typed);
  const czech = sentence ?? before + answer + after;
  const mistake = status === 'wrong' && explain(typed, question.mistakes);
  return panel({
    status, czech, onNext,
    content: [
      solution(status === 'accents' ? [before, markAccents(answer, typedPart), after] : czech, word.gender && !hideGender && genderChip(word)),
      meaning && el('p', {}, meaning),
      also.length > 0 && small(`Also right: ${also.join(', ')}`),
      usual && small(`More usual: ${usual}`),
      mistake && el('p', { class: 'note' }, keepEndings(mistake)),
      reason && el('p', { class: mistake ? null : 'note' }, keepEndings(reason)),
      status === 'wrong' && typed && small(`You wrote: ${typed}`),
    ],
  });
}

function heardPanel({ word, sound }, { status, spelling, answer, typed }, onNext) {
  const letters = (text) => tidy(text).replace(/\P{L}/gu, '').length;
  const canMark = status === 'accents' && letters(typed) === letters(answer);
  return panel({
    status, title: spelling ? 'Good! Mind the spelling' : undefined, czech: answer, onNext,
    content: [
      solution(canMark ? markAccents(answer, typed) : answer, !sound.sentence && word.gender && genderChip(word)),
      el('p', {}, sound.en ?? english(word)),
      spelling && el('p', { class: 'note' }, 'It sounds the same, but it is written like this.'),
      (spelling || status === 'wrong') && typed && small(`You wrote: ${typed}`),
    ],
  });
}

// words: the order that was given, only if it was wrong.
function orderPanel({ sentence }, { status, answer, typed, words }, onNext) {
  return panel({
    status, czech: answer, onNext,
    content: [
      solution(answer),
      status === 'right' && answer !== sentence.cs && small(`More usual: ${sentence.cs}`),
      words && el('p', { class: 'note' }, orderNote(sentence, words)),
      words && small(`Your order: ${typed}`),
    ],
  });
}

// Shows the panel for an outcome: { status, answer, typed } and what each type adds.
export function showResult(question, outcome, place, onNext) {
  const make = { listen: heardPanel, order: orderPanel }[question.type] ?? answerPanel;
  const { box, button } = make(question, outcome, onNext);
  place.replaceChildren(box);
  button.focus({ preventScroll: true });
  box.scrollIntoView({ block: 'nearest' });
}

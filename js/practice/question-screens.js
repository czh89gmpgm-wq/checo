// The screen of each type of question.
//
// Each function gets a question and what to do with it:
//   answer(outcome, place)  shows the result panel in that place. The outcome is { status, answer, typed… }
//   next(ok)                goes on without a panel (only the cards)
//   skip                    leaves out the listening questions, or null if there is nothing else to do
// It returns { instruction, content, start }: start runs once the question is on screen.
import { el } from '../core/dom.js';
import { asList, english, genderClass, GENDERS, GENDER_NAMES, PERSON_LABELS } from '../core/data.js';
import { checkAnswer, dropPronoun } from '../core/answers.js';
import { pastPerson } from '../grammar/past.js';
import { IF } from '../grammar/conditional.js';
import { WHICH } from '../grammar/pairs.js';
import { gapMeaning, gapInstruction } from '../grammar/gaps.js';
import { questionText, answerText, shuffle } from '../exercises/questions.js';
import { checkHeard } from '../exercises/listening.js';
import { pieces, checkOrder } from '../exercises/order.js';
import { speakerButton } from './speaker.js';
import { accentRow } from './accents.js';

const newFooter = () => el('div', { class: 'footer' });
const czechText = (text) => el('span', { class: 'person', lang: 'cs' }, text);

// ---- The top of the question

// The line under the big text. The types that are not here have none.
const everyMeaning = ({ word }) => english(word);
const withoutHint = ({ word }) => asList(word.en).join(', '); // the hint would give the verb away
const MEANING = {
  conjugate: everyMeaning, past: everyMeaning, future: everyMeaning, conditional: everyMeaning,
  comparison: everyMeaning, case: everyMeaning,
  aspect: withoutHint, partner: withoutHint,
  gap: ({ word, frame }) => gapMeaning(word, frame),
};

// The Czech text on show, as it is read aloud. Null if the question is in English or has to be heard.
const showsCzech = ({ type, direction }) => direction !== 'en-cs' && !['order', 'listen'].includes(type);
export const spokenText = (question) => (showsCzech(question) ? questionText(question).replaceAll(' / ', ', ') : null);

function promptFor(question) {
  const { type, word, direction } = question;
  const czech = showsCzech(question);
  const coloured = direction === 'cs-en' || type === 'case';
  const meaning = MEANING[type];
  return el('div', { class: 'prompt' },
    el('h1', { lang: czech ? 'cs' : 'en', class: coloured ? genderClass(word) : null }, questionText(question)),
    meaning && el('p', { class: 'meaning' }, meaning(question)),
    czech && speakerButton(spokenText(question)));
}

// ---- Typing the answer

const WRITE_INSTRUCTIONS = {
  write: ({ answerLang }) => (answerLang === 'cs' ? 'Write it in Czech' : 'Write it in English'),
  listen: () => 'Write what you hear',
  infinitive: () => 'What is the infinitive?',
  pastInfinitive: () => 'What is the infinitive?',
  futureInfinitive: () => 'What is the infinitive?',
  conjugate: () => 'Write the right form',
  past: () => 'Write it in the past tense',
  future: () => 'Write it in the future tense',
  conditional: ({ lead }) => (lead === IF ? 'Write “if…” with kdyby and this verb' : 'Write it in the conditional: would…'),
  comparison: ({ frame }) => (frame.degree === 'superlative' ? 'Finish the sentence: the most…' : 'Finish the sentence: more…'),
  baseForm: () => 'What is the basic form?',
  partner: ({ word }) => `Write the other verb of the pair: ${WHICH[word.aspect]}`,
  aspect: () => 'Which verb of the pair? Finish the sentence',
  gap: ({ frame }) => gapInstruction(frame),
  case: ({ frame }) => (frame.prep ? 'Finish the sentence, with the preposition' : 'Finish the sentence with this word'),
};

// What is written above the text box: who does it, or the sentence with its gap.
const pastCue = ({ person, lead }) => [
  el('p', { class: 'cue' }, czechText(pastPerson(person).label), el('span', {}, `(${pastPerson(person).who})`)),
  leadCue(lead),
];
function leadCue(lead) {
  if (!lead) return null;
  if (lead === IF) return el('p', { class: 'cue' }, el('span', { class: 'person' }, 'If …'), el('span', { lang: 'cs' }, '(kdyby…)'));
  return el('p', { class: 'person', lang: 'cs' }, `${lead} …`);
}
const gapCue = ({ frame }) => el('div', { class: 'gap-sentence' },
  el('p', { class: 'person', lang: 'cs' }, `${frame.before}…${frame.after.replace(/^\.$/, '')}`),
  el('p', { class: 'meaning' }, frame.en));
const CUES = {
  past: pastCue,
  conditional: pastCue,
  future: ({ person, lead }) => [el('p', { class: 'person', lang: 'cs' }, PERSON_LABELS[person]), leadCue(lead)],
  comparison: ({ frame }) => el('p', { class: 'person', lang: 'cs' }, `${frame.before} … ${frame.after}`),
  aspect: gapCue,
  gap: gapCue,
  case: ({ frame }) => el('p', { class: 'cue' },
    czechText(`${frame.before} …`),
    frame.prep && el('span', {}, frame.case === 'loc' ? '(v or na?)' : '(do or na?)')),
};

function correct(question, typed) {
  if (question.type === 'listen') return checkHeard(typed, question.sound.cs);
  return checkAnswer(typed, question.accepted, question.answerLang);
}

function writeScreen(question, { answer, skip }) {
  const { type, person, answerLang } = question;
  const speaker = type === 'listen' && speakerButton(question.sound.cs, { hidden: true });
  const prompt = speaker
    ? el('div', { class: 'prompt' }, speaker, skip && el('button', { class: 'text-button', type: 'button', onclick: skip }, 'Can’t listen now'))
    : promptFor(question);

  const input = el('input', {
    class: 'answer-box', type: 'text', lang: answerLang, 'aria-label': 'Your answer',
    autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done',
    oninput: () => paintCheck(check, Boolean(input.value.trim())),
  });
  const accents = answerLang === 'cs' && accentRow(input);
  const check = el('button', {});
  paintCheck(check, false);
  const footer = newFooter();

  const onsubmit = (event) => {
    event.preventDefault();
    if (input.disabled) return;
    const written = input.value.trim();
    const typed = type === 'conjugate' ? dropPronoun(written, person) : written;
    const outcome = correct(question, typed);
    input.disabled = true;
    input.classList.add(outcome.status);
    check.remove();
    if (accents) accents.remove();
    answer({ ...outcome, typed }, footer);
  };
  const form = el('form', { class: 'answer-form', novalidate: true, onsubmit },
    CUES[type]?.(question),
    el('div', { class: 'answer-line' }, type === 'conjugate' && czechText(PERSON_LABELS[person]), input),
    accents, check);

  return {
    instruction: WRITE_INSTRUCTIONS[type](question),
    content: [prompt, form, footer],
    start: () => {
      input.focus();
      if (speaker) speaker.play(undefined, 'Tap the speaker to listen.');
    },
  };
}

// The same button checks the answer or, while there is none, gives up.
function paintCheck(button, ready) {
  button.textContent = ready ? 'Check' : 'I don\'t know';
  button.className = ready ? 'primary' : 'secondary';
}

// ---- Putting words in order: a tap moves a word to the sentence, and another one takes it back

function orderScreen(question, { answer }) {
  const { sentence } = question;
  const { first, rest, end } = pieces(sentence.cs);
  let mixed = shuffle(rest);
  while (mixed.join() === rest.join()) mixed = shuffle(rest);

  const chosen = []; // the buttons of the words already in the sentence, in order
  const isDone = () => chosen.length === rest.length;
  const line = el('div', { class: 'order-line', lang: 'cs', role: 'group', 'aria-label': 'Your sentence' });
  const tiles = mixed.map((word) => el('button', {
    class: 'tile-word', type: 'button', lang: 'cs',
    onclick: (event) => { chosen.push(event.currentTarget); paint(); },
  }, word));
  const bank = el('div', { class: 'order-bank', role: 'group', 'aria-label': 'Words to use' }, tiles);
  const check = el('button', { type: 'button', onclick: finish });
  const footer = newFooter();

  function paint() {
    line.replaceChildren(
      el('span', { class: 'tile-word given' }, first),
      ...chosen.map((tile) => el('button', {
        class: 'tile-word', type: 'button', 'aria-label': `Take back ${tile.textContent}`,
        onclick: () => { chosen.splice(chosen.indexOf(tile), 1); paint(); tile.focus(); },
      }, tile.textContent)),
      el('span', { class: 'order-end', 'aria-hidden': 'true' }, end));
    tiles.forEach((tile) => { tile.disabled = chosen.includes(tile); });
    paintCheck(check, isDone());
  }

  function finish() {
    const given = chosen.map((tile) => tile.textContent);
    const outcome = isDone() ? checkOrder(sentence, given) : { status: 'wrong', answer: sentence.cs };
    line.classList.add(outcome.status);
    line.querySelectorAll('button').forEach((button) => { button.disabled = true; });
    bank.remove();
    check.remove();
    answer({ ...outcome, words: outcome.status === 'wrong' && isDone() ? given : null }, footer);
  }

  paint();
  return { instruction: 'Put the words in order', content: [promptFor(question), line, bank, check, footer] };
}

// ---- Choosing an answer

// options: [{ content, right, class, lang }]. After a tap the right one turns green, and a wrong one red.
function choicesFor(question, options, answer) {
  const footer = newFooter();
  const buttons = options.map((option) => el('button', {
    class: `choice ${option.class ?? ''}`.trim(), type: 'button', lang: option.lang,
    onclick: (event) => {
      buttons.forEach((button, i) => {
        button.disabled = true;
        if (options[i].right) button.classList.add('right');
      });
      if (!option.right) event.currentTarget.classList.add('wrong');
      answer({ status: option.right ? 'right' : 'wrong', answer: question.word.cs }, footer);
    },
  }, option.content));
  return [promptFor(question), el('div', { class: 'choices' }, buttons), footer];
}

function choiceScreen(question, { answer }) {
  const { word, direction, choices } = question;
  const toEnglish = direction === 'cs-en';
  const options = choices.map((choice) => ({ content: answerText(choice, direction), right: choice === word, lang: toEnglish ? 'en' : 'cs' }));
  return { instruction: toEnglish ? 'What does it mean?' : 'Choose the Czech word', content: choicesFor(question, options, answer) };
}

function genderScreen(question, { answer }) {
  const options = Object.keys(GENDERS).map((gender) => ({
    class: 'gender-choice', right: gender === question.word.gender,
    content: [el('span', { class: `swatch bg-${gender}`, 'aria-hidden': 'true' }, gender), el('span', {}, GENDER_NAMES[gender])],
  }));
  return { instruction: 'What gender is it?', content: choicesFor(question, options, answer) };
}

// ---- Cards: think of the answer, look at it and say if you knew it

function cardScreen(question, { next }) {
  const { word, direction } = question;
  const toCzech = direction === 'en-cs';
  const prompt = promptFor(question);
  const actions = el('div', {});

  const reveal = () => {
    prompt.append(el('div', { class: 'reveal' },
      el('p', { lang: toCzech ? 'cs' : 'en', class: `answer ${(toCzech && genderClass(word)) || ''}` }, answerText(word, direction)),
      toCzech && speakerButton(word.cs),
      word.example && el('p', { class: 'example' },
        el('span', { lang: 'cs' }, word.example.cs), el('span', {}, word.example.en))));
    const knew = el('button', { class: 'primary', type: 'button', onclick: () => next(true) }, 'I knew it');
    actions.replaceChildren(el('div', { class: 'pair' },
      el('button', { class: 'secondary', type: 'button', onclick: () => next(false) }, 'Not yet'), knew));
    knew.focus({ preventScroll: true });
  };
  actions.append(el('button', { class: 'primary', type: 'button', onclick: reveal }, 'Show answer'));

  return { instruction: toCzech ? 'How do you say it in Czech?' : 'What does it mean?', content: [prompt, actions] };
}

const SCREENS = { choice: choiceScreen, gender: genderScreen, order: orderScreen, cards: cardScreen };
export const screenFor = (question) => SCREENS[question.type] ?? writeScreen;

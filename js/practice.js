// The practice screen: shows one question after another and a summary at the end.
import { el, keepEndings } from './dom.js';
import { infoButton } from './info.js';
import { speak, stopSpeaking } from './speech.js';
import { asList, english, GENDERS, PERSON_LABELS } from './data.js';
import { questionText, answerText } from './exercises.js';
import { pastPerson, pastAnswers } from './past.js';
import { caseReason, caseAnswers } from './cases.js';
import { conditionalAnswers, IF } from './conditional.js';
import { comparisonAnswers, comparisonRule } from './comparison.js';
import { aspectReason, pairOf, WHICH } from './pairs.js';
import { gapReason, gapMeaning, gapInstruction } from './gaps.js';
import { checkAnswer, tidy, withoutAccents, dropPronoun, accentMarks, explain, letterVariants } from './answers.js';

const genderClass = (word) => (word.gender ? `g-${word.gender}` : null);
const GENDER_NAMES = Object.fromEntries(Object.entries(GENDERS).map(([g, name]) => [g, name[0].toUpperCase() + name.slice(1)]));

const RESULTS = {
  right: { icon: '✓', title: 'Correct!' },
  accents: { icon: '✓', title: 'Good! Mind the accents' },
  wrong: { icon: '✕', title: 'Not quite' },
};

function speakerButton(text) {
  const note = el('p', { class: 'voice-note', role: 'status' });
  const button = el('button', {
    class: 'round speaker', type: 'button', 'aria-label': `Listen to ${text}`,
    onclick: () => {
      const problem = () => { note.textContent = 'The voice did not start. Close the app completely, open it and try again.'; };
      note.textContent = speak(text, problem) ? '' : 'This device has no Czech voice. You can add one in Settings, Accessibility, under the spoken voices.';
    },
  });
  button.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  return el('div', { class: 'listen' }, button, note);
}

// A row under the text box with the accented versions of the letter just typed.
function accentRow(input) {
  const row = el('div', { class: 'accent-row' });
  const refresh = () => {
    const caret = input.selectionStart ?? input.value.length;
    const variants = letterVariants(input.value[caret - 1]);
    row.replaceChildren(...(variants.length
      ? variants.map((letter) => el('button', {
        type: 'button', class: 'accent', lang: 'cs', 'aria-label': `Change to ${letter}`,
        onmousedown: (event) => event.preventDefault(), // keeps the keyboard open
        onclick: () => {
          input.setRangeText(letter, caret - 1, caret, 'end');
          input.focus();
          refresh();
        },
      }, letter))
      : [el('span', {}, 'Type a plain letter to get its accents here')]));
  };
  for (const name of ['input', 'keyup', 'click']) input.addEventListener(name, refresh);
  refresh();
  return row;
}

// The person or the lead can be typed too: "já dělal bych", "Zítra bych dělal".
const startsWithGiven = ({ person, lead }, answer) => lead !== IF && answer.startsWith(`${lead || pastPerson(person).label} `);
const capital = (text) => text[0].toUpperCase() + text.slice(1);
const sameLetters = (a, b) => withoutAccents(tidy(a)) === withoutAccents(tidy(b));
// The last words of a text, as many as the answer has: typing the whole sentence is also fine.
const lastWords = (typed, answer) => typed.trim().split(/\s+/).slice(-answer.split(' ').length).join(' ');

// The part of a text with the same letters as the answer.
const partLike = (typed, answer) => {
  const words = typed.split(/\s+/), size = answer.split(' ').length;
  return words.map((_, i) => words.slice(i, i + size).join(' ')).find((part) => sameLetters(part, answer)) ?? typed;
};

// The topic of a question, so the "i" panel opens its rules.
const topicOf = ({ type, frame }) => (type === 'case' ? frame.case : type === 'gap' ? frame.topic
  : { infinitive: 'present', conjugate: 'present', pastInfinitive: 'past', futureInfinitive: 'future', baseForm: 'comparison', partner: 'pairs', aspect: 'pairs' }[type] ?? type);

// show(...) paints a screen. onAnswer(question, ok) hears every first answer, not the second tries.
// onExit and onAgain say what the closing buttons do.
export function startPractice({ questions, show, onAnswer = () => {}, onFinish, onExit, onAgain }) {
  const queue = [...questions];
  const missed = [];
  let position = 0;

  const exit = () => { stopSpeaking(); onExit(); };

  function next(question, ok) {
    if (!question.retry) onAnswer(question, ok);
    if (!ok && !question.retry) {
      missed.push(question);
      queue.push({ ...question, retry: true }); // one more try at the end
    }
    stopSpeaking();
    position++;
    if (position < queue.length) showQuestion(queue[position]);
    else showSummary();
  }

  function frame(question, instruction, ...content) {
    show(`practice type-${question.type}${question.accepted ? ' typed' : ''}`,
      el('div', { class: 'practice-top' },
        el('button', { class: 'round', type: 'button', 'aria-label': 'Stop practising', onclick: exit }, '✕'),
        el('progress', { max: queue.length, value: position, 'aria-label': 'Progress' }),
        infoButton(topicOf(question))),
      el('p', { class: 'instruction' }, question.retry ? `Once more: ${instruction}` : instruction),
      ...content);
  }

  function promptFor(question) {
    const czech = question.direction !== 'en-cs';
    return el('div', { class: 'prompt' },
      el('h1', { lang: czech ? 'cs' : 'en', class: question.direction === 'cs-en' || question.type === 'case' ? genderClass(question.word) : null },
        questionText(question)),
      ['conjugate', 'past', 'future', 'conditional', 'comparison', 'case', 'aspect', 'partner', 'gap'].includes(question.type) && el('p', { class: 'meaning' }, question.type === 'gap' ? gapMeaning(question.word, question.frame) : ['aspect', 'partner'].includes(question.type) ? asList(question.word.en).join(', ') : english(question.word)),
      czech && speakerButton(questionText(question).replaceAll(' / ', ', ')));
  }

  // The coloured panel that says clearly if the answer was right.
  function resultPanel(question, { status, answer, typed = '' }) {
    const { word, type, person } = question;
    const { icon, title } = RESULTS[status];
    // In these tenses the whole sentence is shown: "Včera jsem dělal".
    const tense = ['past', 'future', 'conditional'].includes(type);
    // The sentences with a gap are shown too. The answer is the form alone, without what was given.
    const comparing = type === 'comparison';
    const pair = type === 'aspect' || type === 'gap';
    const inSentence = type === 'case' || comparing || pair;
    const given = pair ? question.frame.before : inSentence ? `${question.frame.before} ` : '';
    const end = comparing ? ` ${question.frame.after}` : pair ? question.frame.after : '';
    if (comparing) answer = comparisonAnswers(word, question.frame.degree).find((a) => ` ${answer} `.includes(` ${a} `));
    else if (pair) answer = question.frame.answers.find((a) => ` ${tidy(answer)} `.includes(` ${tidy(a)} `));
    else if (inSentence) answer = question.accepted.find((a) => answer === a || answer === given + a || answer === `${question.frame.cause} ${a}`);
    const start = inSentence ? given : tense && question.lead && question.lead !== IF && !answer.startsWith(question.lead) ? `${question.lead} ` : '';
    const solution = tense || inSentence ? start + (question.lead === IF ? capital(answer) : answer) + end : type === 'conjugate' ? `${PERSON_LABELS[person]} ${answer}` : word.cs;
    const meaning = type === 'infinitive'
      ? `${english(word)}. “${question.form}” is the ${PERSON_LABELS[person]} form`
      : type === 'pastInfinitive' ? `${english(word)}. “${question.form}” is the past, ${person} form`
      : type === 'futureInfinitive' ? `${english(word)}. “${question.form}” is the future, ${PERSON_LABELS[person]} form`
      : comparing ? `${word.cs}, ${english(word)}`
      : pair ? null // the English is already above
      : type === 'partner' ? `${english(word)}. The pair: ${pairOf(word).join(', ')}`
      : type === 'baseForm' ? `${english(word)}. ${comparisonRule(word)}`
      : inSentence ? `${word.cs}, ${english(word)}. ${caseReason(question.frame)}.`
      : type === 'conjugate' || tense ? `${word.cs}, ${english(word)}`
      : type === 'gender' ? `${english(word)}. ${GENDER_NAMES[word.gender]}` : english(word);
    // Another accepted word was typed, for example a synonym.
    const czech = question.answerLang === 'cs' && type !== 'conjugate' && !tense && !inSentence ? answer : solution;
    const marked = status === 'accents'
      ? accentMarks(answer, comparing || pair ? partLike(typed, answer) : inSentence ? lastWords(typed, answer) : typed).map(([letter, differs]) => (differs ? el('mark', {}, letter) : letter))
      : null;
    const note = status === 'wrong' && (tense || inSentence) && explain(typed, question.mistakes);
    // In the locative the first variant is the usual one: v kině rather than v kinu.
    const locative = type === 'case' && question.frame.case === 'loc';
    const usual = locative && caseAnswers(word, question.frame)[0] !== answer && caseAnswers(word, question.frame)[0];
    const variants = pair ? question.frame.answers.filter((form) => form !== answer)
      : comparing ? comparisonAnswers(word, question.frame.degree).filter((form) => form !== answer)
      : type === 'conditional' ? conditionalAnswers(word, person, question.lead).filter((form) => form !== answer && !startsWithGiven(question, answer))
        .map((form) => (/bysme/.test(form) ? `${form} (spoken)` : form))
      : inSentence ? !locative && caseAnswers(word, question.frame).filter((form) => form !== answer)
      : type === 'past' ? pastAnswers(word, person, question.lead).filter((form) => form !== answer && !startsWithGiven(question, answer))
      : type === 'conjugate' ? asList(word.present[person]).filter((form) => form !== answer)
      : question.direction === 'en-cs' && [word.cs, ...asList(word.csAlso)].filter((form) => form !== answer);

    const button = el('button', { class: 'primary', type: 'button', onclick: () => next(question, status !== 'wrong') }, 'Continue');
    const panel = el('div', { class: `result ${status}` },
      el('div', { class: 'result-row' },
        el('div', { class: 'result-text', role: 'status' },
          el('p', { class: 'result-title' }, el('span', { 'aria-hidden': 'true' }, `${icon} `), title),
          el('p', { class: 'solution', lang: 'cs' },
            el('span', { class: 'solution-text' }, marked && (type === 'conjugate' ? `${PERSON_LABELS[person]} ` : start), marked ?? czech, marked && end),
            word.gender && !(type === 'gap' && question.frame.topic === 'voc') && el('span', { class: `chip bg-${word.gender}`, lang: 'en', title: GENDERS[word.gender] }, word.gender)),
          meaning && el('p', {}, meaning),
          variants?.length > 0 && el('p', { class: 'small' }, `Also right: ${variants.join(', ')}`),
          usual && el('p', { class: 'small' }, `More usual: ${usual}`),
          note && el('p', { class: 'note' }, keepEndings(note)),
          pair && el('p', { class: note ? null : 'note' }, keepEndings((type === 'gap' ? gapReason : aspectReason)(word, question.frame))),
          status === 'wrong' && typed && el('p', { class: 'small' }, `You wrote: ${typed}`)),
        speakerButton(czech)),
      button);
    return { panel, button };
  }

  function showResult(question, outcome, place) {
    const { panel, button } = resultPanel(question, outcome);
    place.replaceChildren(panel);
    button.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'nearest' });
  }

  function showWrite(question) {
    const { type, person, answerLang } = question;
    const instruction = {
      write: answerLang === 'cs' ? 'Write it in Czech' : 'Write it in English',
      infinitive: 'What is the infinitive?',
      conjugate: 'Write the right form',
      past: 'Write it in the past tense',
      pastInfinitive: 'What is the infinitive?',
      future: 'Write it in the future tense',
      futureInfinitive: 'What is the infinitive?',
      conditional: question.lead === IF ? 'Write “if…” with kdyby and this verb' : 'Write it in the conditional: would…',
      comparison: question.frame?.degree === 'superlative' ? 'Finish the sentence: the most…' : 'Finish the sentence: more…',
      baseForm: 'What is the basic form?',
      partner: `Write the other verb of the pair: ${WHICH[question.word.aspect]}`,
      aspect: 'Which verb of the pair? Finish the sentence',
      gap: question.frame && type === 'gap' ? gapInstruction(question.frame) : '',
      case: question.frame?.prep ? 'Finish the sentence, with the preposition' : 'Finish the sentence with this word',
    }[type];

    const input = el('input', {
      class: 'answer-box', type: 'text', lang: answerLang, 'aria-label': 'Your answer',
      autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done',
      oninput: () => { check.textContent = input.value.trim() ? 'Check' : 'I don\'t know'; check.className = input.value.trim() ? 'primary' : 'secondary'; },
    });
    const check = el('button', { class: 'secondary' }, 'I don\'t know');
    const footer = el('div', { class: 'footer' });
    const accents = answerLang === 'cs' && accentRow(input);

    const form = el('form', {
      class: 'answer-form', novalidate: true,
      onsubmit: (event) => {
        event.preventDefault();
        if (input.disabled) return;
        const typed = input.value.trim();
        const outcome = checkAnswer(person && type === 'conjugate' ? dropPronoun(typed, person) : typed, question.accepted, answerLang);
        input.disabled = true;
        input.classList.add(outcome.status);
        check.remove();
        if (accents) accents.remove();
        showResult(question, { ...outcome, typed: type === 'conjugate' ? dropPronoun(typed, person) : typed }, footer);
      },
    },
    (type === 'past' || type === 'conditional') && el('p', { class: 'cue' },
      el('span', { class: 'person', lang: 'cs' }, pastPerson(person).label), el('span', {}, `(${pastPerson(person).who})`)),
    type === 'future' && el('p', { class: 'person', lang: 'cs' }, PERSON_LABELS[person]),
    type === 'comparison' && el('p', { class: 'person', lang: 'cs' }, `${question.frame.before} … ${question.frame.after}`),
    (type === 'aspect' || type === 'gap') && el('div', { class: 'gap-sentence' },
      el('p', { class: 'person', lang: 'cs' }, `${question.frame.before}…${question.frame.after.replace(/^\.$/, '')}`),
      el('p', { class: 'meaning' }, question.frame.en)),
    type === 'case' && el('p', { class: 'cue' },
      el('span', { class: 'person', lang: 'cs' }, `${question.frame.before} …`),
      question.frame.prep && el('span', {}, question.frame.case === 'loc' ? '(v or na?)' : '(do or na?)')),
    question.lead === IF && el('p', { class: 'cue' }, el('span', { class: 'person' }, 'If …'), el('span', { lang: 'cs' }, '(kdyby…)')),
    ['past', 'future', 'conditional'].includes(type) && question.lead && question.lead !== IF && el('p', { class: 'person', lang: 'cs' }, `${question.lead} …`),
    el('div', { class: 'answer-line' },
      type === 'conjugate' && el('span', { class: 'person', lang: 'cs' }, PERSON_LABELS[person]), input),
    accents, check);

    frame(question, instruction, promptFor(question), form, footer);
    input.focus();
  }

  function showChoice(question) {
    const { word, direction, choices } = question;
    const footer = el('div', { class: 'footer' });
    const buttons = choices.map((choice) => {
      const button = el('button', {
        class: 'choice', type: 'button', lang: direction === 'cs-en' ? 'en' : 'cs',
        onclick: () => {
          const ok = choice === word;
          buttons.forEach((b) => { b.disabled = true; });
          buttons[choices.indexOf(word)].classList.add('right');
          if (!ok) button.classList.add('wrong');
          showResult(question, { status: ok ? 'right' : 'wrong', answer: word.cs }, footer);
        },
      }, answerText(choice, direction));
      return button;
    });
    frame(question, direction === 'cs-en' ? 'What does it mean?' : 'Choose the Czech word',
      promptFor(question), el('div', { class: 'choices' }, buttons), footer);
  }

  function showGender(question) {
    const { word } = question;
    const footer = el('div', { class: 'footer' });
    const genders = Object.keys(GENDERS);
    const buttons = genders.map((gender) => {
      const button = el('button', {
        class: 'choice gender-choice', type: 'button',
        onclick: () => {
          const ok = gender === word.gender;
          buttons.forEach((b) => { b.disabled = true; });
          buttons[genders.indexOf(word.gender)].classList.add('right');
          if (!ok) button.classList.add('wrong');
          showResult(question, { status: ok ? 'right' : 'wrong', answer: word.cs }, footer);
        },
      },
      el('span', { class: `swatch bg-${gender}`, 'aria-hidden': 'true' }, gender),
      el('span', {}, GENDER_NAMES[gender]));
      return button;
    });
    frame(question, 'What gender is it?', promptFor(question), el('div', { class: 'choices' }, buttons), footer);
  }

  function showCard(question) {
    const { word, direction } = question;
    const czech = direction === 'en-cs';
    const prompt = promptFor(question);
    const actions = el('div', {});
    actions.append(el('button', {
      class: 'primary', type: 'button',
      onclick: () => {
        prompt.append(el('div', { class: 'reveal' },
          el('p', { lang: czech ? 'cs' : 'en', class: `answer ${(czech && genderClass(word)) || ''}` }, answerText(word, direction)),
          czech && speakerButton(word.cs),
          word.example && el('p', { class: 'example' },
            el('span', { lang: 'cs' }, word.example.cs), el('span', {}, word.example.en))));
        const knew = el('button', { class: 'primary', type: 'button', onclick: () => next(question, true) }, 'I knew it');
        actions.replaceChildren(el('div', { class: 'pair' },
          el('button', { class: 'secondary', type: 'button', onclick: () => next(question, false) }, 'Not yet'), knew));
        knew.focus({ preventScroll: true });
      },
    }, 'Show answer'));
    frame(question, czech ? 'How do you say it in Czech?' : 'What does it mean?', prompt, actions);
  }

  function showQuestion(question) {
    if (question.type === 'cards') showCard(question);
    else if (question.type === 'choice') showChoice(question);
    else if (question.type === 'gender') showGender(question);
    else showWrite(question);
  }

  function showSummary() {
    const right = questions.length - missed.length;
    const words = [...new Set(missed.map((q) => q.word))];
    const streak = onFinish?.();
    show('summary',
      el('header', { class: 'top' },
        el('div', { class: 'top-row' }, el('h1', {}, missed.length ? 'Session done' : 'All correct!'), infoButton()),
        el('p', {}, `${right} of ${questions.length} right first time`)),
      streak,
      words.length > 0 && el('h2', { class: 'list-title' }, 'Worth another look'),
      words.length > 0 && el('ul', { class: 'words' }, words.map((word) =>
        el('li', { class: 'word word-main' },
          el('strong', { lang: 'cs', class: genderClass(word) }, word.cs),
          el('span', {}, english(word))))),
      el('div', { class: 'bar' },
        el('div', { class: 'pair' },
          el('button', { class: 'secondary', type: 'button', onclick: exit }, 'Done'),
          el('button', { class: 'primary', type: 'button', onclick: onAgain }, 'Keep going'))));
  }

  showQuestion(queue[0]);
}

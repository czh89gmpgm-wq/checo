// What can be listened to, and how an answer written by ear is corrected.
// No screen code here, so it can be checked in tests.html.
import { asList } from '../core/data.js';
import { checkAnswer, tidy, withoutAccents } from '../core/answers.js';
import { TOPICS } from '../grammar/topics.js';
import { capital } from '../core/text.js';

const PAIRS = 12; // the lesson that teaches the verb pairs
const MAX_WORDS = 7;

const whole = ({ before, after, answers, en }) => ({ cs: capital(`${before}${asList(answers)[0]}${after}`), en });

// The sentences of a word that are good to listen to: short, without figures, and only what the book has taught by a lesson.
export function sentencesOf(word, level = Infinity) {
  const list = [
    ...(word.example ? [word.example] : []),
    ...(word.gaps ?? []).filter((gap) => TOPICS[gap.topic].lesson <= level).map(whole),
    ...(level >= PAIRS ? word.sentences ?? [] : []).map(whole),
    ...(word.order ?? []).filter((s) => s.lesson <= level),
  ].filter(({ cs }) => !/\d/.test(cs) && cs.split(' ').length <= MAX_WORDS);
  return [...new Map(list.map(({ cs, en }) => [cs, { cs, en, sentence: true }])).values()];
}

// The word on its own.
export const alone = (word) => ({ cs: word.cs, en: null });

const VOICED = 'bvdďzžgh', VOICELESS = 'pftťsškx'; // the same sound with and without voice, in the same place. x is “ch”.
const SILENT = `${VOICELESS}cč`;

// How a text sounds, so two spellings of the same sound compare equal: být and bít, led and let, z Brna and s Brna.
export function soundOf(text) {
  const words = tidy(text).replace(/mě/g, 'mně').replace(/ů/g, 'ú').replace(/ý/g, 'í').replace(/y/g, 'i')
    .replace(/x/g, 'ks').replace(/ch/g, 'x').split(' ');
  return words.map((word) => {
    const letters = [...word.replace(/^js/, 's')];
    for (let i = letters.length - 1; i >= 0; i--) {
      const next = letters[i + 1];
      if (VOICED.includes(letters[i]) && (!next || SILENT.includes(next))) letters[i] = VOICELESS[VOICED.indexOf(letters[i])];
      else if (next && next !== 'v' && VOICED.includes(next) && VOICELESS.includes(letters[i])) letters[i] = VOICED[VOICELESS.indexOf(letters[i])];
    }
    return withoutAccents(letters.join('')).replace(/(.)\1/g, '$1');
  }).join(' ');
}

// Like checkAnswer. "spelling" says that it was heard well but is written in another way.
export function checkHeard(typed, answer) {
  const result = checkAnswer(typed, [answer]);
  return result.status === 'wrong' && tidy(typed) && soundOf(typed) === soundOf(answer) ? { status: 'accents', answer, spelling: true } : result;
}

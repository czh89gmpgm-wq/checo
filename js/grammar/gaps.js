// Sentences with a gap that belong to one word: pronouns (já, mě, mi), líbit se, commands, counting…
// No screen code here, so it can be checked in tests.html.
//
// Some are written in the lessons, in the "gaps" of a word, and others are built from its forms (see gap-sentences.js).
// All of them look the same:
//   topic          the grammar topic it practises (see topics.js)
//   before, after  what is written around the gap     answers  the right forms, the usual one first
//   en             the sentence in English            title    what is shown instead of the word
//   why            the explanation                    whole    "why" says it all, so nothing is added to it
import { asList, english } from '../core/data.js';
import { capital } from '../core/text.js';
import { commands, wishes, counting, plurals, adjectivePlurals, adjectiveCases } from './gap-sentences.js';

// What is asked in each topic.
const ASKS = {
  liking: 'Which verb? Finish the sentence',
  prepositions: 'Which preposition goes with this verb?',
  imperative: 'Write the command',
  aby: 'Finish the sentence with aby…',
  pronouns: 'Finish the sentence with the right form',
  questions: 'Finish the sentence with the right form',
  voc: 'You are talking to this person',
  whose: 'Whose is it? Finish the sentence',
  plural: 'Finish the sentence with this word',
  plurals: 'Put this word in the plural',
  adjplural: 'Put this adjective in the plural',
  adjcases: 'Finish the sentence with this adjective',
  adverbs: 'Finish the sentence with this adverb',
  reflexive: 'Se or si?',
  passive: 'Finish the sentence with this verb',
  own: 'Finish the sentence with the right form',
  which: 'Finish the sentence with the right form',
  ordinals: 'Finish the sentence with the right form',
  spoken: 'This is how people say it. How do you write it?',
};
export const GAP_TOPICS = Object.keys(ASKS);
export const gapInstruction = (gap) => ASKS[gap.topic];

// All the sentences of a word, those written and those built.
const built = new WeakMap();
export function gapsOf(word) {
  if (!built.has(word)) {
    built.set(word, [
      ...(word.gaps ?? []),
      ...commands(word), ...wishes(word),
      ...counting(word), ...plurals(word),
      ...adjectivePlurals(word), ...adjectiveCases(word),
    ]);
  }
  return built.get(word);
}

// Shown big above the sentence, and the line under it.
export const gapTitle = (word, gap) => gap.title ?? word.cs;
export const gapMeaning = (word, gap) => (gap.title ? null : english(word));

// Why this form: “ke” takes the dative, so “já” becomes “mně”.
export function gapReason(word, gap) {
  const why = capital(gap.why);
  const [form] = gap.answers;
  if (gap.title || gap.whole) return `${why}.`;
  if (form === word.cs) return `${why}, and “${word.cs}” stays the same.`;
  return `${why}, so “${word.cs}” becomes “${form}”.`;
}

// The whole sentence can be typed too.
export const written = ({ before, after }, form) => [
  form,
  `${before}${form}${after}`,
  `${before}${form}`,
  `${form}${after}`,
  `${before.trim().split(' ').at(-1)} ${form}`,
];
export const gapAccepted = (gap) => asList(gap.answers).flatMap((form) => written(gap, form));

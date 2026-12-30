// The usual mistakes in the sentences with a gap, topic by topic, each with its explanation. No screen code here.
import { asList } from '../core/data.js';
import { plain } from '../core/answers.js';
import { reflexive } from '../core/text.js';
import { CASES } from './cases.js';
import { PAST_PERSONS, pastForms } from './past.js';
import { conditionalAnswers, IF } from './conditional.js';
import { gapTitle, gapAccepted, written } from './gaps.js';
import { COMMANDS, abyForms } from './gap-sentences.js';

const POSSESSIVE = [['ův', 'in', 'masculine'], ['ova', 'ina', 'feminine'], ['ovo', 'ino', 'neuter']];

// Adjectives and words like them: který, kterého, kterému…
const hardForms = (cs, soft) => [...['ý', 'á', 'é', 'ého', 'ému', 'ém', 'ým', 'ou', 'ých', 'ými'].map((end) => cs.slice(0, -1) + end), ...(soft ? [soft] : [])];
const otherForms = (word, gap, forms) => [['Right word, but this is another form of it.', forms.filter((form) => !gap.answers.includes(form))]];

// The usual wrong forms of each topic, as [explanation, forms].
const WRONG = {
  prepositions: () => [],
  liking: () => [],
  imperative: (word, gap) => {
    const se = reflexive(word) ? ` ${reflexive(word)}` : ''; // with its space, to put it after a form
    const list = [['That is the infinitive. A command has its own form.', [word.cs]]];
    if (word.imperative) {
      if (gap.who) list.push([`That is the form for ${gap.who === 'ty' ? 'vy' : 'ty'}. Here you talk ${COMMANDS[gap.who][1]}.`, asList(word.imperative[gap.who === 'ty' ? 'vy' : 'ty']).map((form) => form + se)]);
      if (gap.who && gap.answers[0].startsWith('ne') && !word.cs.startsWith('ne')) list.push(['For “don’t”, put ne- in front.', gap.answers.map((form) => form.slice(2))]);
    }
    if (word.present) list.push(['That is the present tense, not a command.', ['ty', 'vy', 'on'].flatMap((p) => asList(word.present[p])).map((form) => form + se)]);
    if (se) list.push([`You forgot “${se.trim()}”.`, gap.answers.map((form) => form.slice(0, -se.length))]);
    return list;
  },
  aby: (word, gap) => {
    if (!gap.person) return [['Here “aby” changes with the person: abych, abys, aby, abychom, abyste, aby.', ['abych', 'abys', 'aby', 'abychom', 'abyste', 'že']]];
    const se = reflexive(word) ? ` ${reflexive(word)}` : '';
    const mains = pastForms(word, gap.person);
    return [
      ['You need “aby”, which goes before the past form.', [...mains, ...mains.map((main) => main + se)]],
      ['That is “kdyby”, which means “if”. Here you need “aby”.', conditionalAnswers(word, gap.person, IF)],
      ...(se && gap.person.startsWith('ty') ? [[`“Abys${se}” becomes “aby${se}s”.`, mains.map((main) => `abys${se} ${main}`)]] : []),
      ...(se ? [[`You forgot “${se.trim()}”: “${gap.answers[0]}”.`, mains.flatMap((main) => gap.answers.map((a) => `${a.split(' ')[0]} ${main}`))]] : []),
      ['After “aby” comes the past form, not the infinitive or the present.', [`${gap.answers[0].split(' ')[0]} ${word.cs}`, `aby ${word.cs}`]],
      ...PAST_PERSONS.filter((p) => p !== gap.person).map((p) => [`That is for another person. Here it is “${gap.answers[0]}”.`, abyForms(word, p)]),
    ];
  },
  voc: (word, gap) => [['That is the basic form. When you call somebody, many names change.', [gapTitle(word, gap)]]],
  whose: (word, gap) => {
    const ends = POSSESSIVE.find((e) => e.slice(0, 2).some((end) => gap.answers[0].endsWith(end)));
    const side = gap.answers[0].endsWith(ends[0]) ? 0 : 1;
    const stem = gap.answers[0].slice(0, -ends[side].length);
    return [
      ['That is the basic form. You need the ending that says whose it is.', [gap.title]],
      ...POSSESSIVE.filter((e) => e !== ends).map((e) => [`That goes with ${e[2]} words, and “${word.cs}” is ${ends[2]}.`, [stem + e[side]]]),
      [`${side ? 'For a man it is -ův, -ova, -ovo. For a woman' : 'For a woman it is -in, -ina, -ino. For a man'}, “${gap.answers[0]}”.`, POSSESSIVE.map((e) => stem + e[1 - side])],
    ];
  },
  plurals: (word, gap) => {
    const { few, many, acc } = word.count;
    return [
      ['That is the singular, for only one.', [word.cs, ...asList(word.cases?.gen)].filter((form) => !gap.answers.includes(form))],
      ...(acc ? [[gap.kase === 'nom' ? 'That is the accusative: “Vidím dva…”. After “to jsou” you need the basic plural.' : 'That is the basic plural: “To jsou…”. After “vidím” and “hledám” you need the accusative.', asList(gap.kase === 'nom' ? acc : few)]] : []),
      ['That is the genitive plural, for 5 and more.', asList(many)],
    ];
  },
  adjplural: (word) => {
    const stem = word.cs.slice(0, -1);
    return word.cs.endsWith('í') ? [] : [
      ['That is the singular, for only one.', [word.cs]],
      ['That is for men and animals: “ti…”.', [word.plural.soft, `${stem}í`]],
      ['That is for feminine words, things, and men and animals in the accusative: “ty…”.', [`${stem}é`]],
      ['That is for neuter words: “ta…”.', [`${stem}á`]],
    ];
  },
  adjcases: (word) => {
    const stem = word.cs.slice(0, -1);
    return word.cs.endsWith('í') ? [
      ['That is the basic form.', [word.cs]],
      ['-ího is the genitive of masculine and neuter words, and the accusative of men and animals.', [`${stem}ího`]],
      ['-ímu is the dative of masculine and neuter words.', [`${stem}ímu`]],
      ['-ím is the locative and the instrumental of masculine and neuter words.', [`${stem}ím`]],
    ] : [
      ['That is the basic form.', [word.cs]],
      ['-á is only for the subject: “nová taška”.', [`${stem}á`]],
      ['-ého is the genitive of masculine and neuter words, and the accusative of men and animals.', [`${stem}ého`]],
      ['-ému is the dative of masculine and neuter words.', [`${stem}ému`]],
      ['-ém is the locative of masculine and neuter words.', [`${stem}ém`]],
      ['-ým is the instrumental of masculine and neuter words.', [`${stem}ým`]],
      ['-ou is the accusative and the instrumental of feminine words.', [`${stem}ou`]],
      ['-é is the genitive, dative and locative of feminine words.', [`${stem}é`]],
      ['That is how people say it. In standard Czech it is written with -é-.', [`${stem}ýho`, `${stem}ýmu`]],
    ];
  },
  adverbs: (word, gap) => {
    const best = word.degrees.map((form) => `nej${form}`);
    return [
      [gap.degree === 'sup' ? 'That is “more”. For “the most” add nej- in front.' : 'With nej- it means “the most”. Here you are comparing two things.', gap.degree === 'sup' ? word.degrees : best],
      [`That is the basic form. You need “${gap.answers[0]}”.`, [word.cs]],
      ['Czech changes the word instead of adding “more” or “most”.', ['víc', 'více', 'nejvíc'].map((more) => `${more} ${word.cs}`)],
    ];
  },
  reflexive: (word, gap) => [[`Here you need “${gap.answers[0]}”.`, [gap.answers[0] === 'se' ? 'si' : 'se']]],
  passive: (word, gap) => [
    ['That is the infinitive. The verb changes with the subject.', [word.cs]],
    ...['on', 'oni', 'ja', 'ty', 'my', 'vy'].map((p) => ['That is the form for another person.', asList(word.present[p])]),
  ],
  own: (word, gap) => [
    ['That says it belongs to somebody else. For your own things, say “svůj”.', ['jeho', 'její', 'jejich']],
    ['In everyday spoken Czech you can hear this too. Here practise “svůj”.', gap.answers.map((form) => form.replace(/^svů/, 'mů').replace(/^sv/, 'm').replace(/^mo?j/, 'moj'))],
    ...otherForms(word, gap, ['svůj', 'svého', 'svému', 'svém', 'svým', 'svoje', 'svoji', 'svojí', 'svou', 'své', 'svá', 'svých', 'svými', 'sví']),
  ],
  which: (word, gap) => [['Only “který” and its forms change like this. “Kdo” and “co” are for questions.', ['kdo', 'co', 'koho', 'komu', 'kom', 'kým']], ...otherForms(word, gap, hardForms(word.cs, 'kteří'))],
  ordinals: (word, gap) => otherForms(word, gap, word.cs.endsWith('í') ? ['', 'ho', 'mu', 'm'].map((end) => word.cs + end) : hardForms(word.cs)),
  spoken: (word, gap) => [['That is the spoken form. In standard Czech it is different.', [gap.title]]],
  plural: (word, gap) => {
    if (!gap.size) return [];
    const other = gap.size === 'few' ? 'many' : 'few';
    return [
      [gap.size === 'few' ? 'That is the genitive plural, for 5 and more.' : 'That is the plural for 2, 3 and 4.', asList(word.count[other])],
      ['That is the singular, for only one.', [word.cs, ...asList(word.cases?.gen)]],
    ];
  },
};

// Common mistakes, each with its explanation.
export function gapMistakes(word, gap) {
  const accepted = gapAccepted(gap).map(plain);
  const mistake = (note, forms) => ({ note, answers: forms.flatMap((form) => written(gap, form)).filter((a) => !accepted.includes(plain(a))) });
  if (WRONG[gap.topic]) return WRONG[gap.topic](word, gap).map(([note, forms]) => mistake(note, forms));
  if (!word.forms) return [];
  const { short, long } = word.forms;
  const all = (forms) => Object.values(forms ?? {}).flatMap(asList);
  return [
    mistake(`That is the basic form.`, [word.cs]),
    ...(short ? [gap.long
      ? mistake('That is the short form. After a preposition you need the long one.', all(short).filter((f) => !all(long).includes(f)))
      : mistake('That is the long form, for after a preposition. Here you need the short one.', all(long).filter((f) => !all(short).includes(f)))] : []),
    ...Object.entries((gap.long || !short ? long : short)).map(([key, forms]) => mistake(`That is the ${CASES[key].label.toLowerCase()}.`, asList(forms))),
  ];
}

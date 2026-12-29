// Sentences with a gap that belong to one word: pronouns (já, mě, mi), líbit se, commands, counting…
// No screen code here, so it can be checked in tests.html.
//
// Some sentences are written in the lessons and others are built here from the forms of the word. A word can have:
//   gaps        written: { topic, before, after, en, why, answers: right forms, title: what is shown instead of the word,
//               whole: "why" says it all }
//   forms       { short, long }, only the pronouns: their forms by case. Long ones go after a preposition.
//   imperative  { ty, vy, from, how }: piš, pište, the form of oni it comes from, and how (see HOW)
//   count       { as, few, many }: studenti (2 to 4), studentů (5 and more). Men and animals also have acc: vidím dva studenty
//   plural      { as, soft }, only the adjectives: the nouns they go with (see NOUNS), and the form for men and animals: malí
//   degrees     only the adverbs: the comparative, rychleji
import { asList, english } from './data.js';
import { tidy, withoutAccents } from './answers.js';
import { CASES } from './cases.js';
import { PAST_PERSONS, pastForms } from './past.js';
import { conditionalAnswers, IF } from './conditional.js';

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

const capital = (text) => text[0].toUpperCase() + text.slice(1);
const reflexive = (word) => word.cs.match(/ (se|si)$/)?.[0] ?? '';
const infinitive = (word) => asList(word.en)[0].replace(/^to /, ''); // in English: come

// ---- Commands: Prosím tě, piš!
const COMMANDS = { ty: ['Prosím tě, ', 'to a friend'], vy: ['Prosím vás, ', 'to several people, or formally'] };
const HOW = {
  ej: ({ from, ty }) => `verbs with -ají or -ejí take -ej: “${from}”, “${ty}”`,
  i: ({ from, ty }) => `take the ending off “${from}”. Two consonants are left, so it adds -i: “${ty}”`,
  cut: ({ from, ty }) => `take the ending off “${from}”${/[ďťň]$/.test(ty) ? ` and make the last letter soft` : ''}: “${ty}”`,
  short: ({ from, ty }) => `take the ending off “${from}”, and the vowel gets shorter: “${ty}”`,
  irregular: ({ ty }) => `this one is irregular: “${ty}”`,
};
function commands(word) {
  if (!word.imperative || word.cs === 'být') return []; // “be!” alone says nothing: its sentences are written
  const { from, how } = word.imperative;
  const [ty] = asList(word.imperative.ty);
  const not = ty.startsWith('ne') && !word.cs.startsWith('ne');
  const bare = not ? ty.slice(2) : ty;
  return Object.entries(COMMANDS).map(([who, [before, note]]) => {
    const forms = asList(word.imperative[who]);
    const last = who === 'ty' ? '' : ty.endsWith('i') ? `. With vy, -i changes to -${forms[0].endsWith('ěte') ? 'ě' : 'e'}te` : '. With vy it adds -te';
    return {
      topic: 'imperative', who, before, after: '!', en: not ? `Say “don’t…” ${note}` : `Say it ${note}`,
      why: HOW[how]({ from, ty: bare }) + last + (not ? '. For “don’t”, put ne- in front' : ''), whole: true,
      answers: forms.map((form) => form + reflexive(word)),
    };
  });
}

// ---- Chci, abys přišel: “I want you to come”.
const WANTS = {
  jaM: ['Maminka chce, ', 'Mum wants me to', 'a man'], jaF: ['Šéf chce, ', 'The boss wants me to', 'a woman'],
  tyM: ['Chci, ', 'I want you to', 'a man'], tyF: ['Chci, ', 'I want you to', 'a woman'],
  on: ['Chci, ', 'I want him to'], ona: ['Chci, ', 'I want her to'], my: ['Učitel chce, ', 'The teacher wants us to'],
  vy: ['Chci, ', 'I want you to', 'several people'], oni: ['Chci, ', 'I want them to'],
};
// The verbs that sound natural in “I want you to…” with nothing after them.
const WANTED = `mluvit pracovat studovat telefonovat komunikovat jít letět učit_se naučit_se číst psát jíst spát vařit uvařit vstávat snídat obědvat večeřet uklízet uklidit nakupovat nakoupit
  tancovat plavat hrát cvičit poslouchat dívat_se sportovat spěchat pospíšit_si odpočívat čekat řídit přijít přijet platit zaplatit cestovat lyžovat bruslit sáňkovat potápět_se opalovat_se koupat_se zůstat běhat
  nastoupit vystoupit odejít odjet vrátit_se zeptat_se ptát_se žehlit luxovat zpívat přestat zavolat volat pomáhat pomoct smát_se zasmát_se zhubnout hubnout vyhrát omluvit_se omlouvat_se obléknout_se svléknout_se sedět trénovat zkusit
  protestovat emigrovat přestěhovat_se poradit_se zamilovat_se oženit_se vdát_se rozvést_se rozejít_se začít bavit_se souhlasit bojovat pokračovat uklidnit_se vejít uzdravit_se zhasnout reagovat poslechnout křičet soustředit_se otočit_se
  odpovědět odpočinout_si najíst_se převléknout_se hlasovat
  změnit_se snažit_se objednat_se povídat_si grilovat programovat klepat rozumět pochopit slavit`.split(/\s+/).map((cs) => cs.replace('_', ' '));
const abyForms = (word, person) => conditionalAnswers(word, person, IF).map((answer) => answer.replace(/^kdy/, 'a'));
function wishes(word) {
  if (!word.past || !WANTED.includes(word.cs)) return [];
  const persons = PAST_PERSONS.filter((p) => !word.only || (word.only === 'women') === ['jaF', 'tyF', 'ona'].includes(p));
  return persons.map((person) => {
    const [before, en, who] = WANTS[person];
    const answers = abyForms(word, person);
    const [aby] = answers[0].split(' ');
    const se = reflexive(word).trim();
    const joined = se && person.startsWith('ty');
    return {
      topic: 'aby', person, before, after: '.', en: `${en} ${infinitive(word)}.${who ? ` (${who})` : ''}`, answers, whole: true,
      why: `when you want somebody else to do something, you say “${joined ? `aby ${se}s` : aby}” and the past form “${pastForms(word, person)[0]}”${joined ? `. “Abys ${se}” becomes “aby ${se}s”` : ''}`,
    };
  });
}

// ---- Counting: tři studenti, pět studentů.
const COUNTS = {
  here: { few: [['Jsou tady tři ', 'There are three here.'], ['Jsou tady čtyři ', 'There are four here.']],
    many: [['Je tady pět ', 'There are five here.'], ['Je tady deset ', 'There are ten here.'], ['Je tady několik ', 'There are several here.'], ['Je tady hodně ', 'There are a lot here.']] },
  money: { few: [['Stojí to tři ', 'It costs three.'], ['Stojí to čtyři ', 'It costs four.']], many: [['Stojí to pět ', 'It costs five.'], ['Stojí to dvacet ', 'It costs twenty.'], ['Stojí to sto ', 'It costs a hundred.']] },
  time: { few: [['Trvá to tři ', 'It takes three.'], ['Trvá to čtyři ', 'It takes four.']], many: [['Trvá to pět ', 'It takes five.'], ['Trvá to deset ', 'It takes ten.'], ['Trvá to několik ', 'It takes several.']] },
};
const counting = (word) => (word.count ? ['few', 'many'].flatMap((size) => COUNTS[word.count.as][size].map(([before, en]) => {
  const answers = asList(word.count[size]);
  const number = before.trim().split(' ').at(-1);
  return { topic: 'plural', size, before, after: '.', en, answers, whole: true,
    why: size === 'few' ? `after 2, 3 and 4 comes the plural: “${number} ${answers[0]}”` : `from 5 up, and after několik and hodně, comes the genitive plural: “${number} ${answers[0]}”` };
})) : []);

// ---- The plural: To jsou studenti. Vidím dva studenty.
const SOUNDS = [['ch', 'š'], ['h', 'z'], ['k', 'c'], ['r', 'ř']];
function pluralReason(word, form, accusative) {
  if (word.gender === 'Ma' && accusative) return form === 'lidi' ? 'this one is irregular: “lidi”' : `after “vidím” and “hledám” comes the accusative, and there men and animals end in -${form.at(-1)}: “${form}”`;
  if (['člověk', 'pes', 'kůň', 'dítě'].includes(word.cs)) return `this one is irregular: “${form}”`;
  if (word.gender === 'Ma') {
    if (form.endsWith('ové')) return `some short and foreign words for men take -ové: “${form}”`;
    if (form.endsWith('é')) return `words in -tel, and a few more, take -é: “${form}”`;
    if (form.endsWith('e')) return `this one takes -e: “${form}”`;
    const [from, to] = SOUNDS.find(([a, b]) => word.cs.endsWith(a) && form.endsWith(`${b}i`)) ?? [];
    return `men and animals take -i${from ? `, and “${from}” becomes “${to}”` : ''}: “${form}”`;
  }
  if (form.endsWith('ata')) return `animals and food like “kuře” take -ata: “${form}”`;
  if (word.cs.endsWith('um')) return `words in -um change it to -a: “${form}”`;
  if (word.gender === 'N') return `neuter words in -o take -a: “${form}”`;
  if (form === word.cs) return `words in -e stay the same: “${form}”`;
  return `${word.gender === 'F' ? 'feminine words' : 'things'} take -${form.at(-1)}: “${form}”`;
}
const plurals = (word) => {
  if (word.count?.as !== 'here') return [];
  const men = word.gender === 'Ma';
  const those = men ? 'ti' : word.gender === 'N' && word.cs !== 'dítě' ? 'ta' : 'ty';
  const nom = asList(word.count.few);
  const acc = asList(word.count.acc ?? word.count.few);
  return [
    ['nom', 'To jsou ', '.', 'Say what they are, several of them.'], ['nom', `Kde jsou ${those} `, '?', 'Ask where those are, several of them.'],
    ['acc', `Vidím ${['Ma', 'Mi'].includes(word.gender) ? 'dva' : 'dvě'} `, '.', 'You can see two.'], ['acc', `Hledám ${men ? 'ty' : those} `, '.', 'You are looking for those, several of them.'],
  ].filter(([kase]) => kase === 'nom' || word.cs !== 'dítě').map(([kase, before, after, en]) => {
    const answers = kase === 'nom' ? nom : acc;
    return { topic: 'plurals', kase, before, after, en, answers, whole: true, why: pluralReason(word, answers[0], kase === 'acc') };
  });
};

// ---- Adjectives in the plural: malí psi, velké kočky, malá prasata.
const NOUNS = {
  people: [['soft', 'To jsou ', ' studenti.', 'Those are * students.'], ['soft', 'Kde jsou ti ', ' kluci?', 'Where are those * boys?'], ['e', 'To jsou ', ' učitelky.', 'Those are * teachers. (women)', 'učitelky'], ['e', 'Znám ty ', ' lidi.', 'I know those * people.', 'lidi']],
  animals: [['soft', 'To jsou ', ' psi.', 'Those are * dogs.'], ['e', 'Vidím dva ', ' psy.', 'I can see two * dogs.', 'psy'], ['e', 'Máme dvě ', ' kočky.', 'We have two * cats.', 'kočky'], ['a', 'To jsou ', ' zvířata.', 'Those are * animals.']],
  things: [['e', 'Máme dva ', ' stoly.', 'We have two * tables.', 'stoly'], ['e', 'Kde jsou ty ', ' tašky?', 'Where are those * bags?', 'tašky'], ['a', 'To jsou ', ' auta.', 'Those are * cars.'], ['a', 'Kde jsou ta ', ' kola?', 'Where are those * bikes?']],
};
const ADJECTIVE_ENDS = { soft: 'men and animals take a soft -í', e: 'feminine words, things, and men and animals in the accusative take -é', a: 'neuter words take -á' };
const adjectivePlurals = (word) => (word.plural?.as ?? []).flatMap((as) => NOUNS[as].map(([end, before, after, en, noun]) => {
  const { soft } = word.plural;
  const same = word.cs.endsWith('í');
  const form = end === 'soft' || same ? soft : word.cs.slice(0, -1) + { e: 'é', a: 'á' }[end];
  const why = same ? `adjectives in -í stay the same: “${form}”`
    : `${noun === 'psy' || noun === 'lidi' ? `“${noun}” is in the accusative, and there men and animals take -é` : noun ? `${noun === 'stoly' ? 'things' : 'feminine words'} take -é` : ADJECTIVE_ENDS[end]}: “${form}”${end === 'soft' && soft.slice(0, -1) !== word.cs.slice(0, -1) ? `. The letters before the ending change: “${word.cs}”, “${soft}”` : ''}`;
  return { topic: 'adjplural', end, before, after, en: en.replace('*', asList(word.en)[0]), answers: [form], whole: true, why };
}));

// All the sentences of a word, those written and those built.
const built = new WeakMap();
export function gapsOf(word) {
  if (!built.has(word)) built.set(word, [...(word.gaps ?? []), ...commands(word), ...wishes(word), ...counting(word), ...plurals(word), ...adjectivePlurals(word)]);
  return built.get(word);
}

// Shown big above the sentence, and the line under it.
export const gapTitle = (word, gap) => gap.title ?? word.cs;
export const gapMeaning = (word, gap) => (gap.title ? null : english(word));

// Why this form: “ke” takes the dative, so “já” becomes “mně”.
export const gapReason = (word, gap) =>
  `${capital(gap.why)}${gap.title || gap.whole ? '' : gap.answers[0] === word.cs ? `, and “${word.cs}” stays the same` : `, so “${word.cs}” becomes “${gap.answers[0]}”`}.`;

// The whole sentence can be typed too.
const written = ({ before, after }, form) => [form, `${before}${form}${after}`, `${before}${form}`, `${form}${after}`, `${before.trim().split(' ').at(-1)} ${form}`];
export const gapAccepted = (gap) => asList(gap.answers).flatMap((form) => written(gap, form));

const POSSESSIVE = [['ův', 'in', 'masculine'], ['ova', 'ina', 'feminine'], ['ovo', 'ino', 'neuter']];

// Adjectives and words like them: který, kterého, kterému…
const hardForms = (cs, soft) => [...['ý', 'á', 'é', 'ého', 'ému', 'ém', 'ým', 'ou', 'ých', 'ými'].map((end) => cs.slice(0, -1) + end), ...(soft ? [soft] : [])];
const otherForms = (word, gap, forms) => [['Right word, but this is another form of it.', forms.filter((form) => !gap.answers.includes(form))]];

// The usual wrong forms of each topic, as [explanation, forms].
const WRONG = {
  prepositions: () => [],
  liking: () => [],
  imperative: (word, gap) => {
    const se = reflexive(word);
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
    const se = reflexive(word);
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
  const plain = (text) => withoutAccents(tidy(text));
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

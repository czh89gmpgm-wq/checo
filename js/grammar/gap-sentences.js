// Builds the sentences with a gap that come from the forms of a word. No screen code here. See gaps.js for what each one has.
//
// They use these parts of a word in the lessons:
//   imperative  { ty, vy, from, how }: piš, pište, the form of oni it comes from, and how (see HOW)
//   count       { as, few, many }: studenti (2 to 4), studentů (5 and more). Men and animals also have acc: vidím dva studenty
//   plural      { as, soft }, only the adjectives: the nouns they go with (see NOUNS), and the form for men and animals: malí
import { asList } from '../core/data.js';
import { join, reflexive } from '../core/text.js';
import { CASES } from './cases.js';
import { PAST_PERSONS, pastForms } from './past.js';
import { conditionalAnswers, IF } from './conditional.js';

const inEnglish = (word) => asList(word.en)[0].replace(/^to /, ''); // the verb alone: come

// ---- Commands: Prosím tě, piš!
export const COMMANDS = { ty: ['Prosím tě, ', 'to a friend'], vy: ['Prosím vás, ', 'to several people, or formally'] };
const HOW = {
  ej: ({ from, ty }) => `verbs with -ají or -ejí take -ej: “${from}”, “${ty}”`,
  i: ({ from, ty }) => `take the ending off “${from}”. Two consonants are left, so it adds -i: “${ty}”`,
  cut: ({ from, ty }) => `take the ending off “${from}”${/[ďťň]$/.test(ty) ? ` and make the last letter soft` : ''}: “${ty}”`,
  short: ({ from, ty }) => `take the ending off “${from}”, and the vowel gets shorter: “${ty}”`,
  irregular: ({ ty }) => `this one is irregular: “${ty}”`,
};
export function commands(word) {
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
      answers: forms.map((form) => join(form, reflexive(word))),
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
export const abyForms = (word, person) => conditionalAnswers(word, person, IF).map((answer) => answer.replace(/^kdy/, 'a'));
export function wishes(word) {
  if (!word.past || !WANTED.includes(word.cs)) return [];
  const persons = PAST_PERSONS.filter((p) => !word.only || (word.only === 'women') === ['jaF', 'tyF', 'ona'].includes(p));
  return persons.map((person) => {
    const [before, en, who] = WANTS[person];
    const answers = abyForms(word, person);
    const [aby] = answers[0].split(' ');
    const se = reflexive(word);
    const joined = se && person.startsWith('ty');
    return {
      topic: 'aby', person, before, after: '.', en: `${en} ${inEnglish(word)}.${who ? ` (${who})` : ''}`, answers, whole: true,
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
export const counting = (word) => (word.count ? ['few', 'many'].flatMap((size) => COUNTS[word.count.as][size].map(([before, en]) => {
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
export const plurals = (word) => {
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
function adjectivePluralReason(word, form, end, noun) {
  if (word.cs.endsWith('í')) return `adjectives in -í stay the same: “${form}”`;
  let rule = ADJECTIVE_ENDS[end];
  if (['psy', 'lidi'].includes(noun)) rule = `“${noun}” is in the accusative, and there men and animals take -é`;
  else if (noun) rule = `${noun === 'stoly' ? 'things' : 'feminine words'} take -é`;
  const changes = end === 'soft' && form.slice(0, -1) !== word.cs.slice(0, -1);
  return `${rule}: “${form}”${changes ? `. The letters before the ending change: “${word.cs}”, “${form}”` : ''}`;
}
export const adjectivePlurals = (word) => (word.plural?.as ?? []).flatMap((as) => NOUNS[as].map(([end, before, after, en, noun]) => {
  const { soft } = word.plural;
  const form = end === 'soft' || word.cs.endsWith('í') ? soft : word.cs.slice(0, -1) + { e: 'é', a: 'á' }[end];
  return {
    topic: 'adjplural', end, before, after, en: en.replace('*', asList(word.en)[0]), answers: [form], whole: true,
    why: adjectivePluralReason(word, form, end, noun),
  };
}));

// ---- Adjectives in the cases: Mluvím s novým kolegou.
// Each sentence: case, gender of the noun, before, noun, English. * is the adjective. The word that asks for the case is the last one before the gap.
const WITH_NOUN = {
  people: [['acc', 'Ma', 'Hledám', 'studenta', 'I am looking for the * student.'], ['acc', 'F', 'Znám', 'učitelku', 'I know the * teacher. (a woman)'],
    ['gen', 'Ma', 'Sedím vedle', 'studenta', 'I am sitting next to the * student.'], ['gen', 'F', 'Sedím vedle', 'studentky', 'I am sitting next to the * student. (a woman)'],
    ['dat', 'Ma', 'Pomáhám', 'studentovi', 'I am helping the * student.'], ['dat', 'F', 'Telefonuju', 'kamarádce', 'I am phoning my * friend. (a woman)'],
    ['loc', 'Ma', 'Mluvíme o', 'klukovi', 'We are talking about the * boy.'], ['loc', 'F', 'Mluvíme o', 'učitelce', 'We are talking about the * teacher. (a woman)'],
    ['ins', 'Ma', 'Mluvím s', 'studentem', 'I am talking to the * student.'], ['ins', 'F', 'Mluvím s', 'studentkou', 'I am talking to the * student. (a woman)']],
  animals: [['acc', 'Ma', 'Vidím', 'psa', 'I can see the * dog.'], ['acc', 'F', 'Hledám', 'kočku', 'I am looking for the * cat.'],
    ['gen', 'Ma', 'Sedím vedle', 'psa', 'I am sitting next to the * dog.'], ['gen', 'F', 'Sedím vedle', 'kočky', 'I am sitting next to the * cat.'],
    ['dat', 'Ma', 'Jsem tady kvůli', 'psovi', 'I am here because of the * dog.'], ['dat', 'F', 'Jsem tady kvůli', 'kočce', 'I am here because of the * cat.'],
    ['loc', 'Ma', 'Mluvíme o', 'psovi', 'We are talking about the * dog.'], ['loc', 'F', 'Mluvíme o', 'kočce', 'We are talking about the * cat.'],
    ['ins', 'Ma', 'Mám problém s', 'psem', 'I have a problem with the * dog.'], ['ins', 'F', 'Mám problém s', 'kočkou', 'I have a problem with the * cat.']],
  things: [['acc', 'Mi', 'Vidím', 'dům', 'I can see the * house.'], ['acc', 'F', 'Hledám', 'tašku', 'I am looking for the * bag.'], ['acc', 'N', 'Máme', 'auto', 'We have the * car.'],
    ['gen', 'Mi', 'Je to vedle', 'domu', 'It is next to the * house.'], ['gen', 'F', 'Je to vedle', 'školy', 'It is next to the * school.'], ['gen', 'N', 'Je to vedle', 'auta', 'It is next to the * car.'],
    ['dat', 'Mi', 'Je to naproti', 'domu', 'It is opposite the * house.'], ['dat', 'F', 'Je to naproti', 'škole', 'It is opposite the * school.'],
    ['loc', 'Mi', 'Mluvíme o', 'domě', 'We are talking about the * house.'], ['loc', 'F', 'Mluvíme o', 'škole', 'We are talking about the * school.'], ['loc', 'N', 'Mluvíme o', 'autě', 'We are talking about the * car.'],
    ['ins', 'Mi', 'Je to před', 'domem', 'It is in front of the * house.'], ['ins', 'F', 'Je to před', 'školou', 'It is in front of the * school.'], ['ins', 'N', 'Je to před', 'autem', 'It is in front of the * car.']],
};
// The endings of adjectives in -ý and in -í.
const MASCULINE = { gen: ['ého', 'ího'], dat: ['ému', 'ímu'], loc: ['ém', 'ím'], ins: ['ým', 'ím'] };
const ENDINGS = {
  Ma: { ...MASCULINE, acc: MASCULINE.gen }, Mi: { ...MASCULINE, acc: ['ý', 'í'] }, N: { ...MASCULINE, acc: ['é', 'í'] },
  F: { acc: ['ou', 'í'], gen: ['é', 'í'], dat: ['é', 'í'], loc: ['é', 'í'], ins: ['ou', 'í'] },
};
const KINDS_OF_NOUN = { Ma: 'a man or an animal', Mi: 'masculine, a thing', F: 'feminine', N: 'neuter' };
export const adjectiveCases = (word) => (word.plural?.as ?? []).flatMap((as) => WITH_NOUN[as].map(([kase, gender, start, noun, en]) => {
  const soft = word.cs.endsWith('í');
  const form = word.cs.slice(0, -1) + ENDINGS[gender][kase][soft ? 1 : 0];
  // “se starým”, but “s mladým”.
  const before = `${start.endsWith(' s') && /^[szšž]/.test(word.cs) ? `${start}e` : start} `;
  const cause = before.trim().split(' ').at(-1).toLowerCase();
  return { topic: 'adjcases', kase, gender, before, after: ` ${noun}.`, en: en.replace('*', asList(word.en)[0]), answers: [form], whole: true,
    why: `“${cause}” takes the ${CASES[kase].label.toLowerCase()}, and “${noun}” is ${KINDS_OF_NOUN[gender]}: “${form}”` };
}));

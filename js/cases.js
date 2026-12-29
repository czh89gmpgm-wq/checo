// Builds the case questions. No screen code here, so it can be checked in tests.html.
//
// A noun that can be asked has:
//   "cases"  { acc, gen, loc, dat, ins } its singular forms, each one text or a list of variants
//   "use"    the kinds of sentences it fits in (see SENTENCES)
//   "place"  v, ve or na, if you can be there. "bothPlaces": v and na are both used, so it is not asked.
// A question is always a short sentence with a gap. It is called a frame:
//   case    the case the noun needs          level   the lesson of the book that teaches it
//   before  what is written before the gap   cause   the word that asks for that case, if any
//   where   the explanation, for the prepositions that take one case or another
//   why     the explanation, when no word asks for the case
//   prep    the preposition to type too, only when the question is "v or na" / "do or na"
import { asList } from './data.js';
import { tidy, withoutAccents } from './answers.js';

export const CASES = {
  acc: { label: 'Accusative' },
  loc: { label: 'Locative' },
  gen: { label: 'Genitive' },
  dat: { label: 'Dative' },
  ins: { label: 'Instrumental' },
};
// The first lesson with each thing.
const ACC = 3, LOC = 6, DIRECTION = 8, GEN = 10, DAT = 15, INS = 17, ABOUT = 18, SOME = 20;

const frame = (level, kase, before, cause = '') => ({ level, case: kase, before, cause });
const because = frame(DAT, 'dat', 'Jsem tady kvůli', 'kvůli');
const about = [frame(ABOUT, 'loc', 'Mluvíme o', 'o'), frame(ABOUT, 'loc', 'Přemýšlím o', 'o')];
const trouble = frame(INS, 'ins', 'Mám problém s', 's');
// Under, above and behind: “where to?” takes the accusative, “where?” the instrumental.
const put = (prep) => ({ ...frame(INS, 'acc', `Dám to ${prep}`, prep), where: 'you say where you put it' });
const is = (prep) => ({ ...frame(INS, 'ins', `Je to ${prep}`, prep), where: 'you say where it is' });
const SENTENCES = {
  person: [frame(ACC, 'acc', 'Hledám'), frame(ACC, 'acc', 'Znám'), frame(ACC, 'acc', 'Čekám na', 'na'), frame(GEN, 'gen', 'Jsem u', 'u'), frame(GEN, 'gen', 'Jsem tady bez', 'bez'),
    frame(DAT, 'dat', 'Telefonuju'), frame(DAT, 'dat', 'Pomáhám'), frame(DAT, 'dat', 'Nerozumím'), frame(DAT, 'dat', 'Jdu k', 'k'), frame(DAT, 'dat', 'Jsem tady díky', 'díky'),
    frame(INS, 'ins', 'Mluvím s', 's'), frame(INS, 'ins', 'Jdu do kina s', 's'), ...about, { ...frame(SOME, 'gen', 'To pivo je'), why: 'it says whose it is' }],
  animal: [frame(ACC, 'acc', 'Hledám'), frame(ACC, 'acc', 'Vidím'), frame(GEN, 'gen', 'Nemůžu žít bez', 'bez'), because, trouble, about[0]],
  food: [frame(ACC, 'acc', 'Dám si'), frame(ACC, 'acc', 'Chci'), frame(GEN, 'gen', 'Nemůžu žít bez', 'bez'), because, frame(INS, 'ins', 'Chci to s', 's')],
  // How much of it: the genitive.
  some: [frame(SOME, 'gen', 'Chci trochu', 'trochu'), frame(SOME, 'gen', 'Je tam hodně', 'hodně')],
  kilo: [frame(SOME, 'gen', 'Koupím kilo', 'kilo'), frame(SOME, 'gen', 'Chci dvacet deka', 'deka')],
  litre: [frame(SOME, 'gen', 'Koupím litr', 'litr')],
  glass: [frame(SOME, 'gen', 'Dám si sklenici', 'sklenici')],
  item: [frame(ACC, 'acc', 'Hledám'), frame(ACC, 'acc', 'Potřebuju'), frame(GEN, 'gen', 'Jsem tady bez', 'bez'), because, trouble],
  near: [frame(ACC, 'acc', 'Vidím'), frame(GEN, 'gen', 'Je to vedle', 'vedle'), frame(DAT, 'dat', 'Jdu k', 'k'), frame(DAT, 'dat', 'Je to naproti', 'naproti'), is('před'), is('za')],
  furniture: [is('pod'), is('nad'), put('pod'), put('za')],
  ride: [frame(INS, 'ins', 'Cestuju')],
  about,
  have: [frame(ACC, 'acc', 'Mám'), because],
  read: [frame(ACC, 'acc', 'Čtu')],
  listen: [frame(ACC, 'acc', 'Poslouchám')],
  play: [frame(ACC, 'acc', 'Hraju')],
  study: [frame(ACC, 'acc', 'Studuju'), trouble],
  watch: [frame(ACC, 'acc', 'Dívám se na', 'na')],
  weather: [frame(ACC, 'acc', 'Čekám na', 'na'), frame(GEN, 'gen', 'Dneska je den bez', 'bez'), frame(DAT, 'dat', 'Jsem doma kvůli', 'kvůli')],
  day: [frame(5, 'acc', 'Přijdu v', 'v'), frame(GEN, 'gen', 'Budu tady do', 'do')],
  month: [frame(LOC, 'loc', 'Dovolenou mám v', 'v'), frame(GEN, 'gen', 'Budu tady do', 'do')],
  country: [frame(GEN, 'gen', 'Jsem z', 'z'), about[0], frame(ABOUT, 'loc', 'Čtu knihu o', 'o')],
};

const main = (word, kase) => asList(word.cases[kase])[0];

// z becomes ze before s, z, š, ž. v becomes ve before two consonants like stř or čtv.
// k becomes ke before k, g and groups like šk, st, zp or vch: ke kinu, ke škole, ke psovi, ke vchodu.
// s becomes se before s, z, š, ž and ps: se sestrou, se psem.
const withE = { z: /^[szšž]/i, v: /^(st|čt)/i, k: /^([kg]|[sšz][^aeiouyáéíóúůý]|ps[^y]|vch)/i, s: /^([szšž]|ps[^y])/i };
const vocal = (text, noun) => text.replace(/(^| )([zvks])$/, (all, space, p) => space + (withE[p].test(noun) ? `${p}e` : p));

// All the sentences a noun can be asked in.
export function framesFor(word) {
  if (!word.cases) return [];
  const list = asList(word.use).flatMap((use) => SENTENCES[use]);
  if (word.place) {
    const country = asList(word.use).includes('country');
    const go = country ? 'Jedu' : 'Jdu';
    const na = word.place === 'na';
    const to = { level: DIRECTION, case: na ? 'acc' : 'gen', cause: na ? 'na' : 'do' };
    const at = { level: LOC, case: 'loc', cause: word.place };
    list.push({ ...at, before: `Jsem ${word.place}` }, { ...to, before: `${go} ${to.cause}` });
    if (!word.bothPlaces) list.push({ ...at, before: 'Jsem', prep: word.place }, { ...to, before: go, prep: to.cause });
    if (!country) list.push(frame(GEN, 'gen', 'Jdu z', 'z'));
  }
  return list.filter((f) => word.cases[f.case]).map((f) => {
    const before = vocal(f.before, main(word, f.case)); // by the form: pes, but se psem
    return { ...f, before, cause: f.cause && !f.prep ? before.split(' ').at(-1) : f.cause };
  });
}

// The sentences to choose from: those of one case, and only what the book has taught by a lesson.
export const framesAt = (word, which, level = Infinity) => framesFor(word)
  .filter((f) => f.case === which && f.level <= level);

// Does the noun stay as it is in all these sentences?
export const unchanged = (word, frames) => frames.every((f) => !f.prep && asList(word.cases[f.case]).includes(word.cs));

const join = (...parts) => parts.filter(Boolean).join(' ');

// What goes in the gap.
export const caseAnswers = (word, f) => asList(word.cases[f.case]).map((form) => join(f.prep, form));

// Also right: repeating the preposition or the whole sentence.
export const caseAccepted = (word, f) => caseAnswers(word, f).flatMap((a) =>
  [a, ...(f.cause && !f.prep ? [`${f.cause} ${a}`] : []), `${f.before} ${a}`]);

// What happens to the word, for example "-a changes to -u".
export function change(word, kase) {
  const from = word.cs, to = main(word, kase);
  if (from === to) return `“${from}” stays the same.`;
  let i = 0;
  while (from[i] === to[i]) i++;
  const [a, b] = [from.slice(i), to.slice(i)];
  // Only when the ending is all that changes; otherwise the whole word is clearer (stůl, stolu).
  if (!a) return `“${from}” adds -${b}: “${to}”.`;
  if (a.length === 1 && /[aeěoyá]/.test(a)) return `-${a} changes to -${b}: “${to}”.`;
  return `“${from}” changes to “${to}”.`;
}

// Which case it is and why: "Locative after “v”".
export const caseReason = (f) => (f.why ? `${CASES[f.case].label}: ${f.why}` : f.cause ? `${CASES[f.case].label} after “${f.cause}”${f.where ? `, because ${f.where}` : ''}` : f.case === 'ins' ? 'Instrumental: it says how you travel' : f.case === 'dat' ? `Dative after “${f.before}”`
  : `${CASES[f.case].label}: it is the object of the sentence`);

// Common mistakes, each with the explanation that is shown. The last one is for any other answer.
export function caseMistakes(word, f) {
  const plain = (text) => withoutAccents(tidy(text));
  const accepted = caseAccepted(word, f).map(plain);
  const right = main(word, f.case);
  const mistakes = [];
  const add = (note, ...answers) => mistakes.push({
    note,
    answers: answers.flatMap((a) => [a, `${f.before} ${a}`]).filter((a) => !accepted.includes(plain(a))),
  });
  const forms = asList(word.cases[f.case]);
  const others = Object.keys(CASES).filter((k) => k !== f.case && word.cases[k]);
  const inAll = (prep, list) => list.map((form) => join(prep, form));

  if (f.prep) {
    const wrong = f.prep === 'na' ? (f.case === 'loc' ? ['v', 've'] : ['do']) : ['na'];
    const twin = { v: 've', ve: 'v' }[f.prep];
    if (twin) add(`Here “${twin}” becomes “${f.prep}”, to make it easier to say.`, ...inAll(twin, forms));
    add('You forgot the preposition.', ...forms, word.cs);
    add(`Right idea, but “${word.cs}” goes with “${f.prep}”.`, ...wrong.flatMap((p) => inAll(p, [word.cs, ...Object.values(word.cases).flatMap(asList)])));
    const mixed = f.case === 'loc' ? ['do'] : ['v', 've'];
    add(f.case === 'loc' ? '“Jsem” says where you are: “v” or “na” and the locative.' : `“${f.before}” says where you are going: “do” and the genitive, or “na” and the accusative.`,
      ...mixed.flatMap((p) => inAll(p, [word.cs, ...Object.values(word.cases).flatMap(asList)])));
  }
  add(`That is the basic form. ${change(word, f.case)}`, join(f.prep, word.cs));
  for (const other of others) {
    add(`That is the ${CASES[other].label.toLowerCase()}. ${change(word, f.case)}`, ...inAll(f.prep, asList(word.cases[other])));
  }
  // Endings put on without the change they need: tatíneka, bankě.
  const softened = ['loc', 'dat'].includes(f.case) && word.gender === 'F' && word.cs.match(/^(.*?)(ch|h|k|g|r)a$/);
  if (softened) {
    const stem = softened[1] + softened[2];
    add(`Before -e, “${softened[2]}” becomes “${right.slice(softened[1].length, -1)}”: “${right}”.`, ...inAll(f.prep, [`${stem}e`, `${stem}ě`]));
  }
  if (/e[^aeiouyáéíóúůýě]$/.test(word.cs) && !right.startsWith(word.cs.slice(0, -1))) {
    add(`The -e- drops out: “${right}”.`, ...inAll(f.prep, ['a', 'e', 'ě', 'u', 'i', 'y', 'ovi'].map((end) => word.cs + end)));
  }
  // Any other form still gets the rule for this word.
  mistakes.push({ note: change(word, f.case), answers: [], any: true });
  return mistakes;
}

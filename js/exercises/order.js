// Putting the words of a sentence in order. No screen code here, so it can be checked in tests.html.
//
// A word can have "order", a list of sentences: { cs, en, lesson, also: other orders that are right too }.
// The first word is always given, because Czech could often start with another one.

// "Včera jsem byl doma." gives the first word, the others in their order, and the final mark.
export function pieces(cs) {
  const [first, ...rest] = cs.slice(0, -1).split(' ');
  return { first, rest, end: cs.at(-1) };
}
const join = (words, end) => words.join(' ') + end;

export function checkOrder(sentence, words) {
  const { first, end } = pieces(sentence.cs);
  const given = join([first, ...words], end);
  const right = [sentence.cs, ...(sentence.also ?? [])].includes(given);
  return { status: right ? 'right' : 'wrong', answer: right ? given : sentence.cs, typed: given };
}

// The little words that go second. “To” only counts next to another one: “mi to řekl”, but “to auto”.
const LITTLE = ['jsem', 'jsi', 'jsme', 'jste', 'bych', 'bys', 'by', 'bychom', 'byste', 'se', 'si', 'mi', 'ti', 'mu', 'mě', 'tě', 'ho', 'ji', 'nám', 'vám', 'nás', 'vás', 'jim'];
const PREPOSITIONS = ['na', 'o', 'pro', 'za', 'u', 'od', 'bez', 'pod', 'před', 'z', 's', 'k'];
// “Se” is also the preposition “s” before some words: se mnou, se svými přáteli.
const WITH = ['mnou', 'svým', 'svojí', 'svými'];
const bare = (word) => word.replace(/,$/, '').toLowerCase();

// The groups of little words of a sentence, each with its place and where its part of the sentence starts.
export function littleGroups(words) {
  const groups = [];
  let start = 0;
  for (let i = 0; i < words.length; i++) {
    if (words[i - 1]?.endsWith(',') || (words[i] === 'a' && words[i + 1] === 'pak')) start = i;
    if (bare(words[i]) === 'se' && WITH.includes(bare(words[i + 1] ?? ''))) continue;
    if (i === start || !LITTLE.includes(bare(words[i])) || PREPOSITIONS.includes(bare(words[i - 1]))) continue;
    let end = i + 1;
    while (end < words.length && !words[end - 1].endsWith(',') && (LITTLE.includes(bare(words[end])) || bare(words[end]) === 'to')) end++;
    groups.push({ start, at: i, end });
    i = end - 1;
  }
  return groups;
}

// Why an order is wrong. Without a rule to point at, it only says which one is natural.
export function orderNote(sentence, words) {
  const { first, rest } = pieces(sentence.cs);
  const right = [first, ...rest], given = [first, ...words];
  for (const { start, at, end } of littleGroups(right)) {
    const group = right.slice(at, end).map(bare);
    const names = group.map((word) => `“${word}”`).join(', ').replace(/, (?=[^,]*$)/, ' and ');
    const mine = given.slice(at, end).map(bare);
    if (mine.join() === group.join()) continue;
    if ([...mine].sort().join() === [...group].sort().join()) return `Together they go in this order: “${group.join(' ')}”.`;
    return `${names} ${group.length > 1 ? 'go' : 'goes'} second, after the first part: “${right.slice(start, end).join(' ').replace(/,$/, '')}…”.`;
  }
  return 'This is the natural order here.';
}

// Small helpers for Czech and English texts.

export const capital = (text) => text[0].toUpperCase() + text.slice(1);

// Joins words with spaces and skips the empty ones.
export const join = (...parts) => parts.filter(Boolean).join(' ');

// The “se” or “si” of a verb like “učit se”. Undefined if it has none.
export const reflexive = (word) => word.cs.match(/ (se|si)$/)?.[1];

// The verb without it: “učit se” gives “učit”.
export const withoutReflexive = (cs) => cs.replace(/ (se|si)$/, '');

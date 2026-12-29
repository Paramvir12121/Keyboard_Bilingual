// How much of a story is typed at a time. Places and scores are always about the passages of the story,
// so that they stay right when someone changes the length: "short" is half of one, "long" is three.

export const PASSAGE_LENGTHS = [['short', 'Short'], ['medium', 'Medium'], ['long', 'Long']];
const PASSAGES_IN_LONG = 3;
const SHORTEST_TO_CUT = 100; // letters

/** Two halves, cut after the sentence or else the word that ends closest to the middle. */
const halvesOf = (passage) => {
  if (passage.length < SHORTEST_TO_CUT) return [passage];
  const middle = passage.length / 2;
  const cutAfter = (pattern) => [...passage.matchAll(pattern)]
    .map((match) => match.index + match[0].length - 1) // the space
    .filter((index) => index > passage.length / 4 && index < (passage.length * 3) / 4)
    .sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))[0];
  const cut = cutAfter(/[.!?;]["')]* /g) ?? cutAfter(/ /g);
  return cut ? [passage.slice(0, cut), passage.slice(cut + 1)] : [passage];
};

/** How many passages `length` shows at a time, starting with number `passage` of `count`. */
export const passagesAtOnce = (length, passage, count) => (length === 'long' ? Math.min(PASSAGES_IN_LONG, count - passage) : 1);

/** The texts to type, one after the other, before the user moves on. */
export const textsAt = (passages, passage, length) => {
  if (length === 'short') return halvesOf(passages[passage]);
  return [passages.slice(passage, passage + passagesAtOnce(length, passage, passages.length)).join(' ')];
};

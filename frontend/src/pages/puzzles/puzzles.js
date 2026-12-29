// The rules of the word puzzles, kept apart from the screen.
import { keyFor, withoutAccent } from '../../components/keyboard/keyboardLayouts';
import { FULL } from '../../components/keyboard/keyboardShape';
import { t } from '../../i18n/language';

const KEYS = Object.fromEntries(FULL.keys.map((key) => [key.id, key]));
const FINGER_NAMES = { pinky: 'little', ring: 'ring', middle: 'middle', 'left-index': 'index', 'right-index': 'index' };
// The first key of the right hand on each row
const RIGHT_HAND_STARTS = ['keyY', 'keyH', 'keyN'];

const ENOUGH_WORDS = 12;

const pick = (items) => items[Math.floor(Math.random() * items.length)];

/** { hand: 'left', finger: 'ring', color } for a letter on a layout. */
export const fingerFor = (letter, layout) => {
  const key = KEYS[keyFor(letter, layout)];
  const firstOnTheRight = FULL.keys.find(({ id, y }) => y === key.y && RIGHT_HAND_STARTS.includes(id));
  return {
    hand: key.x >= firstOnTheRight.x ? 'right' : 'left',
    finger: FINGER_NAMES[key.finger],
    color: `var(--finger-${key.finger})`,
  };
};

export const sameFinger = (a, b) => a.hand === b.hand && a.finger === b.finger;

export const fingerName = ({ hand, finger }) => t(`${hand} ${finger} finger`);

/**
 * Words without their accents, as in a crossword: the puzzles are about fingers, not spelling. Only those
 * that can still be typed with `keys`, unless too few are left.
 */
export const plainWords = (words, keys) => {
  const plain = [...new Set(words.map((word) => [...word].map(withoutAccent).join('')))].filter((word) => /^[a-z]+$/.test(word));
  const known = plain.filter((word) => [...word].every((letter) => keys.includes(letter)));
  return known.length >= ENOUGH_WORDS ? known : plain;
};

/** A word to find from its fingers. Not one of `used`, unless there are no others. */
export const newCodeWord = (words, used) => {
  const fitting = words.filter((word) => word.length <= 6);
  const fresh = fitting.filter((word) => !used.includes(word));
  return pick(fresh.length ? fresh : fitting);
};

const MOST_LETTERS = 7;
const GOAL = 8;

const madeOf = (words, letters) => words.filter((word) => [...word].every((letter) => letters.includes(letter)));

/** Letters that can be made into at least a few of `words`, and those words. */
export const newHunt = (words) => {
  let best = null;
  for (let attempt = 0; attempt < 40; attempt++) {
    const letters = [];
    while (letters.length < MOST_LETTERS) {
      const added = [...new Set(pick(words))].filter((letter) => !letters.includes(letter));
      if (letters.length + added.length > MOST_LETTERS || (!added.length && letters.length > 3)) break;
      letters.push(...added);
    }
    const answers = madeOf(words, letters);
    if (answers.length >= GOAL + 4) return { letters: letters.sort(), answers, goal: GOAL };
    if (answers.length > (best?.answers.length || 0)) best = { letters: letters.sort(), answers, goal: Math.min(GOAL, answers.length) };
  }
  return best;
};

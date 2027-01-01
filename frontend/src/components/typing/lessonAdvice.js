// What to know before a lesson: which finger presses what, and one tip.
import { fingerName, fingerOfKey, placeOf } from '../keyboard/fingers';
import { labelOf, strokesFor, upperLabelOf } from '../keyboard/keyboardLayouts';
import { spokenName } from './spokenName';
import { t } from '../../i18n/language';

const HOME = {
  left: { pinky: 'keyA', ring: 'keyS', middle: 'keyD', index: 'keyF' },
  right: { index: 'keyJ', middle: 'keyK', ring: 'keyL', pinky: 'keySemicolon' },
};
export const SIDES = ['left', 'right'];
const NAMES = { little: 'pinky' }; // as in Hands.jsx
const SHIFT = { left: 'keyShiftLeft', right: 'keyShiftRight' };
const ROW_HEIGHT = 60;
const [NUMBERS, TOP, HOME_ROW, BOTTOM] = [0, 1, 2, 3];

const homeKeys = (sides) => sides.flatMap((side) => Object.values(HOME[side]));
const rowOf = (keyId, layout) => placeOf(keyId, layout).y / ROW_HEIGHT;
const centerOf = ({ x, width }) => x + width / 2;
const inOrder = (a, b) => a.place.y - b.place.y || a.place.x - b.place.x;

/** The keys for these characters: [{ keyId, label, side, finger, color, place, shift }], without repeats. */
const keysFor = (characters, layout) => {
  const keys = new Map();
  characters.forEach((character) => {
    const strokes = strokesFor(character, layout);
    strokes.forEach(({ keyId, shift }) => {
      if (keyId === 'keySpace') return;
      const { hand, finger, color } = fingerOfKey(keyId);
      const label = strokes.length > 1 ? labelOf(keyId, layout) : character.toUpperCase();
      keys.set(`${keyId} ${label}`, { keyId, label, side: hand, finger: NAMES[finger] || finger, color, place: placeOf(keyId, layout), shift });
    });
  });
  return [...keys.values()];
};

/** The Shift keys to hold: those of the hand that doesn't press the key. */
const shiftKeys = (sides, layout) => sides.map((side) => (
  { keyId: SHIFT[side], label: t('Shift'), side, finger: 'pinky', color: 'var(--finger-pinky)', place: placeOf(SHIFT[side], layout) }
));

/** How far the tip goes from the home row: a third of the way to its keys, as the rest of the hand stays. */
const reachOf = (keys, side, finger, layout) => {
  const home = HOME[side][finger];
  if (keys.some(({ keyId }) => keyId === home)) return [0, 0];
  const from = placeOf(home, layout);
  const average = (distance) => keys.reduce((sum, { place }) => sum + distance(place), 0) / keys.length;
  const x = average((place) => centerOf(place) - centerOf(from)) * 0.42 * (side === 'right' ? -1 : 1);
  const y = average((place) => place.y - from.y);
  // Only the index finger has room toward the thumb
  return [Math.max(-26, Math.min(finger === 'index' ? 28 : 8, x)), y * (y > 0 ? 0.55 : 0.33)];
};

/** For Hands.jsx */
const fingersFor = (keys, layout) => Object.fromEntries(SIDES.map((side) => [side, Object.fromEntries(
  Object.keys(HOME[side]).map((finger) => [finger, keys.filter((key) => key.side === side && key.finger === finger).sort(inOrder)])
    .filter(([, own]) => own.length)
    .map(([finger, own]) => {
      const rows = [...new Set(own.map(({ place }) => place.y))].map((y) => own.filter(({ place }) => place.y === y).map(({ label }) => label));
      return [finger, { rows, reach: reachOf(own, side, finger, layout), color: own[0].color }];
    }),
)]));

/** A title and a tip. Both are texts for `rich`, with keys as their values. */
const tipFor = ({ topic }, keys, { isMindful, isAll, takesTwo, layout }) => {
  const sides = SIDES.filter((side) => keys.some((key) => key.side === side));
  const labels = (keyIds) => keyIds.map((keyId) => labelOf(keyId, layout));
  const home = labels(homeKeys(isAll ? SIDES : sides));
  const all = keys.map(({ label }) => label);
  const shifted = keys.filter(({ shift }) => shift).map(({ label }) => label);
  const rows = new Set(keys.map(({ keyId }) => rowOf(keyId, layout)));
  const row = rows.size === 1 ? [...rows][0] : undefined;
  const back = { tip: 'Move the finger, not the whole hand, and come back to {keys}.', tipKeys: home };

  if (isMindful) return { title: 'Let your shoulders drop and your hands go loose.', tip: 'There is nothing to win here, so type slowly.' };
  if (topic === 'Letter Groups') return { title: 'Roll from one finger to the next.', tip: 'Let the second finger start before the first is back.' };
  if (topic === 'Capital Letters') return { title: 'Hold Shift with one hand while the other presses the letter.', tip: 'Let go of Shift as soon as the letter is typed.' };
  if (topic === 'Numbers' && isAll) return { title: 'The numbers are two rows above the home row.', ...back };
  if (isAll) return { title: 'Rest your fingers on {keys}.', titleKeys: home, tip: 'Press Space with your thumb. Look at the screen, not at your hands.' };
  if (takesTwo) return { title: 'Some of these letters take two keys.', tip: 'Press the accent first, then the letter.' };
  if (shifted.length) return { title: 'Hold Shift for {keys}.', titleKeys: shifted, tip: "Use the Shift key of the hand that doesn't press the key." };
  if (row === NUMBERS) return { title: 'Stretch up two rows to {keys}.', titleKeys: all, ...back };
  if (row === TOP) return { title: 'Stretch up one row to {keys}.', titleKeys: all, ...back };
  if (row === BOTTOM) return { title: 'Curl your fingers down one row to {keys}.', titleKeys: all, ...back };
  if (row === HOME_ROW) {
    const inward = keys.filter(({ keyId, finger }) => finger === 'index' && !homeKeys(SIDES).includes(keyId)).map(({ label }) => label);
    return {
      title: 'Rest your fingers on {keys}.',
      titleKeys: home,
      ...(inward.length
        ? { tip: 'Reach inward to {keys} with your index finger, then come back.', tipKeys: inward }
        : { tip: 'One finger presses, the others stay on their keys.' }),
    };
  }
  return { title: 'Your fingers rest on {keys}.', titleKeys: home, tip: 'After each key, let the finger come back to its place.' };
};

const holderOf = (keyId) => {
  const side = SIDES.find((hand) => SHIFT[hand] === keyId);
  return side ? { hand: side, finger: 'little' } : fingerOfKey(keyId);
};

/** { keys, fingers, spoken, title, titleKeys, tip, tipKeys }. `characters` are those to show, or else the lesson's. */
export const adviceBefore = (lesson, layout, characters) => {
  const isAll = !characters && (lesson.keys || 'all') === 'all';
  const isCapitals = lesson.topic === 'Capital Letters';
  const wanted = isAll ? homeKeys(SIDES).map((keyId) => labelOf(keyId, layout).toLowerCase()) : characters || lesson.keys.split(' ');
  const typed = keysFor(wanted, layout);
  const shifts = shiftKeys(
    SIDES.filter((side) => (isAll ? isCapitals : typed.some((key) => key.shift && key.side !== side))), layout,
  );
  const keys = isAll && isCapitals ? shifts : [...typed, ...shifts];
  return {
    keys,
    fingers: fingersFor(keys, layout),
    // For screen readers
    spoken: keys.map(({ keyId, label }) => `${fingerName(holderOf(keyId))}: ${label.length > 1 ? label : spokenName(label.toLowerCase())}`).join(', '),
    ...tipFor(lesson, typed, { isMindful: lesson.subtopic === 'Mindful', isAll, takesTwo: wanted.some((character) => strokesFor(character, layout).length > 1), layout }),
  };
};

const WHERE = [ // by row
  'Two rows above the home row.',
  'One row above the home row.',
  'On the home row, the middle row of letters.',
  'One row below the home row.',
];

/** Where the keys are: what the user's own keyboard says there, or else their row. And the keys with a bump. */
export const placesOf = (keys, layout, own) => {
  const letters = keys.filter(({ keyId }) => !Object.values(SHIFT).includes(keyId)).sort(inOrder);
  const printed = (keyId) => upperLabelOf(keyId, own) || labelOf(keyId, own);
  const labels = [...new Set(letters.map(({ keyId }) => printed(keyId)))];
  const isSame = letters.every(({ keyId, label }) => [printed(keyId), labelOf(keyId, own)].includes(label));
  const rows = new Set(letters.map(({ keyId }) => rowOf(keyId, layout)));
  return {
    ownKeys: !isSame && labels.every(Boolean) ? labels : [],
    row: rows.size === 1 ? WHERE[[...rows][0]] : undefined,
    bumps: [HOME.left.index, HOME.right.index].filter((id) => letters.some(({ keyId }) => keyId === id)).map((id) => labelOf(id, own)).filter(Boolean),
  };
};

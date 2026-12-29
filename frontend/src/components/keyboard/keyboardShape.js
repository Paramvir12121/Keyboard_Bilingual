// Where the keys are and which finger presses them. What they type is in keyboardLayouts.js.
// Measured in SVG units: a normal key is 50 wide, with 5 between two keys.

const KEY = 50;
const GAP = 5;

// From left to right. What comes after these ten belongs to the right pinky as well.
const FINGERS = ['pinky', 'ring', 'middle', 'left-index', 'left-index', 'right-index', 'right-index', 'middle', 'ring', 'pinky'];

const typing = (names) => names.split(' ').map((name, i) => ({ id: `key${name}`, width: KEY, finger: FINGERS[i] || 'pinky' }));
const other = (name, width, id = name) => ({ id: `key${id}`, width, name });

const NUMBERS = typing('1 2 3 4 5 6 7 8 9 0 Minus Equal');
const TOP = typing('Q W E R T Y U I O P BracketLeft BracketRight');
const HOME = typing('A S D F G H J K L Semicolon Quote');
const BOTTOM = typing('Z X C V B N M Comma Period Slash');

/** Gives every key its place. `rows` holds pairs of a left margin and keys. */
const placed = (rows, width) => {
  const keys = rows.flatMap(([margin, row], rowIndex) => {
    let x = margin;
    return row.map((key) => {
      const place = { ...key, x, y: rowIndex * (KEY + 10), height: KEY };
      x += key.width + GAP;
      return place;
    });
  });
  return { keys, width, height: rows.length * (KEY + 10) - 10 };
};

const NUMBER_ROW = [{ id: 'keyGrave', width: KEY, finger: 'pinky' }, ...NUMBERS, other('Backspace', 110)];
const LAST_ROW = [other('Ctrl', 110, 'CtrlLeft'), other('Alt', 110, 'AltLeft'), other('Space', 370),
  other('Alt', 110, 'AltRight'), other('Ctrl', 105, 'CtrlRight')];
const EXTRA = { id: 'keyIntlBackslash', width: KEY, finger: 'pinky' };
const BACKSLASH = { id: 'keyBackslash', width: KEY, finger: 'pinky' };

export const FULL = placed([
  [0, NUMBER_ROW],
  [0, [other('Tab', 80), ...TOP, { ...BACKSLASH, width: 80 }]],
  [0, [other('Caps', 90), ...HOME, other('Enter', 125)]],
  [0, [other('Shift', 115, 'ShiftLeft'), ...BOTTOM, other('Shift', 155, 'ShiftRight')]],
  [0, LAST_ROW],
], 825);

// Enter takes two rows, from the first of them
const TALL_ENTER = 'M749 60h72a4 4 0 0 1 4 4v102a4 4 0 0 1-4 4h-62a4 4 0 0 1-4-4v-56h-6a4 4 0 0 1-4-4v-42a4 4 0 0 1 4-4z';

/** European keyboards, and Canadian ones: with a key left of Z, and the last of the letters below Enter. */
export const FULL_EUROPEAN = placed([
  [0, NUMBER_ROW],
  [0, [other('Tab', 80), ...TOP, { ...other('Enter', 80), path: TALL_ENTER }]],
  [0, [other('Caps', 90), ...HOME, BACKSLASH]],
  [0, [other('Shift', 60, 'ShiftLeft'), EXTRA, ...BOTTOM, other('Shift', 155, 'ShiftRight')]],
  [0, LAST_ROW],
], 825);

/** Only the keys that lessons use, so that their letters are still readable on a phone. */
export const COMPACT = placed([
  [0, TOP.slice(0, 10)],
  [10, HOME.slice(0, 10)],
  [35, BOTTOM],
  [145, [other('Space', 300)]],
], 580);

/** The keys of COMPACT and those with accents. */
export const COMPACT_EUROPEAN = placed([
  [0, NUMBERS],
  [15, TOP],
  [30, [...HOME, BACKSLASH]],
  [0, [EXTRA, ...BOTTOM]],
  [180, [other('Space', 300)]],
], 685);

export const fitsCompact = (keyIds) => keyIds.every((id) => COMPACT.keys.some((key) => key.id === id));

export const LEFT_HAND = new Set(
  ['keyGrave', 'keyIntlBackslash', ...[NUMBERS, TOP, HOME, BOTTOM].flatMap((row) => row.slice(0, 5).map(({ id }) => id))],
);

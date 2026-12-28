// Which character each key types, for every layout. Everything else (the on-screen keyboard,
// the typing check and the choices in Settings) is derived from this.
// The backend has the same layouts in backend/lesson_data.py.

export const LAYOUTS = [
  { code: 'qwerty', name: 'QWERTY', description: 'The layout on most keyboards.' },
  { code: 'colemak', name: 'Colemak', description: 'Puts the most common letters under your fingers. Moves 17 keys and keeps Z, X, C and V in place.' },
  { code: 'colemakdh', name: 'Colemak DH', description: 'Colemak with D and H on the bottom row, so your index fingers reach sideways less.' },
  { code: 'dvorak', name: 'Dvorak', description: 'Vowels under your left hand, common consonants under your right. Almost every key moves.' },
  { code: 'workman', name: 'Workman', description: 'Puts common letters on the keys that are easiest to reach. Moves 21 keys.' },
];

export const layoutName = (code) => LAYOUTS.find((layout) => layout.code === code)?.name || 'QWERTY';

// Keys are named after what they type on QWERTY, row by row
const KEY_IDS = [
  'keyGrave', 'key1', 'key2', 'key3', 'key4', 'key5', 'key6', 'key7', 'key8', 'key9', 'key0', 'keyMinus', 'keyEqual',
  'keyQ', 'keyW', 'keyE', 'keyR', 'keyT', 'keyY', 'keyU', 'keyI', 'keyO', 'keyP', 'keyBracketLeft', 'keyBracketRight', 'keyBackslash',
  'keyA', 'keyS', 'keyD', 'keyF', 'keyG', 'keyH', 'keyJ', 'keyK', 'keyL', 'keySemicolon', 'keyQuote',
  'keyZ', 'keyX', 'keyC', 'keyV', 'keyB', 'keyN', 'keyM', 'keyComma', 'keyPeriod', 'keySlash',
  'keySpace',
];

const CHARACTERS = {
  qwerty: "`1234567890-=" + "qwertyuiop[]\\" + "asdfghjkl;'" + "zxcvbnm,./" + ' ',
  colemak: "`1234567890-=" + "qwfpgjluy;[]\\" + "arstdhneio'" + "zxcvbkm,./" + ' ',
  colemakdh: "`1234567890-=" + "qwfpbjluy;[]\\" + "arstgmneio'" + "xcdvzkh,./" + ' ',
  dvorak: "`1234567890[]" + "',.pyfgcrl/=\\" + "aoeuidhtns-" + ";qjkxbmwvz" + ' ',
  workman: "`1234567890-=" + "qdrwbjfup;[]\\" + "ashtgyneoi'" + "zxmcvkl,./" + ' ',
};

// What Shift adds is the same on all of these layouts
const SYMBOLS = "`1234567890-=[]\\;',./";
const SHIFTED_SYMBOLS = '~!@#$%^&*()_+{}|:"<>?';

const withShift = (character) => {
  const index = SYMBOLS.indexOf(character);
  return index >= 0 ? SHIFTED_SYMBOLS[index] : character.toUpperCase();
};

const withoutShift = (character) => {
  const index = SHIFTED_SYMBOLS.indexOf(character);
  return index >= 0 ? SYMBOLS[index] : character.toLowerCase();
};

export const needsShift = (character) => withoutShift(character) !== character;

const charactersOf = (layout) => CHARACTERS[layout] || CHARACTERS.qwerty;

/** The key that types `character` on `layout`, or undefined if there is none. */
export const keyFor = (character, layout) => KEY_IDS[charactersOf(layout).indexOf(withoutShift(character))];

/** What is printed on a key, such as 'A'. Empty for keys like Tab. */
export const labelOf = (keyId, layout) => (charactersOf(layout)[KEY_IDS.indexOf(keyId)] || '').toUpperCase();

/**
 * The computer reports `character` because it uses `keyboardLayout`. Returns which key was
 * pressed and what that key types on `learningLayout`, or null for characters of other layouts.
 */
export const translate = (character, keyboardLayout, learningLayout) => {
  const keyId = keyFor(character, keyboardLayout);
  if (!keyId) return null;
  const learned = charactersOf(learningLayout)[KEY_IDS.indexOf(keyId)];
  return { keyId, character: needsShift(character) ? withShift(learned) : learned };
};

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

const HOME_ROW = KEY_IDS.indexOf('keyA');

/** The layout with the most hits, or null if none fits. Then it isn't a keyboard with Latin letters. */
const bestLayout = (countHits, count) => {
  const [best] = LAYOUTS.map(({ code }) => ({ layout: code, hits: countHits(charactersOf(code)) })).sort((a, b) => b.hits - a.hits);
  return best.hits > count / 2 ? { layout: best.layout, isExact: best.hits === count } : null;
};

/**
 * What a keyboard types, from its first keys on the middle row, left to right. Goes by the characters
 * alone, so it also works for keyboards that change the layout themselves.
 */
export const layoutFromKeys = (typed) =>
  bestLayout((characters) => [...typed].filter((character, i) => characters[HOME_ROW + i] === character).length, typed.length);

/** The same from what the browser says about the letter keys, such as { KeyQ: 'q' }. */
export const closestLayout = (characterAt) => {
  const keys = KEY_IDS.map((id, index) => [characterAt[id.replace('key', 'Key')], index]).filter(([, index]) => /^key[A-Z]$/.test(KEY_IDS[index]));
  return bestLayout((characters) => keys.filter(([character, index]) => characters[index] === character).length, keys.length);
};

/** The key that types `character` on `layout`, or undefined if there is none. */
export const keyFor = (character, layout) => KEY_IDS[charactersOf(layout).indexOf(withoutShift(character))];

/** What is printed on a key, such as 'A'. Empty for keys like Tab. */
export const labelOf = (keyId, layout) => (charactersOf(layout)[KEY_IDS.indexOf(keyId)] || '').toUpperCase();

/** The key at a place on the keyboard, from the `code` of a key press. That is the same whatever the key types. */
export const keyAt = (code = '') => {
  const id = `key${code === 'Backquote' ? 'Grave' : code.replace(/^(Key|Digit)/, '')}`;
  return KEY_IDS.includes(id) ? id : undefined;
};

/** What `character` means to someone who practises the layout they already have: what their keys say. */
const characterOnOwnKeys = (character, { code, afterDead } = {}) => {
  if (code === 'Space') return ' ';
  if (!afterDead) return character;
  // ' and then e gives "é", ' and then t can give "'t"
  return [...character.normalize('NFD').replace(/[\u0300-\u036f]/g, '')].at(-1);
};

/**
 * Returns which key was pressed and what that key types on `learningLayout`, or null if we can't tell.
 *
 * `character` is what the computer made of it, and `keyboardLayout` is what the user says their keyboard
 * types. Keyboards in other countries have the same keys but type other characters, so the place of the
 * key (`press`, see useTypedKeys) goes first. The character decides
 * - on phones, which don't say which key it was
 * - when both layouts are the same: a British user finds " on the 2, not where Americans have it
 * - for keyboards that change the layout themselves: the computer then sees another key than was pressed
 */
export const translate = (character, keyboardLayout, learningLayout, press) => {
  const isOwn = keyboardLayout === learningLayout;
  const typed = isOwn ? characterOnOwnKeys(character, press) : character;
  const typedKey = keyFor(typed, keyboardLayout);
  const place = keyAt(press?.code);
  const changesItself = keyboardLayout !== 'qwerty' && place === keyFor(character, 'qwerty');

  const goByCharacter = typedKey && (!place || isOwn || changesItself);
  const keyId = goByCharacter ? typedKey : place;
  if (!keyId) return null;
  const learned = charactersOf(learningLayout)[KEY_IDS.indexOf(keyId)];
  const shifted = goByCharacter ? needsShift(typed) : press.shift;
  return { keyId, character: shifted ? withShift(learned) : learned };
};

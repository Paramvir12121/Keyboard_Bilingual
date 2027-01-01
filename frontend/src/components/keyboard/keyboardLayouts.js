// Which character each key types, for every layout. Everything else (the on-screen keyboard,
// the typing check and the choices in Settings) is derived from this.
// The backend has the same layouts in backend/lesson_data.py.
import { t } from '../../i18n/language';

export const LAYOUTS = [
  { code: 'qwerty', name: 'QWERTY', description: 'The layout on most keyboards.' },
  { code: 'colemak', name: 'Colemak', description: 'Puts the most common letters under your fingers. Moves 17 keys and keeps Z, X, C and V in place.' },
  { code: 'colemakdh', name: 'Colemak DH', description: 'Colemak with D and H on the bottom row, so your index fingers reach sideways less.' },
  { code: 'dvorak', name: 'Dvorak', description: 'Vowels under your left hand, common consonants under your right. Almost every key moves.' },
  { code: 'workman', name: 'Workman', description: 'Puts common letters on the keys that are easiest to reach. Moves 21 keys.' },
  { code: 'azerty', name: 'AZERTY (France)', description: 'The layout on most keyboards in France. É, È, Ç and À have their own keys, and numbers need Shift.' },
  { code: 'bepo', name: 'BÉPO', description: 'Made for French: the most common letters rest under your fingers, and É, È, À, Ê and Ç have their own keys.' },
  { code: 'canada', name: 'French (Canada)', description: 'QWERTY with a key for É. The other accents take two keys. Windows calls it Canadian French.' },
  { code: 'canadamulti', name: 'Canadian Multilingual', description: 'QWERTY with keys for É, È, À, Ù and Ç. The Canadian standard, also called CSA.' },
];

export const layoutName = (code) => t(LAYOUTS.find((layout) => layout.code === code)?.name || 'QWERTY');

// Keys are named after what they type on QWERTY, row by row. keyIntlBackslash is the one left of Z that
// American keyboards don't have.
const KEY_IDS = [
  'keyGrave', 'key1', 'key2', 'key3', 'key4', 'key5', 'key6', 'key7', 'key8', 'key9', 'key0', 'keyMinus', 'keyEqual',
  'keyQ', 'keyW', 'keyE', 'keyR', 'keyT', 'keyY', 'keyU', 'keyI', 'keyO', 'keyP', 'keyBracketLeft', 'keyBracketRight', 'keyBackslash',
  'keyA', 'keyS', 'keyD', 'keyF', 'keyG', 'keyH', 'keyJ', 'keyK', 'keyL', 'keySemicolon', 'keyQuote',
  'keyZ', 'keyX', 'keyC', 'keyV', 'keyB', 'keyN', 'keyM', 'keyComma', 'keyPeriod', 'keySlash',
  'keySpace', 'keyIntlBackslash',
];

// On French layouts, the key that is right of the home row on European keyboards is \ on American ones
const CHARACTERS = {
  qwerty: "`1234567890-=" + "qwertyuiop[]\\" + "asdfghjkl;'" + "zxcvbnm,./" + ' ',
  colemak: "`1234567890-=" + "qwfpgjluy;[]\\" + "arstdhneio'" + "zxcvbkm,./" + ' ',
  colemakdh: "`1234567890-=" + "qwfpbjluy;[]\\" + "arstgmneio'" + "xcdvzkh,./" + ' ',
  dvorak: "`1234567890[]" + "',.pyfgcrl/=\\" + "aoeuidhtns-" + ";qjkxbmwvz" + ' ',
  workman: "`1234567890-=" + "qdrwbjfup;[]\\" + "ashtgyneoi'" + "zxmcvkl,./" + ' ',
  azerty: "²&é\"'(-è_çà)=" + "azertyuiop^$*" + "qsdfghjklmù" + "wxcvbn,;:!" + ' <',
  bepo: "$\"«»()@+-/*=%" + "bépoè^vdljzwç" + "auie,ctsrnm" + "àyx.k'qghf" + ' ê',
  canada: "#1234567890-=" + "qwertyuiop^¸<" + "asdfghjkl;`" + "zxcvbnm,.é" + ' «',
  canadamulti: "/1234567890-=" + "qwertyuiop^çà" + "asdfghjkl;è" + "zxcvbnm,.é" + ' ù',
};

// What Shift adds, besides capital letters: [without, with]
const AMERICAN = ["`1234567890-=[]\\;',./", '~!@#$%^&*()_+{}|:"<>?'];
const SHIFT = {
  azerty: ["²&é\"'(-è_çà)=^$*ù,;:!<", '~1234567890°+¨£µ%?./§>'],
  bepo: ["$\"«»()@+-/*=%^,.'", '#1234567890°`!;:?'],
  canada: ["#1234567890-=^¸<;`,.«", '|!"/$%?&*()_+^¨>:`\'.»'],
  canadamulti: ["/1234567890-=^;,.", '\\!@#$%?&*()_+¨:\'"'],
};
const symbolsOf = (layout) => SHIFT[layout] || AMERICAN;

const withShift = (character, layout) => {
  const [plain, shifted] = symbolsOf(layout);
  const index = plain.indexOf(character);
  return index >= 0 ? shifted[index] : character.toUpperCase();
};

const charactersOf = (layout) => CHARACTERS[layout] || CHARACTERS.qwerty;

// Keys that type nothing until the next letter comes: ^ and then e gives ê
const DEAD = { azerty: '^¨', bepo: '^', canada: '^¨`¸', canadamulti: '^¨' };
const MARKS = { '^': '\u0302', '¨': '\u0308', '`': '\u0300', '¸': '\u0327' };

export const isDead = (character, layout) => Boolean(DEAD[layout]?.includes(character));

/** An accent and a letter in one, such as ^ and e. Without a match: the letter alone. */
export const withAccent = (accent, letter) => {
  const together = (letter + MARKS[accent]).normalize('NFC');
  return together.length === 1 ? together : letter;
};

/** 'e' for 'é'. The same character if it has no accent. */
export const withoutAccent = (character) => character.normalize('NFD')[0];

/** { keyId, shift } for a character that one key types, or null. A dead key counts only as itself. */
const strokeFor = (character, layout) => {
  const characters = charactersOf(layout);
  const direct = characters.indexOf(character);
  if (direct >= 0) return { keyId: KEY_IDS[direct], shift: false };
  const shifted = [...characters].findIndex((plain) => withShift(plain, layout) === character);
  return shifted >= 0 ? { keyId: KEY_IDS[shifted], shift: true } : null;
};

/** The keys to press for a character, one after the other: [{ keyId, shift }]. Empty if the layout can't type it. */
export const strokesFor = (character, layout) => {
  if (!character) return [];
  const single = strokeFor(character, layout);
  if (single) return [single];
  const [letter, mark] = character.normalize('NFD');
  const accent = [...(DEAD[layout] || '')].find((dead) => MARKS[dead] === mark);
  const strokes = accent && mark ? [strokeFor(accent, layout), strokeFor(letter, layout)] : [];
  return strokes.every(Boolean) ? strokes : [];
};

export const canType = (character, layout) => strokesFor(character, layout).length > 0;

/** Whether a layout is made for French: it types é, if only with two keys. */
export const hasAccents = (layout) => canType('é', layout);

/** The first six letters of the top row, as in Q W E R T Y. */
export const topRow = (layout) => [...'QWERTY'].map((key) => charactersOf(layout)[KEY_IDS.indexOf(`key${key}`)]);

const REPLACEMENTS = { '[': '(', ']': ')', '{': '(', '}': ')', '&': '+' };

/** A text without the signs that a layout has no key for. It stays as long as it was. Accents stay: see typingSession.js. */
export const typeable = (text, layout) => [...text].map((character) =>
  (canType(withoutAccent(character), layout) || canType(character, layout) ? character : REPLACEMENTS[character] || '-')).join('');

const HOME_ROW = KEY_IDS.indexOf('keyA');

/** The layout with the most hits, or null if none fits. Then it isn't a keyboard with Latin letters. */
const bestLayout = (countHits, count) => {
  const [best] = LAYOUTS.map(({ code }) => ({ layout: code, hits: countHits(charactersOf(code)) })).sort((a, b) => b.hits - a.hits);
  return best.hits > count / 2 ? { layout: best.layout, isExact: best.hits === count } : null;
};

// The keys that tell the QWERTY keyboards of Canada and the US apart
const TELLING = ['keyBracketLeft', 'keyBracketRight', 'keySlash', 'keyQuote'];

/**
 * What a keyboard types, from its first keys on the middle row, left to right. Goes by the characters
 * alone, so it also works for keyboards that change the layout themselves.
 */
export const layoutFromKeys = (typed) =>
  bestLayout((characters) => [...typed].filter((character, i) => characters[HOME_ROW + i] === character).length, typed.length);

/** The same from what the browser says about the keys, such as { KeyQ: 'q' }. */
export const closestLayout = (characterAt) => {
  const keys = KEY_IDS.map((id, index) => [characterAt[id.replace('key', 'Key')], index]).filter(([, index]) => /^key[A-Z]$/.test(KEY_IDS[index]));
  const found = bestLayout((characters) => keys.filter(([character, index]) => characters[index] === character).length, keys.length);
  if (found?.layout !== 'qwerty' || characterAt.Slash !== 'é') return found; // É is what Canadian keyboards have there
  // The browser leaves out dead keys, or gives their accent
  const hits = (layout) => TELLING.filter((id) => {
    const character = charactersOf(layout)[KEY_IDS.indexOf(id)];
    const typed = characterAt[id.replace('key', '')];
    return typed === character || (typed === undefined && isDead(character, layout));
  }).length;
  const [best] = ['qwerty', 'canada', 'canadamulti'].map((layout) => [layout, hits(layout)]).sort((a, b) => b[1] - a[1]);
  return best[1] > 1 ? { ...found, layout: best[0] } : found;
};

/** The key that types `character` on `layout`, or undefined if there is none. For an accent of two keys: the letter's. */
export const keyFor = (character, layout) => strokesFor(character, layout).at(-1)?.keyId;

/** What is printed on a key, such as 'A'. Empty for keys like Tab. */
export const labelOf = (keyId, layout) => plainLabelOf(keyId, layout).toUpperCase();

/** What it types without Caps Lock, such as 'a'. */
export const plainLabelOf = (keyId, layout) => charactersOf(layout)[KEY_IDS.indexOf(keyId)] || '';

/** What is printed above it if Shift is needed for numbers, as on AZERTY. */
export const upperLabelOf = (keyId, layout) => {
  if (!/^key\d$/.test(keyId)) return '';
  const label = withShift(charactersOf(layout)[KEY_IDS.indexOf(keyId)], layout);
  return /\d/.test(label) ? label : '';
};

export const hasExtraKey = (layout) => KEY_IDS.length === charactersOf(layout).length;

/** The key at a place on the keyboard, from the `code` of a key press. That is the same whatever the key types. */
export const keyAt = (code = '') => {
  const id = `key${code === 'Backquote' ? 'Grave' : code.replace(/^(Key|Digit)/, '')}`;
  return KEY_IDS.includes(id) ? id : undefined;
};

/** What `character` means to someone who practises the layout they already have: what their keys say. */
const characterOnOwnKeys = (character, { code, afterDead } = {}, layout) => {
  if (code === 'Space') return ' ';
  if (!afterDead) return character;
  // Where the layout has accents of two keys, the browser puts them together, or tells what the second key types
  if (DEAD[layout]) return character;
  // ' and then e gives "é", ' and then t can give "'t"
  return [...character.normalize('NFD').replace(/[\u0300-\u036f]/g, '')].at(-1);
};

const isLetter = (character) => /^\p{L}$/u.test(character);

/** What a key types with Shift and Caps Lock as they are. `typed` is what the computer made of it. */
const characterAt = (learned, layout, typed, { shift, capsLock }) => {
  const shifted = withShift(learned, layout);
  if (!isLetter(learned) || shifted !== learned.toUpperCase()) { // such as é on AZERTY, with a number above it
    return shift ? shifted : capsLock ? learned.toUpperCase() : learned;
  }
  // Shift turns Caps Lock around on some computers and not on others, so a letter tells more than the keys
  const isCapital = /^[a-z]$/i.test(typed) ? typed !== typed.toLowerCase() : Boolean(shift) !== Boolean(capsLock);
  return isCapital ? shifted : learned;
};

/**
 * Returns which key was pressed and what that key types on `learningLayout`, or null if we can't tell.
 * With `isDead`, the character is an accent that waits for the next letter.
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
  const place = keyAt(press?.code);
  const typed = isOwn ? characterOnOwnKeys(character, press, keyboardLayout) : character;

  // A finished accent, from the second of its two keys or from a phone
  if (isOwn && typed.length === 1 && typed !== withoutAccent(typed) && !strokeFor(typed, learningLayout)) {
    return { keyId: keyFor(typed, learningLayout) || keyFor(withoutAccent(typed), learningLayout), character: typed };
  }

  const stroke = strokeFor(typed, keyboardLayout) || (!place && strokeFor(withoutAccent(typed), keyboardLayout));
  const changesItself = keyboardLayout !== 'qwerty' && place === strokeFor(character, 'qwerty')?.keyId;
  const goByCharacter = stroke && (!place || isOwn || changesItself);
  const keyId = goByCharacter ? stroke.keyId : place;
  if (!keyId) return null;
  const learned = charactersOf(learningLayout)[KEY_IDS.indexOf(keyId)];
  if (!learned) return hasExtraKey(keyboardLayout) ? { keyId, character: '' } : null; // the key left of Z, which types nothing here
  const result = goByCharacter
    ? (stroke.shift ? withShift(learned, learningLayout) : learned)
    : characterAt(learned, learningLayout, character, press);
  return { keyId, character: result, isDead: isDead(result, learningLayout) };
};

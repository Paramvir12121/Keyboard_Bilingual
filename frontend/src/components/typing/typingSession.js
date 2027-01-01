// The rules of a typing session, kept apart from the screen.
import { canType, strokesFor, typeable, withAccent, withoutAccent } from '../keyboard/keyboardLayouts';

/** Lessons are stored with spaces between the words; older ones with commas. */
export const lessonWords = (words = '') =>
  words.split(words.includes(' ') ? /\s+/ : ',').map((word) => word.trim()).filter(Boolean);

export const shuffled = (items) => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

const CONNECTED = ['Mindful', 'Sentences'];

/** What to type. Some lessons are connected texts; the words of all others come in a new order each time. */
export const lessonText = ({ words, subtopic }) => {
  const inOrder = lessonWords(words);
  return (CONNECTED.includes(subtopic) ? inOrder : shuffled(inOrder)).join(' ');
};

/** A text for a layout. Without `accentsRequired`, e counts for é, as it always does where there is no é. */
export const newSession = ({ text, layout, accentsRequired = true }) => ({
  text: typeable(text, layout),
  layout,
  accentsRequired,
  accent: '', // typed, and waiting for its letter
  cursor: 0,
  isWrong: false,
  typed: 0,
  errors: 0,
  times: [], // when each character was typed correctly
  mistakes: [], // the place in the text of each error
  errorKeys: {}, // the characters that should have been typed, and how often each was missed
  startedAt: null,
  pausedAt: null,
  endedAt: null,
});

export const pause = (session, time) =>
  (session.startedAt === null || session.endedAt !== null || session.pausedAt !== null ? session : { ...session, pausedAt: time });

/** Moves everything before the pause forward, as if it had just happened: so the pause counts nowhere. */
export const resume = (session, time) => {
  if (session.pausedAt === null) return session;
  const paused = time - session.pausedAt;
  return { ...session, pausedAt: null, startedAt: session.startedAt + paused, times: session.times.map((at) => at + paused) };
};

/** Stops at a time limit, wherever the user is. */
export const stop = (session, time) =>
  (session.startedAt === null || session.endedAt !== null ? session : { ...session, endedAt: time });

/** What the user has to type now: e for é, if the accent isn't required or the layout doesn't have it. */
export const wantedCharacter = ({ text, cursor, layout, accentsRequired }) => {
  const character = text[cursor];
  return !character || (accentsRequired && canType(character, layout)) ? character : withoutAccent(character);
};

/** Whether what was typed is right. `accent` is what came before it, for accents that take two keys. */
const isRight = (session, character) => {
  const { accent } = session;
  const shown = session.text[session.cursor];
  const expected = wantedCharacter(session);
  if (character === expected || character === shown) return true;
  if (!accent) return false;
  // The computer may have put the two together already. A wrong accent has been counted, so it is forgiven.
  return withAccent(accent, character) === shown || (session.isWrong && withoutAccent(character) === expected);
};

/** Called for each typed character. The clock starts with the first and stops with the last. */
export const typeCharacter = (session, { character, time, isDead = false }) => {
  if (session.endedAt !== null) return session;
  const expected = wantedCharacter(session);
  if (session.accent && character === ' ' && expected !== ' ') return { ...session, accent: '' }; // changed their mind
  const next = { ...session, accent: isDead ? character : '', startedAt: session.startedAt ?? time };
  const isFirstOfTwo = isDead && strokesFor(expected, session.layout).length > 1
    && withAccent(character, withoutAccent(expected)) === expected;
  // Harmless where e counts for é: both are fine
  if (isFirstOfTwo || (isDead && withAccent(character, expected) === session.text[session.cursor])) return { ...next, isWrong: false };
  next.typed += 1;

  if (!isRight(session, character)) {
    return {
      ...next,
      isWrong: true,
      errors: session.errors + 1,
      mistakes: [...session.mistakes, session.cursor],
      errorKeys: { ...session.errorKeys, [expected]: (session.errorKeys[expected] || 0) + 1 },
    };
  }
  const cursor = session.cursor + 1;
  return { ...next, isWrong: false, cursor, times: [...session.times, time], endedAt: cursor === session.text.length ? time : null };
};

/** WPM uses the standard word of five characters, so short and long words count fairly. */
const measured = ({ length, seconds, typed, errors, ...rest }) => ({
  wpm: seconds > 0 ? length / 5 / (seconds / 60) : 0,
  accuracy: typed > 0 ? ((typed - errors) / typed) * 100 : 0,
  length,
  seconds,
  typed,
  errors,
  ...rest,
});

/** About what was typed, which is all of it unless the time ran out. */
export const statsOf = (session) => {
  const { typed, errors, errorKeys, mistakes, times, startedAt, endedAt } = session;
  const text = [...session.text].slice(0, session.cursor).map((_, cursor) => wantedCharacter({ ...session, cursor })).join('');
  return measured({ length: text.length, seconds: (endedAt - startedAt) / 1000, typed, errors, errorKeys, mistakes, times, startedAt, text });
};

const countKeys = (keys) => keys.reduce((counts, key) => ({ ...counts, [key]: (counts[key] || 0) + 1 }), {});

/** The statistics of a piece of the text, from the character `from` to the one before `to`. */
export const statsOfPiece = ({ text, mistakes, times, startedAt }, from, to) => {
  const missed = mistakes.filter((index) => index >= from && index < to);
  return measured({
    length: to - from,
    seconds: (times[to - 1] - (from ? times[from - 1] : startedAt)) / 1000,
    typed: to - from + missed.length,
    errors: missed.length,
    errorKeys: countKeys(missed.map((index) => text[index])),
  });
};

/** The statistics of two texts typed one after the other, as if they were one. */
export const statsTogether = (first, second) => {
  const errorKeys = { ...first.errorKeys };
  Object.entries(second.errorKeys).forEach(([key, count]) => { errorKeys[key] = (errorKeys[key] || 0) + count; });
  const sum = (name) => first[name] + second[name];
  return measured({ length: sum('length'), seconds: sum('seconds'), typed: sum('typed'), errors: sum('errors'), errorKeys });
};

// The rules of switch training, kept apart from the screen.
import { shuffled } from '../../components/typing/typingSession';

export const LINES = 8;
const LINE_LENGTH = 32;
const OPENING = 10; // letters that count as "just after a switch"

const lineOf = (words) => {
  const line = [];
  while (words.length && line.join(' ').length < LINE_LENGTH) line.push(words.pop());
  return line.join(' ');
};

/** Lines that take turns: new layout, old layout, and so on. Learned words repeat if there are few. */
export const newLines = ({ words, all_words: allWords }, newLayout, oldLayout) => {
  const enough = (list) => [...shuffled(list), ...shuffled(list), ...shuffled(list)];
  const pools = { [newLayout]: enough(words), [oldLayout]: shuffled(allWords.filter((word) => word.length < 9)) };
  return Array.from({ length: LINES }, (_, index) => {
    const layout = index % 2 ? oldLayout : newLayout;
    return { layout, text: lineOf(pools[layout]) };
  });
};

const average = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

/**
 * How much slower the first letters of a line are than the rest of it. Within one line, so that a
 * layout that is slower anyway doesn't count as a slowdown.
 */
const slowdownOf = ({ times }) => {
  if (times.length < 2 * OPENING) return null;
  const opening = (times[OPENING] - times[0]) / OPENING;
  const rest = (times.at(-1) - times[OPENING]) / (times.length - 1 - OPENING);
  return rest > 0 ? opening / rest - 1 : null;
};

/** `finished` holds the statistics of each line, with its layout, in the order they were typed. */
export const summaryOf = (finished, newLayout) => {
  const speedOn = (isNew) => {
    const lines = finished.filter(({ layout }) => (layout === newLayout) === isNew);
    const minutes = lines.reduce((sum, { seconds }) => sum + seconds, 0) / 60;
    return minutes ? Math.round(lines.reduce((sum, { length }) => sum + length, 0) / 5 / minutes) : 0;
  };
  const typed = finished.reduce((sum, line) => sum + line.typed, 0);
  const errors = finished.reduce((sum, line) => sum + line.errors, 0);
  const slowdowns = finished.slice(1).map(slowdownOf).filter((value) => value !== null); // no switch before the first
  const errorKeys = {};
  finished.filter(({ layout }) => layout === newLayout).forEach((line) => {
    Object.entries(line.errorKeys).forEach(([key, count]) => { errorKeys[key] = (errorKeys[key] || 0) + count; });
  });
  return {
    newSpeed: speedOn(true),
    oldSpeed: speedOn(false),
    accuracy: Math.round(((typed - errors) / typed) * 100),
    slowdown: slowdowns.length ? Math.max(0, Math.round(average(slowdowns) * 100)) : 0,
    errorKeys, // of the new layout only: the server collects weak keys from them
  };
};

// What to do after a lesson, kept apart from the screen.

const MOST_KEYS = 3;
const CAN_BE_PRACTICED = /[\p{L}\d.,;/?!:'-]/u; // the server has words for these
const FEWEST_MISSES = 2; // once can happen to anyone

/**
 * 'next', 'again', or { keys } to practice. Accuracy decides: speed comes by itself, and mistakes are
 * learned as well.
 */
export const adviceFor = ({ accuracy, errorKeys }, accuracyGoal, canPractice) => {
  if (Math.round(accuracy) >= accuracyGoal) return 'next';
  const keys = [...new Set(Object.entries(errorKeys)
    .filter(([key, count]) => CAN_BE_PRACTICED.test(key) && count >= FEWEST_MISSES)
    .sort((a, b) => b[1] - a[1])
    .map(([key]) => key.toLowerCase()))].slice(0, MOST_KEYS);
  return keys.length && canPractice ? { keys } : 'again';
};

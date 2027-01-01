// What someone wants from the website, and what follows from it.
import { getLanguage } from '../i18n/language';

// As in EDITABLE_SETTINGS in backend/namespaces/settings.py
export const AIMS = [
  ['layout', 'Learn a new keyboard layout', 'Such as Colemak, Dvorak or AZERTY, on the keyboard you have. You keep your old layout.'],
  ['language', 'Type in another language', 'In French or English, with the accents in the right places.'],
  ['speed', 'Type faster on my keyboard', 'The layout you know stays. You work on your speed and on the keys you miss.'],
];

/** For people who were never asked, such as those from before the question, their layouts tell. */
export const goalOf = ({ goal, user_learning_layout: learning, keyboard_layout: own }) =>
  goal || (learning === own ? 'speed' : 'layout');

/** The language of the lessons, tests and puzzles. That of the website, unless another one was chosen. */
export const typingLanguage = (settings) => settings?.typing_language || settings?.language || getLanguage();

const SLOW = 25; // words per minute: about as fast as people who look for each letter
const ACCURATE = 90; // percent

/**
 * What helps most on a layout that someone knows: 'lessons' from the home row on, 'weak' for Weak Keys, or 'tests'.
 * `missed` are the keys missed most often.
 */
export const nextPractice = ({ speed, accuracy, missed }) => {
  if (speed < SLOW) return 'lessons';
  return accuracy !== null && accuracy < ACCURATE && missed.length ? 'weak' : 'tests';
};

/** A quarter more than now, in steps of 5 and within the 30 to 100 of the setup's slider. */
export const suggestedSpeed = (speed) => Math.min(100, Math.max(30, Math.round((speed * 1.25) / 5) * 5));

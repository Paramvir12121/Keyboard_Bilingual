import { Fragment, createElement, useSyncExternalStore } from 'react';

// The words of the website. English is written where it is used, and is the key to look up the French in
// fr.json, which is only downloaded for those who read French. scripts/check_french.mjs finds missing ones.
// Don't call `t` outside of components and functions: the words have to follow when the language changes.

export const LANGUAGES = [['en', 'English'], ['fr', 'Français']]; // as in backend/lesson_data.py
const NAMES = { en: 'English', fr: 'French' };
const LOAD = { fr: () => import('./fr.json') };
const STORED = 'language';
const CHOSEN = 'languageChosen'; // by a visitor, which counts more than what an account has

let language = 'en';
let dictionary = {};
const listeners = new Set();

const isKnown = (code) => LANGUAGES.some(([known]) => known === code);

const read = (name) => {
  try {
    return localStorage.getItem(name);
  } catch {
    return null; // blocked by the browser
  }
};
const write = (name, value) => {
  try {
    if (value === null) localStorage.removeItem(name);
    else localStorage.setItem(name, value);
  } catch { /* then it only lasts until the page is closed */ }
};

/** French has a space before these signs, where no line may break. */
const withSpaces = (text) => text.replace(/ ([:;!?%»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');

export const getLanguage = () => language;

/** Shows the website in another language. Without a connection, it stays as it is. */
export const setLanguage = async (code) => {
  if (!isKnown(code)) return;
  write(STORED, code);
  if (code === language) return;
  try {
    const words = LOAD[code] ? (await LOAD[code]()).default : {};
    dictionary = Object.fromEntries(Object.entries(words).map(([key, text]) => [key, withSpaces(text)]));
  } catch (error) {
    console.error('Could not load the language:', error);
    return;
  }
  language = code;
  document.documentElement.lang = code;
  listeners.forEach((listener) => listener());
};

/** Before the first page: what was used last in this browser, or else what the browser prefers. */
export const startLanguage = () => {
  const stored = read(STORED);
  return setLanguage(isKnown(stored) ? stored : (navigator.language || '').slice(0, 2).toLowerCase());
};

/** For visitors without an account, or who aren't logged in. The next login takes it over. */
export const chooseLanguage = (code) => {
  write(CHOSEN, 'true');
  return setLanguage(code);
};

/** What the server has to know at login. */
export const languageForLogin = () => ({ language, language_chosen: read(CHOSEN) === 'true' });
export const forgetChoice = () => write(CHOSEN, null);

export const useLanguage = () => useSyncExternalStore((listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
}, getLanguage);

/** The text in the user's language, with `values` in place of {names}. */
export const t = (text, values = {}) =>
  (dictionary[text] ?? text).replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);

/** The same for values that are elements, such as a link in a sentence. */
export const rich = (text, values) => (dictionary[text] ?? text).split(/\{(\w+)\}/).map((part, i) =>
  createElement(Fragment, { key: i }, i % 2 ? values[part] : part));

/** What a language is called in the user's own one. `inText` is for the middle of a sentence. */
export const languageName = (code, inText = false) => (inText && language === 'fr' ? t(NAMES[code]).toLowerCase() : t(NAMES[code]));

export const wpm = (speed) => t('{speed} WPM', { speed });
export const percent = (number) => t('{number}%', { number });

/** A date in the user's language. `options` as for toLocaleDateString. */
/** 'E', 'E and R' or 'E, R and T'. */
export const listOf = (names) =>
  (names.length > 1 ? t('{first} and {last}', { first: names.slice(0, -1).join(', '), last: names.at(-1) }) : names[0]);

export const dateText = (date, options) => new Date(date).toLocaleDateString(language === 'fr' ? 'fr' : 'en-US', options);

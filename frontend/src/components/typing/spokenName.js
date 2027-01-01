import { t } from '../../i18n/language';

// Screen readers skip most punctuation, and read "S" and "s" the same
const NAMES = {
  ' ': 'space', '`': 'backtick', '~': 'tilde', '!': 'exclamation mark', '@': 'at sign', '#': 'hash',
  '$': 'dollar sign', '%': 'percent sign', '^': 'caret', '&': 'ampersand', '*': 'asterisk',
  '(': 'left parenthesis', ')': 'right parenthesis', '-': 'hyphen', '_': 'underscore', '=': 'equals sign',
  '+': 'plus sign', '[': 'left bracket', ']': 'right bracket', '{': 'left brace', '}': 'right brace',
  '\\': 'backslash', '|': 'vertical bar', ';': 'semicolon', ':': 'colon', "'": 'apostrophe',
  '"': 'quotation mark', ',': 'comma', '.': 'period', '<': 'less than sign', '>': 'greater than sign',
  '/': 'slash', '?': 'question mark',
};

/** How to say a character out loud, such as "comma" or "capital S". */
export const spokenName = (character) => {
  if (NAMES[character]) return t(NAMES[character]);
  return character === character.toLowerCase() ? character : t('capital {letter}', { letter: character });
};

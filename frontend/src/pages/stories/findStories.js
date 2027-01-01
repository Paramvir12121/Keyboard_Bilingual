import { totalPassages } from './storyPlace';
import { getLanguage, t } from '../../i18n/language';

const inOrder = (a, b) => a.localeCompare(b, getLanguage());
const ARTICLES = { en: /^(The|A|An) /, fr: /^(Les |Le |La |L')/ };
const withoutArticle = ({ title, language }) => title.replace(ARTICLES[language], '');
const lastName = (author) => author.split(' ').at(-1);

// [what it is called, how to compare two stories]. The first one is about the user, see findStories.
export const SORTINGS = {
  recent: ['Last Typed'],
  title: ['Title', (a, b) => inOrder(withoutArticle(a), withoutArticle(b))],
  author: ['Author', (a, b) => inOrder(lastName(a.author), lastName(b.author)) || a.year - b.year],
  shortest: ['Shortest First', (a, b) => totalPassages(a) - totalPassages(b)],
  longest: ['Longest First', (a, b) => totalPassages(b) - totalPassages(a)],
  oldest: ['Oldest First', (a, b) => a.year - b.year],
};

/** Without accents and punctuation, so that "monkeys paw" finds "The Monkey's Paw". */
const simple = (text) => text.normalize('NFD').replace(/[^\p{L}\p{N}\s]/gu, '').toLowerCase();

/**
 * The stories that have every word of `search` in their title, author, genre, year or description,
 * in `language` or in any if that is ''. `typed` holds the ids of those the user has started, the latest first.
 */
export const findStories = (stories, { search, sorting, language, typed }) => {
  const words = simple(search).split(/\s+/).filter(Boolean);
  const found = stories.filter(({ title, author, genre, year, description, language: own }) => {
    if (language && own !== language) return false;
    const text = simple(`${title} ${author} ${t(genre)} ${year} ${t(description)}`);
    return words.every((word) => text.includes(word));
  });
  const rank = ({ id }) => (typed.includes(id) ? typed.indexOf(id) : typed.length);
  return found.sort(SORTINGS[sorting][1] || ((a, b) => rank(a) - rank(b)));
};

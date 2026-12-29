import { t } from '../../i18n/language';

// A place in a story is { chapter, passage }, both counted from 0. After the last passage,
// `chapter` is the number of chapters.

export const isFinished = (story, place) => place.chapter >= story.chapters.length;

/** The place itself, or the closest one that exists, in case the story has changed. */
export const existing = (story, { chapter, passage }) => {
  if (chapter >= story.chapters.length) return { chapter: story.chapters.length, passage: 0 };
  return { chapter, passage: Math.min(passage, story.chapters[chapter].passages - 1) };
};

export const isSame = (a, b) => a.chapter === b.chapter && a.passage === b.passage;

export const previousPlace = (story, { chapter, passage }) => {
  if (passage) return { chapter, passage: passage - 1 };
  return chapter ? { chapter: chapter - 1, passage: story.chapters[chapter - 1].passages - 1 } : null;
};

export const nextPlace = (story, { chapter, passage }) =>
  passage + 1 < story.chapters[chapter].passages ? { chapter, passage: passage + 1 } : { chapter: chapter + 1, passage: 0 };

export const chapterName = (story, chapter) => story.chapters[existing(story, { chapter, passage: 0 }).chapter].title;

/**
 * Whether the passage was typed before, while the user is further on: then their place stays where it is.
 * `score` is the one the passage has, if any. Passages from before there were scores have none.
 */
export const isRetake = (place, saved, score) =>
  !isSame(place, saved) && (Boolean(score) || (place.chapter === saved.chapter && place.passage < saved.passage));

/** Best scores by passage, from the server and from this visit. */
export const bestScores = (...lists) => {
  const best = {};
  lists.flat().forEach((result) => {
    if (!best[result.passage] || result.score > best[result.passage].score) best[result.passage] = result;
  });
  return best;
};

/** Such as "chapter 3, The Story". Letters, parts and stories without chapters have no number in their title. */
export const chapterLabel = (story, chapter) => {
  const name = chapterName(story, chapter);
  return /^\d+\. /.test(name) ? t('chapter {name}', { name: name.replace('.', ',') }) : name;
};

/** For a button. The chapter is only in it if it is another one than `current`. */
export const placeName = (story, { chapter, passage }, current) => {
  const title = chapterName(story, chapter);
  const number = title.match(/^\d+(?=\. )/);
  const passageText = t('Passage {number}', { number: passage + 1 });
  if (chapter === current) return passageText;
  return `${number ? t('Chapter {number}', { number: number[0] }) : title}, ${passageText}`;
};

const passagesIn = (chapters) => chapters.reduce((sum, { passages }) => sum + passages, 0);

export const totalPassages = (story) => passagesIn(story.chapters);

/** Whole percent, but 100 only at the end and at least 1 after the first passage. */
export const percentDone = (story, place) => {
  if (isFinished(story, place)) return 100;
  const done = passagesIn(story.chapters.slice(0, place.chapter)) + place.passage;
  return done && Math.min(99, Math.max(1, Math.round((done / totalPassages(story)) * 100)));
};

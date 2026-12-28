// A place in a story is { chapter, passage }, both counted from 0. After the last passage,
// `chapter` is the number of chapters.

export const isFinished = (story, place) => place.chapter >= story.chapters.length;

/** The place itself, or the closest one that exists, in case the story has changed. */
export const existing = (story, { chapter, passage }) => {
  if (chapter >= story.chapters.length) return { chapter: story.chapters.length, passage: 0 };
  return { chapter, passage: Math.min(passage, story.chapters[chapter].passages - 1) };
};

export const nextPlace = (story, { chapter, passage }) =>
  passage + 1 < story.chapters[chapter].passages ? { chapter, passage: passage + 1 } : { chapter: chapter + 1, passage: 0 };

export const chapterName = (story, chapter) => story.chapters[existing(story, { chapter, passage: 0 }).chapter].title;

const passagesIn = (chapters) => chapters.reduce((sum, { passages }) => sum + passages, 0);

/** Whole percent, but 100 only at the end and at least 1 after the first passage. */
export const percentDone = (story, place) => {
  if (isFinished(story, place)) return 100;
  const done = passagesIn(story.chapters.slice(0, place.chapter)) + place.passage;
  return done && Math.min(99, Math.max(1, Math.round((done / passagesIn(story.chapters)) * 100)));
};

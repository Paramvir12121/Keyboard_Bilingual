// What someone can go on with on the dashboard.
import { accuracyNow, missedKeys, resultsOn, speedNow } from '../../components/stats/statistics';
import { nextLesson } from '../../hooks/getLessons';
import { nextPractice } from '../../hooks/goal';
import ROUTES from '../../Routes';
import { listOf, t } from '../../i18n/language';
import STORIES from '../stories/stories.json';
import { existing, isFinished, placeName } from '../stories/storyPlace';

const progress = (completed, mastered, total) => {
  if (!completed) return t('0 of {total} lessons completed', { total });
  const text = completed > 1
    ? t('{count} of {total} lessons completed', { count: completed, total })
    : t('1 of {total} lessons completed', { total });
  return `${text}, ${mastered === 1 ? t('1 mastered') : t('{count} mastered', { count: mastered })}`;
};

const lessonActivity = (lessonData) => {
  const { lessons, completed_lessons: completed, mastered_lessons: mastered = [] } = lessonData;
  if (!lessons.length) return undefined;
  const next = nextLesson(lessonData);
  const note = progress(completed.length, mastered.length, lessons.length);
  return next ? {
    id: 'lesson',
    title: next.title,
    description: next.description,
    note,
    action: completed.length ? t('Start Next Lesson') : t('Start First Lesson'),
    path: ROUTES.LESSON_PAGE(next.id),
    menu: [t('Next Lesson'), next.title],
  } : {
    id: 'lesson',
    title: t('You Completed Every Lesson'),
    description: t('Repeat any of them below, or choose another layout in Settings.'),
    note,
    action: t('Choose a Layout'),
    path: ROUTES.SETTINGS,
  };
};

/** The story that was typed last, unless it is finished. `storyPlaces` has the latest one first. */
const storyActivity = (storyPlaces) => {
  const saved = storyPlaces.find(({ story }) => STORIES.some(({ id }) => id === story));
  const story = saved && STORIES.find(({ id }) => id === saved.story);
  if (!story || isFinished(story, saved)) return undefined;
  const place = existing(story, saved);
  const description = t('{place} of {total}', {
    place: placeName(story, place, story.chapters.length > 1 ? undefined : 0), total: story.chapters[place.chapter].passages,
  });
  return {
    id: 'story',
    title: story.title,
    description,
    action: t('Continue Story'),
    path: ROUTES.STORY_PAGE(story.id),
    menu: [t('Continue {title}', { title: story.title }), description],
  };
};

const weakActivity = (missed) => ({
  id: 'weak',
  title: t('Weak Keys: {keys}', { keys: listOf(missed.slice(0, 3)) }),
  description: t('You missed these most. Practice them in real words.'),
  action: t('Practice These Keys'),
  path: ROUTES.WEAK_KEYS,
  menu: [t('Weak Keys'), t('Words made of the keys you missed most lately.')],
});

const testsActivity = () => ({
  id: 'tests',
  title: t('Speed Tests'),
  description: t('You missed few keys, so you can work on your speed.'),
  action: t('Choose a Speed Test'),
  path: ROUTES.SPEED_TEST,
  menu: [t('Speed Tests'), t('Common words, always the same ones, to compare your speed.')],
});

/**
 * Everything to go on with, the best first: the story for those who typed it last, then what helps most to type
 * faster for those who want that, or else the next lesson. `history` is null if it couldn't be loaded.
 */
export const nextUp = ({ lessonData, storyPlaces, history, settings }) => {
  const results = resultsOn(history || [], settings.user_learning_layout);
  const missed = missedKeys(results).filter((key) => key !== t('Space'));
  const activities = [
    lessonActivity(lessonData),
    storyActivity(storyPlaces),
    missed.length > 0 && weakActivity(missed),
    results.length > 0 && testsActivity(),
  ].filter(Boolean);

  const last = history?.findLast(({ kind }) => kind === 'lesson' || kind === 'story');
  const isFaster = settings.goal === 'speed' && results.length > 0;
  const wanted = [
    last?.kind === 'story' && 'story',
    isFaster && nextPractice({ speed: speedNow(results), accuracy: accuracyNow(results), missed }),
    'lesson',
  ];
  const first = wanted.map((id) => activities.find((activity) => activity.id === id)).find(Boolean) || activities[0];
  // After the last lesson there is no next one to offer in the menu
  return [first, ...activities.filter((activity) => activity !== first && activity.menu)].filter(Boolean);
};

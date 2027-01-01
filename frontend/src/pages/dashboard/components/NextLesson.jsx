import { Link } from 'react-router-dom';
import ROUTES from '../../../Routes';
import { nextLesson } from '../../../hooks/getLessons';
import { t } from '../../../i18n/language';

const progress = (completed, mastered, total) => {
  if (!completed) return t('0 of {total} lessons completed', { total });
  const text = completed > 1
    ? t('{count} of {total} lessons completed', { count: completed, total })
    : t('1 of {total} lessons completed', { total });
  return `${text}, ${mastered === 1 ? t('1 mastered') : t('{count} mastered', { count: mastered })}`;
};

/**
 * The first thing on the dashboard: where to go on. `children` are further buttons. `instead` is for what helps more
 * than a lesson: { title, description, action, path }. The next lesson is then the second button.
 */
const NextLesson = ({ lessonData, instead, children }) => {
  const { lessons, completed_lessons: completed, mastered_lessons: mastered = [] } = lessonData;
  const next = nextLesson(lessonData);
  if (!lessons.length) return null;
  const lesson = next ? {
    title: next.title,
    description: next.description,
    action: completed.length ? t('Start Next Lesson') : t('Start First Lesson'),
    path: ROUTES.LESSON_PAGE(next.id),
  } : {
    title: t('You Completed Every Lesson'),
    description: t('Repeat any of them below, or choose another layout in Settings.'),
    action: t('Choose a Layout'),
    path: ROUTES.SETTINGS,
  };
  const first = instead || lesson;

  return (
    <section className="next-lesson" aria-labelledby="next-lesson-title">
      <div className="next-lesson-text">
        <h2 id="next-lesson-title">{first.title}</h2>
        <p>{first.description}</p>
        <p>{progress(completed.length, mastered.length, lessons.length)}</p>
      </div>
      <div className="next-lesson-buttons">
        <Link to={first.path} className="btn btn-primary">{first.action}</Link>
        {instead && next && <Link to={lesson.path} className="btn btn-secondary">{lesson.action}</Link>}
        {children}
      </div>
    </section>
  );
};

export default NextLesson;

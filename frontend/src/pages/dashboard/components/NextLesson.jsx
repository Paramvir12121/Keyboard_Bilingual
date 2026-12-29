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

/** The first thing on the dashboard: where to go on. `children` are further buttons. */
const NextLesson = ({ lessonData, children }) => {
  const { lessons, completed_lessons: completed, mastered_lessons: mastered = [] } = lessonData;
  const next = nextLesson(lessonData);
  if (!lessons.length) return null;

  return (
    <section className="next-lesson" aria-labelledby="next-lesson-title">
      <div className="next-lesson-text">
        <h2 id="next-lesson-title">{next ? next.title : t('You Completed Every Lesson')}</h2>
        <p>{next ? next.description : t('Repeat any of them below, or choose another layout in Settings.')}</p>
        <p>{progress(completed.length, mastered.length, lessons.length)}</p>
      </div>
      <div className="next-lesson-buttons">
        {next
          ? <Link to={ROUTES.LESSON_PAGE(next.id)} className="btn btn-primary">{completed.length ? t('Start Next Lesson') : t('Start First Lesson')}</Link>
          : <Link to={ROUTES.SETTINGS} className="btn btn-primary">{t('Choose a Layout')}</Link>}
        {children}
      </div>
    </section>
  );
};

export default NextLesson;

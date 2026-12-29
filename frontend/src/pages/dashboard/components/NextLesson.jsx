import { Link } from 'react-router-dom';
import ROUTES from '../../../Routes';
import { t } from '../../../i18n/language';

/** The first thing on the dashboard: where to go on. `children` are further buttons. */
const NextLesson = ({ lessonData: { lessons, completed_lessons: completed }, children }) => {
  const next = lessons.find((lesson) => !completed.includes(lesson.id));
  if (!lessons.length) return null;

  return (
    <section className="next-lesson" aria-labelledby="next-lesson-title">
      <div className="next-lesson-text">
        <h2 id="next-lesson-title">{next ? next.title : t('You Completed Every Lesson')}</h2>
        <p>{next ? next.description : t('Repeat any of them below, or choose another layout in Settings.')}</p>
        <p>{completed.length > 1
          ? t('{count} of {total} lessons completed', { count: completed.length, total: lessons.length })
          : t(completed.length ? '1 of {total} lessons completed' : '0 of {total} lessons completed', { total: lessons.length })}</p>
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

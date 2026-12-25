import { Link } from 'react-router-dom';
import ROUTES from '../../../Routes';

/** The first thing on the dashboard: where to go on. `children` are further buttons. */
const NextLesson = ({ lessonData: { lessons, completed_lessons: completed }, children }) => {
  const next = lessons.find((lesson) => !completed.includes(lesson.id));
  if (!lessons.length) return null;

  return (
    <section className="next-lesson" aria-labelledby="next-lesson-title">
      <div className="next-lesson-text">
        <h2 id="next-lesson-title">{next ? next.title : 'You Completed Every Lesson'}</h2>
        <p>{next ? next.description : 'Repeat any of them below, or choose another layout in Settings.'}</p>
        <p>{completed.length} of {lessons.length} lessons completed</p>
      </div>
      <div className="next-lesson-buttons">
        {next
          ? <Link to={ROUTES.LESSON_PAGE(next.id)} className="btn btn-primary">Start {completed.length ? 'Next' : 'First'} Lesson</Link>
          : <Link to={ROUTES.SETTINGS} className="btn btn-primary">Choose a Layout</Link>}
        {children}
      </div>
    </section>
  );
};

export default NextLesson;

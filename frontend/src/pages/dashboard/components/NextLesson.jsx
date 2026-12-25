import { Link } from 'react-router-dom';
import ROUTES from '../../../Routes';

/** The first thing on the dashboard: where to go on. */
const NextLesson = ({ lessonData: { lessons, completed_lessons: completed } }) => {
  const next = lessons.find((lesson) => !completed.includes(lesson.id));
  if (!lessons.length) return null;

  return (
    <section className="next-lesson" aria-labelledby="next-lesson-title">
      <div>
        <h2 id="next-lesson-title">{next ? next.title : 'You Completed Every Lesson'}</h2>
        <p>{next ? next.description : 'Repeat any of them below, or choose another layout in Settings.'}</p>
        <p>{completed.length} of {lessons.length} lessons completed</p>
      </div>
      {next
        ? <Link to={ROUTES.LESSON_PAGE(next.id)} className="btn btn-primary">Start Next Lesson</Link>
        : <Link to={ROUTES.SETTINGS} className="btn btn-primary">Choose a Layout</Link>}
    </section>
  );
};

export default NextLesson;

import Button from 'react-bootstrap/Button';
import { Link } from 'react-router-dom';
import ROUTES from '../../../Routes';
import { t } from '../../../i18n/language';

// One main button: the next lesson or, after the last one, the dashboard
const ResultNavbar = ({ lesson, pathFor, onRetake }) => (
  <nav className="result-navbar" aria-label={t('Lessons')}>
    {lesson.next_id && <Link to={pathFor(lesson.next_id)} className="btn btn-primary">{t('Next Lesson')}</Link>}
    <Button variant="secondary" onClick={onRetake}>{t('Retake Lesson')}</Button>
    {lesson.previous_id && <Link to={pathFor(lesson.previous_id)} className="btn btn-secondary">{t('Previous Lesson')}</Link>}
    <Link to={ROUTES.DASHBOARD} className={`btn btn-${lesson.next_id ? 'secondary' : 'primary'}`}>{t('Back to Dashboard')}</Link>
  </nav>
);

export default ResultNavbar;

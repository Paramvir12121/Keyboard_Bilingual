import Button from 'react-bootstrap/Button';
import { Link } from 'react-router-dom';
import ROUTES from '../../../Routes';
import { listOf, percent, t } from '../../../i18n/language';

/** `advice` (see advice.js) decides which button is the main one, and says why. */
const ResultNavbar = ({ lesson, pathFor, onRetake, isBusy, advice, accuracyGoal }) => {
  const names = advice.keys && listOf(advice.keys.map((key) => key.toUpperCase()));
  const look = (kind) => (kind === (advice.keys ? 'keys' : advice) ? 'primary' : 'secondary');
  const isSpeedTest = lesson.keyboard_type === 'all';

  return (
    <>
      {!isSpeedTest && (
        <p className="advice">
          {advice === 'next' && t('Lesson mastered.')}
          {advice === 'again' && t('Lesson completed. Type it with {goal} accuracy to master it: slower is fine.', { goal: percent(accuracyGoal) })}
          {advice.keys && t('Lesson completed. Most mistakes were on {keys}. Practice them before you go on.', { keys: names })}
        </p>
      )}
      <nav className="result-navbar" aria-label={t('Lessons')}>
        {advice.keys && (
          <Link to={`${ROUTES.WEAK_KEYS}?keys=${encodeURIComponent(advice.keys.join(''))}&lesson=${lesson.id}`} className="btn btn-primary">
            {t('Practice {keys}', { keys: names })}
          </Link>
        )}
        {advice === 'again' && <Button onClick={onRetake} disabled={isBusy}>{t('Retake Lesson')}</Button>}
        {lesson.next_id && <Link to={pathFor(lesson.next_id)} className={`btn btn-${look('next')}`}>{t('Next Lesson')}</Link>}
        {advice !== 'again' && <Button variant="secondary" onClick={onRetake} disabled={isBusy}>{t('Retake Lesson')}</Button>}
        {lesson.previous_id && <Link to={pathFor(lesson.previous_id)} className="btn btn-secondary">{t('Previous Lesson')}</Link>}
        <Link to={ROUTES.DASHBOARD} className={`btn btn-${advice === 'next' && !lesson.next_id ? 'primary' : 'secondary'}`}>{t('Back to Dashboard')}</Link>
      </nav>
    </>
  );
};

export default ResultNavbar;

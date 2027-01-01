import { Link } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import ROUTES from '../../Routes';  // Import the routes
import { percent, t, wpm } from '../../i18n/language';

// `heading` is the level below the heading above the cards
const LessonList = ({ id, title, description, completed, mastered, best, to = ROUTES.LESSON_PAGE(id), heading: Heading = 'h3' }) => {
    return (
        <div className={`lesson-card ${completed ? 'completed-lesson' : ''}`}>
            <div className="lesson-info">
                <Heading className="h5">
                    {/* stretched-link makes the whole card open the lesson */}
                    <Link to={to} className="lesson-link stretched-link">{title}</Link>
                </Heading>
                <p>{description}</p>
            </div>
            {completed && best && (
                <div className="lesson-best">
                    <strong className={mastered ? 'mastered' : ''}><Icon name={mastered ? 'star' : 'check'} /> {mastered ? t('Mastered') : t('Completed')}</strong>
                    <span>{t('Best Speed: {speed}', { speed: wpm(best.speed) })}</span>
                    <span>{t('Best Accuracy: {accuracy}', { accuracy: percent(best.accuracy) })}</span>
                </div>
            )}
        </div>
    );
};

export default LessonList;

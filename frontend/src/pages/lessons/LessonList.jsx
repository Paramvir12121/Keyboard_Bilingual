import { Link } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import ROUTES from '../../Routes';  // Import the routes

// `heading` is the level below the heading above the cards
const LessonList = ({ id, title, description, completed, userTypingData = [], to = ROUTES.LESSON_PAGE(id), heading: Heading = 'h3' }) => {
    // Filter the userTypingData to get all the entries for the current lesson
    const lessonTypingData = userTypingData.filter(data => data.lesson_id === id);

    // Find the highest score and accuracy from the filtered data
    const highestScore = Math.max(0, ...lessonTypingData.map(data => data.score));
    const highestAccuracy = Math.max(0, ...lessonTypingData.map(data => data.accuracy));

    return (
        <div className={`lesson-card ${completed ? 'completed-lesson' : ''}`}>
            <div className="lesson-info">
                <Heading className="h5">
                    {/* stretched-link makes the whole card open the lesson */}
                    <Link to={to} className="lesson-link stretched-link">{title}</Link>
                </Heading>
                <p>{description}</p>
            </div>
            {completed && lessonTypingData.length > 0 && (
                <div className="lesson-best">
                    <span><Icon name="check" className="text-primary" /> Best Speed: {highestScore} WPM</span>
                    <span>Best Accuracy: {highestAccuracy}%</span>
                </div>
            )}
        </div>
    );
};

export default LessonList;

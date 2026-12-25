import React from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleCheck } from '@fortawesome/free-solid-svg-icons';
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
            <div className="lesson-content">
                {/* Left 3/4 section for lesson info */}
                <div className="lesson-info">
                    <Heading className="h5">
                        {/* stretched-link makes the whole card open the lesson */}
                        <Link to={to} className="lesson-link stretched-link">{title}</Link>
                    </Heading>
                    <p>{description}</p>
                </div>

                {/* Right 1/4 section for score and accuracy */}
                {completed && lessonTypingData.length > 0 && (
                    <div className="completed-lesson-right">
                        <p><FontAwesomeIcon icon={faCircleCheck} className="text-primary" /> Best Speed: {highestScore} WPM</p>
                        <p>Best Accuracy: {highestAccuracy}%</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default LessonList;

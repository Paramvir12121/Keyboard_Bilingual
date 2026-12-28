import { useState } from 'react';
import LessonList from './LessonList';
import Button from 'react-bootstrap/Button';
import { Link } from 'react-router-dom';
import ROUTES from '../../Routes';

const TOPIC_HELP = {
    'Home Row': 'The middle row, where your fingers rest. Start here.',
    'Top Row': 'The row above the home row.',
    'Bottom Row': 'The row below the home row.',
    'Mindful Practice': 'Calm texts to type slowly, with attention to your breath, your posture and each finger. Go for accuracy here, not speed.',
    'Speed Test': 'Common English words, to see how fast you are on the layout you are learning.',
};

// `lessonData` comes from getLessons, `userTypingData` from getUserLesonData
const LessonLists = ({ lessonData, userTypingData }) => {
    const [chosenTopic, setChosenTopic] = useState('');

    const completedLessons = lessonData.completed_lessons;
    const groupedLessons = {};
    lessonData.lessons.forEach((lesson) => {
        const topic = lesson.topic || 'Uncategorized';
        groupedLessons[topic] = [...(groupedLessons[topic] || []), lesson];
    });
    const selectedTopic = chosenTopic || Object.keys(groupedLessons)[0];

    if (!selectedTopic) {
        return (
            <p className="m-4">
                There are no lessons for this layout yet. You can choose another one in <Link to={ROUTES.SETTINGS}>Settings</Link>.
            </p>
        );
    }

    return (
        <>
            <div className="topics" role="group" aria-label="Topics">
                {Object.keys(groupedLessons).map((topic) => (
                    <Button
                        active={topic === selectedTopic}
                        aria-pressed={topic === selectedTopic}
                        onClick={() => setChosenTopic(topic)}
                        className="toggle-button topic-button"
                        key={topic}
                    >
                        {topic}
                    </Button>
                ))}
            </div>

            <section className="appear" key={selectedTopic} aria-labelledby="topic-title">
                <h2 id="topic-title">{selectedTopic}</h2>
                {TOPIC_HELP[selectedTopic] && <p>{TOPIC_HELP[selectedTopic]}</p>}
                <div className="lesson-grid">
                    {/* Completed lessons go to the end */}
                    {[...groupedLessons[selectedTopic]]
                        .sort((a, b) => completedLessons.includes(a.id) - completedLessons.includes(b.id))
                        .map((lesson) => (
                            <LessonList
                                key={lesson.id}
                                id={lesson.id}
                                title={lesson.title}
                                description={lesson.description}
                                completed={completedLessons.includes(lesson.id)}
                                userTypingData={userTypingData}
                            />
                        ))}
                </div>
            </section>
        </>
    );
};

export default LessonLists;

import { useState } from 'react';
import LessonList from './LessonList';
import Button from 'react-bootstrap/Button';
import { Link } from 'react-router-dom';
import ROUTES from '../../Routes';
import { nextLesson } from '../../hooks/getLessons';
import { percent, rich, t } from '../../i18n/language';

const TOPIC_HELP = {
    'Home Row': 'The middle row, where your fingers rest. Start here.',
    'Top Row': 'The row above the home row.',
    'Bottom Row': 'The row below the home row.',
    Accents: 'The keys for é, è and the other accents. Some take two keys: first the accent, then the letter.',
    'Letter Groups': 'Letters that often follow each other, such as T and H. Type each group in one go.',
    'Capital Letters': 'Shift with the little finger of one hand, the letter with the other hand.',
    Punctuation: 'Periods, commas, quotation marks and other signs, in real sentences.',
    Numbers: 'The row above the letters. On AZERTY and BÉPO, numbers need Shift.',
    'Mindful Practice': 'Calm texts to type slowly, with attention to your breath, your posture and each finger. Go for accuracy here, not speed.',
    'Speed Test': 'Common English words, to see how fast you are on the layout you are learning.',
};

// `lessonData` comes from getLessons, `userTypingData` from getUserLesonData
const LessonLists = ({ lessonData, userTypingData }) => {
    const [chosenTopic, setChosenTopic] = useState('');

    const { completed_lessons: completedLessons, mastered_lessons: masteredLessons = [], accuracy_goal: accuracyGoal } = lessonData;
    // Mastered lessons go to the end, after the other completed ones
    const rank = ({ id }) => completedLessons.includes(id) + masteredLessons.includes(id);
    const groupedLessons = {};
    lessonData.lessons.forEach((lesson) => {
        const topic = lesson.topic || 'Uncategorized';
        groupedLessons[topic] = [...(groupedLessons[topic] || []), lesson];
    });
    const selectedTopic = chosenTopic || nextLesson(lessonData)?.topic || Object.keys(groupedLessons)[0];

    if (!selectedTopic) {
        return (
            <p className="m-4">
                {rich('There are no lessons for this layout yet. You can choose another one in {link}.', { link: <Link to={ROUTES.SETTINGS}>{t('Settings')}</Link> })}
            </p>
        );
    }

    return (
        <>
            <div className="topics" role="group" aria-label={t('Topics')}>
                {Object.keys(groupedLessons).map((topic) => (
                    <Button
                        active={topic === selectedTopic}
                        aria-pressed={topic === selectedTopic}
                        onClick={() => setChosenTopic(topic)}
                        className="toggle-button topic-button"
                        key={topic}
                    >
                        {t(topic)}
                    </Button>
                ))}
            </div>

            <section className="appear" key={selectedTopic} aria-labelledby="topic-title">
                <h2 id="topic-title">{t(selectedTopic)}</h2>
                {TOPIC_HELP[selectedTopic] && <p>{t(TOPIC_HELP[selectedTopic])}</p>}
                {accuracyGoal > 0 && <p className="mastery-help">{t('You master a lesson with {accuracy} accuracy, your goal in Settings.', { accuracy: percent(accuracyGoal) })}</p>}
                <div className="lesson-grid">
                    {[...groupedLessons[selectedTopic]]
                        .sort((a, b) => rank(a) - rank(b))
                        .map((lesson) => (
                            <LessonList
                                key={lesson.id}
                                id={lesson.id}
                                title={lesson.title}
                                description={lesson.description}
                                completed={completedLessons.includes(lesson.id)}
                                mastered={masteredLessons.includes(lesson.id)}
                                userTypingData={userTypingData}
                            />
                        ))}
                </div>
            </section>
        </>
    );
};

export default LessonLists;

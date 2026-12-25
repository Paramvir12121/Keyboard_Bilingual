import { useState } from 'react';
import LessonList from './LessonList';
import { Container, Row, Col, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import ROUTES from '../../Routes';

const TOPIC_HELP = {
    'Home Row': 'The middle row, where your fingers rest. Start here.',
    'Top Row': 'The row above the home row.',
    'Bottom Row': 'The row below the home row.',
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
        <Container fluid>
            <Row className="align-items-start">
                {/* Vertical Navbar for topics */}
                <Col xs={12} md={3} xl={2}>
                    <div className="nav-column" role="group" aria-label="Topics">
                        {Object.keys(groupedLessons).map(topic => (
                            <Button
                                active={topic === selectedTopic}
                                aria-pressed={topic === selectedTopic}
                                onClick={() => setChosenTopic(topic)}
                                className='toggle-button topic-button'
                                key={topic}
                            >
                                {topic}
                            </Button>
                        ))}
                    </div>
                </Col>

                {/* Lessons list on the right */}
                <Col xs={12} md={9} xl={10} className='lesson-list-column appear' key={selectedTopic}>
                    <h2>{selectedTopic}</h2>
                    {TOPIC_HELP[selectedTopic] && <p>{TOPIC_HELP[selectedTopic]}</p>}
                    <Row>
                        {/* Completed lessons go to the end */}
                        {[...groupedLessons[selectedTopic]]
                            .sort((a, b) => completedLessons.includes(a.id) - completedLessons.includes(b.id))
                            .map((lesson) => (
                                <Col key={lesson.id} xs={12}>
                                    <LessonList
                                        id={lesson.id}
                                        title={lesson.title}
                                        description={lesson.description}
                                        completed={completedLessons.includes(lesson.id)}
                                        userTypingData={userTypingData}
                                    />
                                </Col>
                            ))}
                    </Row>
                </Col>
            </Row>
        </Container>
    );
};

export default LessonLists;

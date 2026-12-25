import React, { useState, useEffect } from 'react';
import LessonList from './LessonList';
import baseApi from '../../hooks/baseApi';
import { getUserLesonData } from '../../hooks/getUserStats';
import { Alert, Container, Row, Col, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import Cookies from 'js-cookie';
import ROUTES from '../../Routes';

// The dashboard already has the user's results and passes them in; the lesson list page doesn't
const LessonLists = ({ userTypingData }) => {
    const [groupedLessons, setGroupedLessons] = useState(null);
    const [selectedTopic, setSelectedTopic] = useState('');
    const [completedLessons, setCompletedLessons] = useState([]);
    const [loadFailed, setLoadFailed] = useState(false);
    const [fetchedTypingData, setFetchedTypingData] = useState([]);

    useEffect(() => {
        const fetchLessons = async () => {
            try {
                // The server picks the lessons for the layout being learned
                const { data } = await baseApi().get('/lessons/all');
                Cookies.set('completePercentage', data.completion_percentage);
                setCompletedLessons(data.completed_lessons);

                const grouped = {};
                data.lessons.forEach((lesson) => {
                    const topic = lesson.topic || 'Uncategorized';
                    grouped[topic] = [...(grouped[topic] || []), lesson];
                });
                setGroupedLessons(grouped);
                setSelectedTopic(Object.keys(grouped)[0] || '');
            } catch (error) {
                console.error('Error fetching lessons:', error);
                setLoadFailed(true);
            }
        };

        fetchLessons();
        if (!userTypingData) {
            getUserLesonData()
                .then(setFetchedTypingData)
                .catch((error) => console.error('Error fetching typing data:', error)); // only the scores are missing
        }
    }, []);

    if (loadFailed) {
        return <Alert variant="danger" className="m-4">We couldn&apos;t load your lessons. Please refresh the page.</Alert>;
    }
    if (!groupedLessons) return null;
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
                                onClick={() => setSelectedTopic(topic)}
                                className='topic-button'
                                key={topic}
                            >
                                {topic}
                            </Button>
                        ))}
                    </div>
                </Col>

                {/* Lessons list on the right */}
                <Col xs={12} md={9} xl={10} className='lesson-list-column'>
                    <h2>{selectedTopic}</h2>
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
                                        userTypingData={userTypingData || fetchedTypingData}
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

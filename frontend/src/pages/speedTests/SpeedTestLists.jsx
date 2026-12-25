import React, { useState, useEffect } from 'react';
import SpeedTestList from './SpeedTestList';
import baseApi from '../../hooks/baseApi';
import { Alert, Container, Row, Col } from 'react-bootstrap';
import Loading from '../../components/common/Loading';

const SpeedTestLists = () => {
    const [speedTests, setSpeedTests] = useState(null);
    const [loadFailed, setLoadFailed] = useState(false);

    useEffect(() => {
        baseApi().get('/lessons/all')
            .then(({ data }) => setSpeedTests(data.lessons.filter(lesson => lesson.topic === 'Speed Test')))
            .catch((error) => {
                console.error('Error fetching speed tests:', error);
                setLoadFailed(true);
            });
    }, []);

    if (loadFailed) {
        return <Alert variant="danger" className="m-4">We couldn&apos;t load the speed tests. Please refresh the page.</Alert>;
    }
    if (!speedTests) return <Loading />;

    return (
        <Container>
            <h1>Speed Tests</h1>
            {speedTests.length === 0 && <p>There are no speed tests yet.</p>}
            <Row>
                {speedTests.map((lesson) => (
                    <Col key={lesson.id} xs={12}>
                        <SpeedTestList
                            id={lesson.id}
                            title={lesson.title}
                            description={lesson.description}
                        />
                    </Col>
                ))}
            </Row>
        </Container>
    );
};

export default SpeedTestLists;

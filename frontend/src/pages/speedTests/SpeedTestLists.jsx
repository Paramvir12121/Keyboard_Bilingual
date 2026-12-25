import React from 'react';
import SpeedTestList from './SpeedTestList';
import baseApi from '../../hooks/baseApi';
import { Container, Row, Col } from 'react-bootstrap';
import useLoad from '../../hooks/useLoad';
import LoadError from '../../components/common/LoadError';
import Loading from '../../components/common/Loading';

const SpeedTestLists = () => {
    const { data: speedTests, error, reload } = useLoad(async () => {
        const { data } = await baseApi().get('/lessons/all');
        return data.lessons.filter((lesson) => lesson.topic === 'Speed Test');
    });

    if (error) return <LoadError title="We couldn't load the speed tests" error={error} onRetry={reload} />;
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

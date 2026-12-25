import React from 'react';
import AccuracyGraph from '../../../components/graphs/AccuracyGraph';
import TypingSpeedGraph from '../../../components/graphs/TypingSpeedGraph';
import Row from 'react-bootstrap/Row';
import Col from 'react-bootstrap/Col';
import StatsBar from './StatsBar';
import FirstLoginMessage from '../../../components/firstLogin/FirstLoginMessage';

const Graphs = ({ userTypingData, userSettingsData, onStartSetup, onStartTyping }) => {
  if (!userTypingData.length) {
    return <FirstLoginMessage layout={userSettingsData.user_learning_layout} startSetup={onStartSetup} closeOverlay={onStartTyping} />;
  }

  return (
    <>
      <h1 className="visually-hidden">Dashboard</h1>
      <StatsBar userTypingData={userTypingData} userSettingsData={userSettingsData} />
      <Row>
        <Col md={6} className="mb-3">
          <TypingSpeedGraph userTypingData={userTypingData} speedGoal={userSettingsData.typing_speed_goal} />
        </Col>
        <Col md={6} className="mb-3">
          <AccuracyGraph userTypingData={userTypingData} accuracyGoal={userSettingsData.accuracy_goal} />
        </Col>
      </Row>
    </>
  );
};

export default Graphs;

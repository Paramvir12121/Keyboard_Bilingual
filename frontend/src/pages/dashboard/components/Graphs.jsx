import React from 'react';
import { AccuracyGraph, TypingSpeedGraph } from '../../../components/graphs/LazyGraphs';
import Row from 'react-bootstrap/Row';
import Col from 'react-bootstrap/Col';
import StatsBar from './StatsBar';
import FirstLoginMessage from '../../../components/firstLogin/FirstLoginMessage';

const Graphs = ({ userTypingData, userSettingsData, onStartSetup, onStartTyping }) => {
  if (!userTypingData || !userSettingsData) {
    return null;
  }

  if (!userTypingData.length) {
    return <FirstLoginMessage startSetup={onStartSetup} closeOverlay={onStartTyping} />;
  }

  return (
    <>
      <h1 className="visually-hidden">Dashboard</h1>
      <StatsBar userTypingData={userTypingData} userSettingsData={userSettingsData} />
      <Row>
        <Col lg={6} className="mb-3">
          <TypingSpeedGraph userTypingData={userTypingData} speedGoal={userSettingsData.typing_speed_goal} />
        </Col>
        <Col lg={6} className="mb-3">
          <AccuracyGraph userTypingData={userTypingData} accuracyGoal={userSettingsData.accuracy_goal} />
        </Col>
      </Row>
    </>
  );
};

export default Graphs;

import React from 'react';
import AccuracyGraph from '../../../components/graphs/AccuracyGraph';
import TypingSpeedGraph from '../../../components/graphs/TypingSpeedGraph';
import NextLesson from './NextLesson';
import StatsBar from './StatsBar';
import FirstLoginMessage from '../../../components/firstLogin/FirstLoginMessage';

const Graphs = ({ lessonData, userTypingData, userSettingsData, onStartSetup, onStartTyping }) => {
  if (!userTypingData.length) {
    return <FirstLoginMessage layout={userSettingsData.user_learning_layout} startSetup={onStartSetup} closeOverlay={onStartTyping} />;
  }

  return (
    <>
      <h1 className="visually-hidden">Dashboard</h1>
      <NextLesson lessonData={lessonData} />
      <StatsBar userTypingData={userTypingData} userSettingsData={userSettingsData} />
      <div className="graphs">
        <TypingSpeedGraph userTypingData={userTypingData} speedGoal={userSettingsData.typing_speed_goal} />
        <AccuracyGraph userTypingData={userTypingData} accuracyGoal={userSettingsData.accuracy_goal} />
      </div>
    </>
  );
};

export default Graphs;

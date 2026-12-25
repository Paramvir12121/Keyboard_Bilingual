import React from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import GoalReached from '../../../components/common/GoalReached';

const averageOf = (values) => {
  const numbers = values.filter((value) => typeof value === 'number');
  return numbers.length ? numbers.reduce((sum, value) => sum + value, 0) / numbers.length : 0;
};

/** The key missed most often. The results hold entries such as 'a:3', and ',:1' for the comma. */
const mostMissedKey = (results) => {
  const counts = {};
  results.flatMap((result) => result.error_keys || []).forEach((entry) => {
    const count = Number(entry.slice(2));
    if (count > 0) counts[entry[0]] = (counts[entry[0]] || 0) + count;
  });
  const [key] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] || ['None'];
  return key === ' ' ? 'Space' : key;
};

const StatsBar = ({ userTypingData, userSettingsData }) => {
  const speed = averageOf(userTypingData.slice(-5).map((result) => result.score));
  const accuracy = averageOf(userTypingData.map((result) => result.accuracy));
  const stats = [
    ['Speed Goal', `${userSettingsData.typing_speed_goal || 'N/A'} WPM`],
    ['Avg Speed (Last 5)', `${speed.toFixed(2)} WPM`, <GoalReached key="speed" value={speed} goal={userSettingsData.typing_speed_goal} />],
    ['Problematic Key', mostMissedKey(userTypingData)],
    userSettingsData.show_success_rate
      && ['Accuracy', `${accuracy.toFixed(2)}%`, <GoalReached key="accuracy" value={accuracy} goal={userSettingsData.accuracy_goal} />],
    userSettingsData.show_average_time
      && ['Avg Time', `${averageOf(userTypingData.map((result) => result.completion_time)).toFixed(0)} sec`],
  ].filter(Boolean);

  return (
    <div className="stats-bar">
      <Container>
        <Row as="dl" className="justify-content-center align-items-center">
          {stats.map(([name, value, goalReached]) => (
            <Col xs={6} md className="text-center" key={name}>
              <dt>{name}</dt>
              <dd>{value} {goalReached}</dd>
            </Col>
          ))}
        </Row>
      </Container>
    </div>
  );
};

export default StatsBar;

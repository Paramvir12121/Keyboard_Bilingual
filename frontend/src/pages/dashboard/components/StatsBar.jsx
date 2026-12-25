import React from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import GoalReached from '../../../components/common/GoalReached';

/** Rounded, because a tenth of a word per minute means nothing. */
const averageOf = (values) => {
  const numbers = values.filter((value) => typeof value === 'number');
  return numbers.length ? Math.round(numbers.reduce((sum, value) => sum + value, 0) / numbers.length) : 0;
};

/** The key missed most often. The results hold entries such as 'a:3', and ',:1' for the comma. */
const mostMissedKey = (results) => {
  const counts = {};
  results.flatMap((result) => result.error_keys || []).forEach((entry) => {
    const count = Number(entry.slice(2));
    if (count > 0) counts[entry[0]] = (counts[entry[0]] || 0) + count;
  });
  const [key] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] || [''];
  if (!key) return 'None so far';
  return key === ' ' ? 'Space' : key.toUpperCase();
};

const StatsBar = ({ userTypingData, userSettingsData }) => {
  const speed = averageOf(userTypingData.slice(-5).map((result) => result.score));
  const accuracy = averageOf(userTypingData.map((result) => result.accuracy));
  const stats = [
    ['Speed Goal', `${userSettingsData.typing_speed_goal || 'N/A'} WPM`],
    ['Average Speed (Last 5)', `${speed} WPM`, <GoalReached key="speed" value={speed} goal={userSettingsData.typing_speed_goal} />],
    ['Most Missed Key', mostMissedKey(userTypingData)],
    userSettingsData.show_success_rate
      && ['Average Accuracy', `${accuracy}%`, <GoalReached key="accuracy" value={accuracy} goal={userSettingsData.accuracy_goal} />],
    userSettingsData.show_average_time
      && ['Average Time', `${averageOf(userTypingData.map((result) => result.completion_time))} sec`],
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

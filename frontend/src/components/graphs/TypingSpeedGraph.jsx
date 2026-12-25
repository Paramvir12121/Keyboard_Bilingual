import LineGraph from './LineGraph';

const TypingSpeedGraph = ({ userTypingData, speedGoal = 50 }) => {
  const speeds = userTypingData.map((entry) => entry.score).filter((value) => typeof value === 'number');
  // Room for the best speed and the goal
  const max = Math.max(40, speedGoal, ...speeds) + 10;
  const ticks = Array.from({ length: Math.floor(max / 25) + 1 }, (_, i) => i * 25);

  return <LineGraph name="Speed" values={speeds} unit=" WPM" goal={speedGoal} min={0} max={max} ticks={ticks} />;
};

export default TypingSpeedGraph;

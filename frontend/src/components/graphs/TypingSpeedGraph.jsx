import LineGraph from './LineGraph';

const TypingSpeedGraph = ({ userTypingData, speedGoal = 50 }) => {
  const results = userTypingData
    .filter((entry) => typeof entry.score === 'number')
    .map(({ score, lesson }) => ({ value: score, lesson }));
  if (!results.length) return null;

  // Room for the best speed and the goal, and at most five lines
  const max = Math.max(40, speedGoal, ...results.map((result) => result.value)) + 10;
  const step = [25, 50, 100].find((size) => max / size < 5);
  const ticks = Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);

  return <LineGraph name="Speed" results={results} unit=" WPM" goal={speedGoal} min={0} max={max} ticks={ticks} />;
};

export default TypingSpeedGraph;

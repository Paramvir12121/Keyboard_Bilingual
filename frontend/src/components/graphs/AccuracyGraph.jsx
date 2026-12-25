import LineGraph from './LineGraph';

const AccuracyGraph = ({ userTypingData, accuracyGoal = 90 }) => {
  const results = userTypingData
    .filter((entry) => typeof entry.accuracy === 'number')
    .map(({ accuracy, lesson }) => ({ value: accuracy, lesson }));
  if (!results.length) return null;

  // Usually 70 to 100%, but low enough for the worst result and the goal to stay on the graph
  const min = Math.floor(Math.min(70, accuracyGoal, ...results.map((result) => result.value)) / 10) * 10;
  const step = min < 70 ? 20 : 10;
  const ticks = Array.from({ length: Math.floor((100 - min) / step) + 1 }, (_, i) => 100 - i * step);

  return <LineGraph name="Accuracy" results={results} unit="%" goal={accuracyGoal} min={min} max={100} ticks={ticks} />;
};

export default AccuracyGraph;

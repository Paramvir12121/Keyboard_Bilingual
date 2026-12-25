import AccuracyGraph from '../../../components/graphs/AccuracyGraph';
import TypingSpeedGraph from '../../../components/graphs/TypingSpeedGraph';
import StatsBar from './StatsBar';

/** The user's results so far. Before the first one, there is nothing to show. */
const Graphs = ({ userTypingData, userSettingsData }) => {
  if (!userTypingData.length) return null;

  return (
    <>
      <StatsBar userTypingData={userTypingData} userSettingsData={userSettingsData} />
      <div className="graphs">
        <TypingSpeedGraph userTypingData={userTypingData} speedGoal={userSettingsData.typing_speed_goal} />
        <AccuracyGraph userTypingData={userTypingData} accuracyGoal={userSettingsData.accuracy_goal} />
      </div>
    </>
  );
};

export default Graphs;

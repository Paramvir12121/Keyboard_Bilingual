import Icon from './Icon';

/** Next to a result: the goal from Settings, or that it is reached. */
const GoalReached = ({ value, goal, unit }) => {
  if (!(goal > 0)) return null;
  return value >= goal
    ? <span className="goal reached"><Icon name="check" /> Goal reached</span>
    : <span className="goal">Goal: {goal}{unit}</span>;
};

export default GoalReached;

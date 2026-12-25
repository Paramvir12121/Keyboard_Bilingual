import Icon from './Icon';

/** Next to a result, once it is as good as the goal from Settings. */
const GoalReached = ({ value, goal }) => (
  goal > 0 && value >= goal
    ? <span className="goal-reached"><Icon name="check" /> Goal reached</span>
    : null
);

export default GoalReached;

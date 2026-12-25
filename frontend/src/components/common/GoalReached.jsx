import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleCheck } from '@fortawesome/free-solid-svg-icons';

/** Next to a result, once it is as good as the goal from Settings. */
const GoalReached = ({ value, goal }) => (
  goal > 0 && value >= goal
    ? <span className="goal-reached"><FontAwesomeIcon icon={faCircleCheck} /> Goal reached</span>
    : null
);

export default GoalReached;

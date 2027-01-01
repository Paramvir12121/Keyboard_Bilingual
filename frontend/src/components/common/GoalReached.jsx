import Icon from './Icon';
import { t } from '../../i18n/language';

/** Next to a result: the goal from Settings, or that it is reached. `format` is wpm or percent. */
const GoalReached = ({ value, goal, format }) => {
  if (!(goal > 0)) return null;
  return value >= goal
    ? <span className="goal reached"><Icon name="check" /> {t('Goal reached')}</span>
    : <span className="goal">{t('Goal: {goal}', { goal: format(goal) })}</span>;
};

export default GoalReached;

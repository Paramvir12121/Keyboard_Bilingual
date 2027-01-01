import { Link } from 'react-router-dom';
import GoalReached from '../../../components/common/GoalReached';
import StatList from '../../../components/common/StatList';
import { accuracyNow, bestOf, countDays, dayName, daysPracticed, speedNow } from '../../../components/stats/statistics';
import { viewsOf } from '../../../components/stats/views';
import ROUTES from '../../../Routes';
import { percent, t, wpm } from '../../../i18n/language';

const Summary = ({ view: { results, empty }, settings }) => {
  if (!results.length) return <p>{empty}</p>;
  const best = bestOf(results);
  const speed = speedNow(results);
  const accuracy = accuracyNow(results);
  return (
    <StatList
      className="stats-bar"
      stats={[
        [t('Speed'), wpm(speed), <GoalReached key="goal" value={speed} goal={settings.typing_speed_goal} format={wpm} />],
        accuracy !== null && [t('Accuracy'), percent(accuracy), <GoalReached key="goal" value={accuracy} goal={settings.accuracy_goal} format={percent} />],
        [t('Best Speed'), wpm(best.speed), <span key="day" className="goal">{dayName(best.time)}</span>],
        [t('Days Practiced'), daysPracticed(countDays(results), 30), <span key="of" className="goal">{t('of the last 30')}</span>],
      ]}
    />
  );
};

/** What the user learns in a few numbers. `history` comes from getHistory; null if it couldn't be loaded. */
const StatsSummary = ({ history, settings }) => {
  if (history && !history.length) return null; // before the first result, there is nothing to show

  return (
    <section className="stats" aria-labelledby="stats-title">
      <div className="stats-header">
        <h2 id="stats-title">{t('Your Stats')}</h2>
        {history && <Link to={ROUTES.STATS}>{t('See All Stats')}</Link>}
      </div>
      {history
        ? <Summary view={viewsOf(history, settings)[0]} settings={settings} />
        : <p>{t("We couldn't load your stats. Your results are safe. Please try again later.")}</p>}
    </section>
  );
};

export default StatsSummary;

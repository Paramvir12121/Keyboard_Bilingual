import { Link } from 'react-router-dom';
import GoalReached from '../../../components/common/GoalReached';
import StatList from '../../../components/common/StatList';
import PracticeDays from '../../../components/stats/PracticeDays';
import ResultGraph from '../../../components/stats/ResultGraph';
import { accuracyNow, bestOf, countDays, dayName, daysPracticed, missedKeys } from '../../../components/stats/statistics';
import { viewsOf } from '../../../components/stats/views';
import ROUTES from '../../../Routes';
import { percent, t, wpm } from '../../../i18n/language';

const WEEKS = 10;

const Summary = ({ view: { results, empty }, settings }) => {
  if (!results.length) return <p>{empty}</p>;
  const best = bestOf(results);
  const accuracy = accuracyNow(results);
  const days = countDays(results);
  const [missed] = missedKeys(results);
  return (
    <>
      <StatList
        className="stats-bar"
        stats={[
          [t('Best Speed'), wpm(best.speed), <span key="day" className="goal">{dayName(best.time)}</span>],
          accuracy !== null && [t('Accuracy'), percent(accuracy), <GoalReached key="goal" value={accuracy} goal={settings.accuracy_goal} format={percent} />],
          [t('Days Practiced'), daysPracticed(days, 30), <span key="of" className="goal">{t('of the last 30')}</span>],
          missed && [t('Most Missed Key'), missed, <Link key="practice" to={ROUTES.WEAK_KEYS}>{t('Practice')}</Link>],
        ]}
      />
      <div className="graphs with-days">
        <ResultGraph of="speed" results={results} goal={settings.typing_speed_goal} />
        <PracticeDays days={days} weeks={WEEKS} />
      </div>
    </>
  );
};

/** What the user learns, in short. `history` comes from getHistory; null if it couldn't be loaded. */
const StatsSummary = ({ history, settings }) => {
  if (history && !history.length) return null; // before the first result, there is nothing to show

  return (
    <section className="stats" aria-labelledby="stats-title">
      <h2 id="stats-title" className="visually-hidden">{t('Your Stats')}</h2>
      {history ? (
        <>
          <Summary view={viewsOf(history, settings)[0]} settings={settings} />
          <p className="all-stats"><Link to={ROUTES.STATS}>{t('See All Stats')}</Link></p>
        </>
      ) : <p>{t("We couldn't load your stats. Your results are safe. Please try again later.")}</p>}
    </section>
  );
};

export default StatsSummary;

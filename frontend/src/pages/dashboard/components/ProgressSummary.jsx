import { Link } from 'react-router-dom';
import LayoutComparison, { comparisonTitle } from '../../../components/stats/LayoutComparison';
import { gainOf, mostMissedKey, resultsOn, speedNow } from '../../../components/stats/statistics';
import ROUTES from '../../../Routes';

/** The statistics in a sentence, with what to do about them. Before the first result, there is nothing to say. */
const ProgressSummary = ({ history, settings }) => {
  const { user_learning_layout: layout, keyboard_layout: own } = settings;
  const results = resultsOn(history, layout, own);
  if (!results.length) return null;

  const speeds = { layout, own, speed: speedNow(results), ownSpeed: layout === own ? null : speedNow(resultsOn(history, own, own)) };
  const gain = gainOf(results);
  const missed = mostMissedKey(results);

  return (
    <section className="progress-summary" aria-labelledby="progress-title">
      <div>
        <h2 id="progress-title">{comparisonTitle(speeds)}</h2>
        <p>
          {gain > 0 && `You are ${gain} WPM faster than 4 weeks ago. `}
          {missed && `The key you missed most lately is\u00a0${missed}.`}
        </p>
        <div className="progress-links">
          {missed && missed !== 'Space' && <Link to={ROUTES.WEAK_KEYS} className="btn btn-secondary">Practice Weak Keys</Link>}
          <Link to={ROUTES.STATS} className="btn btn-secondary">See All Stats</Link>
        </div>
      </div>
      {speeds.ownSpeed > 0 && <LayoutComparison {...speeds} />}
    </section>
  );
};

export default ProgressSummary;

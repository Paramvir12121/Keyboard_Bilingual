import { useState } from 'react';
import Button from 'react-bootstrap/Button';
import { Link } from 'react-router-dom';
import GoalReached from '../../../components/common/GoalReached';
import StatList from '../../../components/common/StatList';
import { layoutName } from '../../../components/keyboard/keyboardLayouts';
import LayoutComparison, { comparisonTitle } from '../../../components/stats/LayoutComparison';
import PracticeDays from '../../../components/stats/PracticeDays';
import SpeedGraph from '../../../components/stats/SpeedGraph';
import {
  accuracyNow, bestOf, countDays, dayName, daysPracticed, gainOf, mostMissedKey, resultsOn, speedNow,
} from '../../../components/stats/statistics';
import ROUTES from '../../../Routes';

const gainText = (gain) => (gain === 0 ? 'Same speed' : `${Math.abs(gain)} WPM ${gain > 0 ? 'faster' : 'slower'}`);

/** All statistics of one layout. */
const LayoutStats = ({ history, layout, settings }) => {
  const { user_learning_layout: learning, keyboard_layout: own } = settings;
  const isLearning = layout === learning; // the goals are about this one
  const results = resultsOn(history, layout, own);

  if (!results.length) {
    return <p>You have no results on {layoutName(layout)} yet. Finish a lesson to see them here.</p>;
  }

  const speeds = {
    layout, own, speed: speedNow(results), ownSpeed: isLearning && layout !== own ? speedNow(resultsOn(history, own, own)) : null,
  };
  const best = bestOf(results);
  const gain = gainOf(results);
  const accuracy = accuracyNow(results);
  const days = countDays(results);
  const missed = isLearning ? mostMissedKey(results) : '';

  return (
    <>
      <div className="layout-comparison">
        <h3>{comparisonTitle(speeds)}</h3>
        {speeds.ownSpeed > 0 && <LayoutComparison {...speeds} />}
        {isLearning && layout !== own && !speeds.ownSpeed && (
          <p>
            Do a round of <Link to={ROUTES.SWITCH_TRAINING}>Switch Training</Link> to compare it with
            your {layoutName(own)} speed.
          </p>
        )}
      </div>
      <StatList
        className="stats-bar"
        stats={[
          ['Best Speed', `${best.speed} WPM`, <span key="day" className="goal">{dayName(best.time)}</span>],
          gain !== null && ['Last 4 Weeks', gainText(gain)],
          accuracy !== null && ['Accuracy', `${accuracy}%`,
            isLearning && <GoalReached key="goal" value={accuracy} goal={settings.accuracy_goal} unit="%" />],
          ['Days Practiced', daysPracticed(days, 30), <span key="of" className="goal">of the last 30</span>],
          missed && ['Most Missed Key', missed, <Link key="practice" to={ROUTES.WEAK_KEYS} className="small-link">Practice</Link>],
        ]}
      />
      <div className="graphs">
        <SpeedGraph results={results} goal={isLearning ? settings.typing_speed_goal : null} />
        <PracticeDays days={days} />
      </div>
    </>
  );
};

/** All statistics, one layout at a time. `history` comes from getHistory; null if it couldn't be loaded. */
const Stats = ({ history, settings }) => {
  const [chosen, setChosen] = useState(null);
  if (history && !history.length) return null; // before the first result, there is nothing to show

  const { user_learning_layout: learning, keyboard_layout: own } = settings;
  const withResults = [own, ...(history || []).map(({ layout }) => layout)]
    .filter((layout) => history && resultsOn(history, layout, own).length);
  const layouts = [...new Set([learning, ...withResults])];
  const layout = chosen || learning;

  return (
    <section className="stats" aria-labelledby="stats-title">
      <div className="stats-header">
        <h2 id="stats-title">Your Stats</h2>
        {layouts.length > 1 && (
          <div className="topics" role="group" aria-label="Layout">
            {layouts.map((code) => (
              <Button
                key={code}
                active={code === layout}
                aria-pressed={code === layout}
                className="toggle-button"
                onClick={() => setChosen(code)}
              >
                {layoutName(code)}
              </Button>
            ))}
          </div>
        )}
      </div>
      {history
        ? <LayoutStats key={layout} history={history} layout={layout} settings={settings} />
        : <p>We couldn&apos;t load your stats. Your results are safe. Please try again later.</p>}
    </section>
  );
};

export default Stats;

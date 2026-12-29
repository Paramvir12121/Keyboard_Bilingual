import { useState } from 'react';
import Button from 'react-bootstrap/Button';
import { Link } from 'react-router-dom';
import GoalReached from '../../components/common/GoalReached';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import StatList from '../../components/common/StatList';
import { layoutName } from '../../components/keyboard/keyboardLayouts';
import LayoutComparison, { comparisonTitle } from '../../components/stats/LayoutComparison';
import PracticeDays from '../../components/stats/PracticeDays';
import SpeedGraph from '../../components/stats/SpeedGraph';
import {
  accuracyNow, bestOf, countDays, dayName, daysPracticed, gainOf, resultsOn, speedNow,
} from '../../components/stats/statistics';
import { getHistory } from '../../hooks/practice';
import useFetchSettings from '../../hooks/useFetchSettings';
import useLoad from '../../hooks/useLoad';
import ROUTES from '../../Routes';

const gainText = (gain) => (gain === 0 ? 'Same speed' : `${Math.abs(gain)} WPM ${gain > 0 ? 'faster' : 'slower'}`);

/** All statistics of one layout. */
const LayoutStats = ({ history, layout, settings }) => {
  const { user_learning_layout: learning, keyboard_layout: own } = settings;
  const isLearning = layout === learning; // the goals are about this one
  const results = resultsOn(history, layout, own);

  if (!results.length) {
    return (
      <>
        <p>You have no results on {layoutName(layout)} yet. Finish a lesson to see them here.</p>
        <Link to={ROUTES.DASHBOARD} className="btn btn-secondary">Choose a Lesson</Link>
      </>
    );
  }

  const speeds = {
    layout, own, speed: speedNow(results), ownSpeed: isLearning && layout !== own ? speedNow(resultsOn(history, own, own)) : null,
  };
  const best = bestOf(results);
  const gain = gainOf(results);
  const accuracy = accuracyNow(results);
  const days = countDays(results);

  return (
    <>
      <section className="layout-comparison">
        <h2>{comparisonTitle(speeds)}</h2>
        {speeds.ownSpeed > 0 && <LayoutComparison {...speeds} />}
        {isLearning && layout !== own && !speeds.ownSpeed && (
          <p>
            Do a round of <Link to={ROUTES.SWITCH_TRAINING}>Switch Training</Link> to compare it with
            your {layoutName(own)} speed.
          </p>
        )}
      </section>
      <StatList
        className="stats-bar"
        stats={[
          ['Best Speed', `${best.speed} WPM`, <span key="day" className="goal">{dayName(best.time)}</span>],
          gain !== null && ['Last 4 Weeks', gainText(gain)],
          accuracy !== null && ['Accuracy', `${accuracy}%`,
            isLearning && <GoalReached key="goal" value={accuracy} goal={settings.accuracy_goal} unit="%" />],
          ['Days Practiced', daysPracticed(days, 30), <span key="of" className="goal">of the last 30</span>],
        ]}
      />
      <div className="graphs">
        <SpeedGraph results={results} goal={isLearning ? settings.typing_speed_goal : null} />
        <PracticeDays days={days} />
      </div>
    </>
  );
};

const StatsPage = () => {
  const { fetchSettings } = useFetchSettings(false);
  const { data, error, reload } = useLoad(() => Promise.all([getHistory(), fetchSettings()]));
  const [chosen, setChosen] = useState(null);

  if (error) return <LoadError title="We couldn't load your stats" error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const [history, settings] = data;
  if (!history.length) {
    return (
      <div>
        <h1>Stats</h1>
        <p>Finish a lesson to see your progress here.</p>
        <Link to={ROUTES.DASHBOARD} className="btn btn-primary">Choose a Lesson</Link>
      </div>
    );
  }

  const { user_learning_layout: learning, keyboard_layout: own } = settings;
  const withResults = [own, ...history.map(({ layout }) => layout)].filter((layout) => resultsOn(history, layout, own).length);
  const layouts = [...new Set([learning, ...withResults])];
  const layout = chosen || learning;

  return (
    <div>
      <div className="stats-header">
        <h1>Stats</h1>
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
      <LayoutStats key={layout} history={history} layout={layout} settings={settings} />
    </div>
  );
};

export default StatsPage;

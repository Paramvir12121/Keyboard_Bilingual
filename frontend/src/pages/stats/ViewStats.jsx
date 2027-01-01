import Card from 'react-bootstrap/Card';
import { Link } from 'react-router-dom';
import GoalReached from '../../components/common/GoalReached';
import StatList from '../../components/common/StatList';
import SingleKeyboard from '../../components/keyboard/SingleKeyboard';
import ResultGraph from '../../components/stats/ResultGraph';
import SpeedBars from '../../components/stats/SpeedBars';
import SpeedTable from '../../components/stats/SpeedTable';
import {
  accuracyNow, bestOf, countDays, dayName, daysPracticed, gainOf, missedCounts, sortedKeys, speedNow,
} from '../../components/stats/statistics';
import ROUTES from '../../Routes';
import { percent, t, wpm } from '../../i18n/language';

const MISSED_KEYS = 5;
const KINDS = [
  ['lesson', 'Lessons and Speed Tests'], ['story', 'Stories'], ['weak', 'Weak Keys'], ['switch', 'Switch Training'], ['start', 'Starting Point'],
];

const gainText = (gain) => (gain === 0
  ? t('Same speed')
  : t(gain > 0 ? '{speed} faster' : '{speed} slower', { speed: wpm(Math.abs(gain)) }));

/** The speed now next to that of the test in the setup. Nothing for people who didn't take it. */
const SinceStart = ({ results, goal }) => {
  const place = results.findLastIndex(({ kind }) => kind === 'start');
  if (place < 0) return null;
  const start = results[place].speed;
  const now = speedNow(results.slice(place + 1));
  const rows = [
    { name: t('At the Start'), speed: start, look: now === null ? '' : 'own' },
    now !== null && { name: t('Now'), speed: now },
    goal > 0 && { name: t('Goal'), speed: goal, look: 'goal' },
  ].filter(Boolean);
  const title = now === null
    ? t('You start at {speed}', { speed: wpm(start) })
    : now === start
      ? t('You are as fast as at your start')
      : t(now > start ? 'You are {speed} faster than at your start' : 'You are {speed} slower than at your start', { speed: wpm(Math.abs(now - start)) });
  return (
    <Card className="graph-card">
      <div className="graph-header"><h2>{title}</h2></div>
      <SpeedBars rows={rows} />
    </Card>
  );
};

/** `layout` is undefined if the results are on several layouts: they don't have their keys in the same places. */
const MissedKeys = ({ counts, layout, isMain }) => {
  const total = {};
  Object.entries(counts).forEach(([key, count]) => {
    const [name] = sortedKeys({ [key]: count });
    total[name] = (total[name] || 0) + count;
  });
  const keys = sortedKeys(counts).slice(0, MISSED_KEYS);
  return (
    <Card className="graph-card">
      <div className="graph-header">
        <h2>{t('Most Missed Keys')}</h2>
        {isMain && keys.length > 0 && <Link to={ROUTES.WEAK_KEYS}>{t('Practice These Keys')}</Link>}
      </div>
      {keys.length ? (
        <>
          <p>{t('In your latest 30 results.')}</p>
          <ul className="weak-keys">
            {keys.map((key) => (
              <li key={key}><kbd>{key}</kbd> {total[key] === 1 ? t('missed once') : t('missed {count} times', { count: total[key] })}</li>
            ))}
          </ul>
          {layout && <SingleKeyboard userKeyboardLayout={layout} userLearningLayout={layout} text={Object.keys(counts).join('')} missedKeys={counts} />}
        </>
      ) : <p>{t('You missed no keys lately.')}</p>}
    </Card>
  );
};

/** Everything about one layout or language. Only the one the user learns has goals. */
const ViewStats = ({ view: { results, layout, empty }, isMain, settings }) => {
  if (!results.length) return <p>{empty}</p>;

  const best = bestOf(results);
  const gain = gainOf(results);
  const speed = speedNow(results);
  const accuracy = accuracyNow(results);
  const withAccuracy = results.filter((result) => typeof result.accuracy === 'number'); // unknown for the own layout in Switch Training
  const speedGoal = isMain ? settings.typing_speed_goal : null;
  const accuracyGoal = isMain ? settings.accuracy_goal : null;
  const kinds = KINDS
    .map(([code, name]) => ({ code, name: t(name), results: results.filter(({ kind }) => kind === code) }))
    .filter((kind) => kind.results.length);

  return (
    <>
      <StatList
        className="stats-bar"
        stats={[
          [t('Speed'), wpm(speed), <GoalReached key="goal" value={speed} goal={speedGoal} format={wpm} />],
          accuracy !== null && [t('Accuracy'), percent(accuracy), <GoalReached key="goal" value={accuracy} goal={accuracyGoal} format={percent} />],
          [t('Best Speed'), wpm(best.speed), <span key="day" className="goal">{dayName(best.time)}</span>],
          gain !== null && [t('Last 4 Weeks'), gainText(gain)],
          [t('Days Practiced'), daysPracticed(countDays(results), 30), <span key="of" className="goal">{t('of the last 30')}</span>],
          [t('Results'), results.length],
        ]}
      />
      <SinceStart results={results} goal={speedGoal} />
      <div className="graphs">
        <ResultGraph of="speed" results={results} goal={speedGoal} />
        {withAccuracy.length > 0 && <ResultGraph of="accuracy" results={withAccuracy} goal={accuracyGoal} />}
      </div>
      <div className="graphs">
        {withAccuracy.length > 0 && <MissedKeys counts={missedCounts(withAccuracy)} layout={layout} isMain={isMain} />}
        <SpeedTable title={t('Speed by Kind of Practice')} column={t('Kind')} rows={kinds} main={kinds[0].code} />
      </div>
    </>
  );
};

export default ViewStats;

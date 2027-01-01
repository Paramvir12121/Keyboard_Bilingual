import { useState } from 'react';
import Button from 'react-bootstrap/Button';
import { Link } from 'react-router-dom';
import GoalReached from '../../../components/common/GoalReached';
import StatList from '../../../components/common/StatList';
import { layoutName } from '../../../components/keyboard/keyboardLayouts';
import PracticeDays from '../../../components/stats/PracticeDays';
import SpeedBars from '../../../components/stats/SpeedBars';
import SpeedGraph from '../../../components/stats/SpeedGraph';
import {
  accuracyNow, bestOf, countDays, dayName, daysPracticed, gainOf, historyIn, missedKeys, resultsIn, resultsOn, speedNow,
} from '../../../components/stats/statistics';
import { goalOf, typingLanguage } from '../../../hooks/goal';
import ROUTES from '../../../Routes';
import { LANGUAGES, languageName, percent, rich, t, wpm } from '../../../i18n/language';

const gainText = (gain) => (gain === 0
  ? t('Same speed')
  : t(gain > 0 ? '{speed} faster' : '{speed} slower', { speed: wpm(Math.abs(gain)) }));

/** Two speeds in a sentence. `names` are those of the two, and `sentences` say faster, the same and slower. */
const compared = (speed, other, sentences, names) => t(sentences[speed > other ? 0 : speed === other ? 1 : 2], {
  ...names, share: percent(Math.min(99, Math.round((speed / other) * 100))),
});

/** The new layout next to the user's own one: { title, rows, hint }. */
const compareLayouts = ({ results, own, ownResults, name }) => {
  const speed = speedNow(results);
  const ownSpeed = speedNow(ownResults);
  const ownName = layoutName(own);
  if (!ownSpeed || !speed) {
    return {
      title: t('You type {speed} on {name}', { speed: wpm(speed), name }),
      hint: rich('Do a round of {link} to compare it with your {layout} speed.', { link: <Link to={ROUTES.SWITCH_TRAINING}>{t('Switch Training')}</Link>, layout: ownName }),
    };
  }
  return {
    title: compared(speed, ownSpeed, ['Your {name} is faster than your {ownName}', 'Your {name} is as fast as your {ownName}',
      'Your {name} is at {share} of your {ownName} speed'], { name, ownName }),
    rows: [{ name, speed }, { name: ownName, speed: ownSpeed, look: 'own' }],
  };
};

/** One language next to the other. */
const compareLanguages = ({ results, language, other, otherResults }) => {
  const speed = speedNow(results);
  const otherSpeed = speedNow(otherResults);
  const names = { language: languageName(language, true), other: languageName(other, true) };
  if (!otherSpeed || !speed) {
    return {
      title: t('You type {speed} in {language}', { speed: wpm(speed), ...names }),
      hint: rich('Type a passage of {link} to compare it with your {other} speed.', {
        link: <Link to={`${ROUTES.STORIES}?language=${other}`}>{t('a story in {other}', names)}</Link>, other: names.other,
      }),
    };
  }
  return {
    title: compared(speed, otherSpeed, ['Your {language} is faster than your {other}', 'Your {language} is as fast as your {other}',
      'Your {language} is at {share} of your {other} speed'], names),
    rows: [{ name: languageName(language), speed }, { name: languageName(other), speed: otherSpeed, look: 'own' }],
  };
};

/** The speed now next to that of the test in the setup, or undefined for people who didn't take it. */
const compareWithStart = ({ results, goal }) => {
  const place = results.findLastIndex(({ kind }) => kind === 'start');
  if (place < 0) return undefined;
  const start = results[place].speed;
  const now = speedNow(results.slice(place + 1));
  const goalRow = goal > 0 && { name: t('Goal'), speed: goal, look: 'goal' };
  if (now === null) {
    return {
      title: t('You start at {speed}', { speed: wpm(start) }),
      rows: [{ name: t('At the Start'), speed: start }, goalRow].filter(Boolean),
    };
  }
  return {
    title: now === start
      ? t('You are as fast as at your start')
      : t(now > start ? 'You are {speed} faster than at your start' : 'You are {speed} slower than at your start', { speed: wpm(Math.abs(now - start)) }),
    rows: [{ name: t('At the Start'), speed: start, look: 'own' }, { name: t('Now'), speed: now }, goalRow].filter(Boolean),
  };
};

/**
 * What the stats can be about: the languages for those who want to type in another one, and the layouts for everybody
 * else. The first one is what the user learns, which the goals are about. [{ code, name, results, comparison, empty }]
 */
const viewsOf = (history, settings) => {
  const { user_learning_layout: learning, keyboard_layout: own, language: website } = settings;
  const goal = goalOf(settings);

  if (goal === 'language') {
    const typing = typingLanguage(settings);
    return [typing, ...LANGUAGES.map(([code]) => code).filter((code) => code !== typing)].map((code) => {
      // The one they learn only counts on the layout they learn it on
      const inLanguage = historyIn(code, history, website);
      const results = resultsIn(code === typing ? inLanguage.filter(({ layout }) => layout === learning) : inLanguage);
      return { code, name: languageName(code), results, empty: t('You have no results in {language} yet. Finish a lesson to see them here.', { language: languageName(code, true) }) };
    }).map((view, place, [, other]) => ({
      ...view,
      comparison: !place && view.results.length ? compareLanguages({ results: view.results, language: typing, other: other.code, otherResults: other.results })
        : { title: t('You type {speed} in {language}', { speed: wpm(speedNow(view.results)), language: languageName(view.code, true) }) },
    })).filter(({ results }, place) => !place || results.length);
  }

  const codes = [...new Set([learning, own, ...history.map(({ layout }) => layout)])];
  return codes.map((code) => {
    const name = layoutName(code);
    const results = resultsOn(history, code, own);
    const isMain = code === learning;
    return {
      code,
      name,
      results,
      empty: t('You have no results on {layout} yet. Finish a lesson to see them here.', { layout: name }),
      comparison: (isMain && goal === 'speed' && compareWithStart({ results, goal: settings.typing_speed_goal }))
        || (isMain && learning !== own && compareLayouts({ results, own, ownResults: resultsOn(history, own, own), name }))
        || { title: t('You type {speed} on {name}', { speed: wpm(speedNow(results)), name }) },
    };
  }).filter(({ results }, place) => !place || results.length);
};

/** All statistics of one view. */
const ViewStats = ({ view: { results, comparison, empty }, isMain, settings }) => {
  if (!results.length) return <p>{empty}</p>;

  const best = bestOf(results);
  const gain = gainOf(results);
  const accuracy = accuracyNow(results);
  const days = countDays(results);
  const [missed] = isMain ? missedKeys(results) : [];

  return (
    <>
      <div className="layout-comparison">
        <h3>{comparison.title}</h3>
        {comparison.rows && <SpeedBars rows={comparison.rows} />}
        {comparison.hint && <p>{comparison.hint}</p>}
      </div>
      <StatList
        className="stats-bar"
        stats={[
          [t('Best Speed'), wpm(best.speed), <span key="day" className="goal">{dayName(best.time)}</span>],
          gain !== null && [t('Last 4 Weeks'), gainText(gain)],
          accuracy !== null && [t('Accuracy'), percent(accuracy),
            isMain && <GoalReached key="goal" value={accuracy} goal={settings.accuracy_goal} format={percent} />],
          [t('Days Practiced'), daysPracticed(days, 30), <span key="of" className="goal">{t('of the last 30')}</span>],
          missed && [t('Most Missed Key'), missed, <Link key="practice" to={ROUTES.WEAK_KEYS} className="small-link">{t('Practice')}</Link>],
        ]}
      />
      <div className="graphs">
        <SpeedGraph results={results} goal={isMain ? settings.typing_speed_goal : null} />
        <PracticeDays days={days} />
      </div>
    </>
  );
};

/** All statistics, one layout or language at a time. `history` comes from getHistory; null if it couldn't be loaded. */
const Stats = ({ history, settings }) => {
  const [chosen, setChosen] = useState(null);
  if (history && !history.length) return null; // before the first result, there is nothing to show

  const views = history ? viewsOf(history, settings) : [];
  const view = views.find(({ code }) => code === chosen) || views[0];

  return (
    <section className="stats" aria-labelledby="stats-title">
      <div className="stats-header">
        <h2 id="stats-title">{t('Your Stats')}</h2>
        {views.length > 1 && (
          <div className="topics" role="group" aria-label={goalOf(settings) === 'language' ? t('Language') : t('Layout')}>
            {views.map(({ code, name }) => (
              <Button
                key={code}
                active={code === view.code}
                aria-pressed={code === view.code}
                className="toggle-button"
                onClick={() => setChosen(code)}
              >
                {name}
              </Button>
            ))}
          </div>
        )}
      </div>
      {history
        ? <ViewStats key={view.code} view={view} isMain={view === views[0]} settings={settings} />
        : <p>{t("We couldn't load your stats. Your results are safe. Please try again later.")}</p>}
    </section>
  );
};

export default Stats;

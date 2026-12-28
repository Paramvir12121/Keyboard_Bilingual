import { useEffect, useRef, useState } from 'react';
import Button from 'react-bootstrap/Button';
import Card from 'react-bootstrap/Card';
import { Link } from 'react-router-dom';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import SaveError from '../../components/common/SaveError';
import StatList from '../../components/common/StatList';
import { layoutName } from '../../components/keyboard/keyboardLayouts';
import TypingArea from '../../components/typing/TypingArea';
import { shuffled } from '../../components/typing/typingSession';
import { getWeakKeys, resultOf, savePracticeResult } from '../../hooks/practice';
import useFetchSettings from '../../hooks/useFetchSettings';
import useLoad from '../../hooks/useLoad';
import useSave from '../../hooks/useSave';
import ROUTES from '../../Routes';

const WORDS = 24;

const WeakKeysResults = ({ stats, keys, onAgain }) => {
  const headingRef = useRef(null);
  useEffect(() => headingRef.current?.focus(), []);

  return (
    <>
      <Card className="appear">
        <Card.Body className="results-card">
          <h2 ref={headingRef} tabIndex={-1}>Practice Finished</h2>
          <StatList
            className="main-results"
            stats={[['Speed', `${Math.round(stats.wpm)} WPM`], ['Accuracy', `${Math.round(stats.accuracy)}%`]]}
          />
          <StatList stats={keys.map(({ key }) => [`Mistakes on ${key.toUpperCase()}`, stats.errorKeys[key] || 0])} />
        </Card.Body>
      </Card>
      <nav className="result-navbar" aria-label="Practice">
        <Button onClick={onAgain}>Practice Again</Button>
        <Link to={ROUTES.DASHBOARD} className="btn btn-secondary">Back to Dashboard</Link>
      </nav>
    </>
  );
};

const Practice = ({ weak, settings, onAgain }) => {
  const [text] = useState(() => shuffled(weak.words.slice(0, WORDS)).join(' '));
  const [stats, setStats] = useState(null);
  const saver = useSave();

  const finish = (result) => {
    setStats(result);
    saver.save(() => savePracticeResult({ kind: 'weak', ...resultOf(result, weak.layout) }));
  };

  return (
    <>
      <SaveError saver={saver} what="Your result wasn't saved." />
      {stats
        ? <WeakKeysResults stats={stats} keys={weak.keys} onAgain={onAgain} />
        : <TypingArea text={text} settings={settings} learningLayout={weak.layout} onFinish={finish} />}
    </>
  );
};

const WeakKeysPage = () => {
  const { fetchSettings } = useFetchSettings(false);
  const { data, error, reload } = useLoad(() => Promise.all([getWeakKeys(), fetchSettings()]));

  if (error) return <LoadError title="We couldn't load your weak keys" error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const [weak, settings] = data;
  return (
    <div className="lesson-page">
      <h1>Weak Keys</h1>
      {weak.keys.length ? (
        <>
          <p>The keys you missed most in your latest results on {layoutName(weak.layout)}. As you get them right, others take their place.</p>
          <ul className="weak-keys">
            {weak.keys.map(({ key, missed }) => (
              <li key={key}><kbd>{key.toUpperCase()}</kbd> missed {missed === 1 ? 'once' : `${missed} times`}</li>
            ))}
          </ul>
          <Practice weak={weak} settings={settings} onAgain={reload} />
        </>
      ) : (
        <>
          <p>
            You have no weak keys on {layoutName(weak.layout)} right now. When you miss keys in a lesson, a story or Switch
            Training, you can practice them here.
          </p>
          <Link to={ROUTES.LESSON_LIST} className="btn btn-primary">Choose a Lesson</Link>
        </>
      )}
    </div>
  );
};

export default WeakKeysPage;

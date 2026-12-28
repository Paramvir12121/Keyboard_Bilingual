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
import { getPracticeResults, getPracticeWords, savePracticeResult } from '../../hooks/practice';
import useFetchSettings from '../../hooks/useFetchSettings';
import useLoad from '../../hooks/useLoad';
import useSave from '../../hooks/useSave';
import ROUTES from '../../Routes';
import { LINES, newLines, summaryOf } from './switchTraining';

const Summary = ({ summary, newLayout, oldLayout, earlier, onAgain }) => {
  const headingRef = useRef(null);
  useEffect(() => headingRef.current?.focus(), []);
  const before = earlier.at(-1)?.slowdown;

  return (
    <>
      <Card className="appear">
        <Card.Body className="results-card">
          <h2 ref={headingRef} tabIndex={-1}>Round Finished</h2>
          <StatList
            className="main-results"
            stats={[
              [layoutName(newLayout), `${summary.newSpeed} WPM`],
              [layoutName(oldLayout), `${summary.oldSpeed} WPM`],
            ]}
          />
          <StatList
            stats={[
              ['Slower After a Switch', `${summary.slowdown}%`],
              typeof before === 'number' && ['Round Before', `${before}%`],
              ['Accuracy', `${summary.accuracy}%`],
            ]}
          />
          <p className="results-note">
            &ldquo;Slower after a switch&rdquo; compares the first ten letters of each line with the rest of it.
            The closer to 0%, the easier you change layouts.
          </p>
        </Card.Body>
      </Card>
      <nav className="result-navbar" aria-label="Practice">
        <Button onClick={onAgain}>Train Again</Button>
        <Link to={ROUTES.DASHBOARD} className="btn btn-secondary">Back to Dashboard</Link>
      </nav>
    </>
  );
};

const Training = ({ words, settings, earlierResults }) => {
  const newLayout = settings.user_learning_layout;
  const oldLayout = settings.keyboard_layout;
  const [lines, setLines] = useState(() => newLines(words, newLayout, oldLayout));
  const [finished, setFinished] = useState([]);
  const [results, setResults] = useState(earlierResults); // of all rounds, this visit's included
  const saver = useSave();

  const number = finished.length;
  const line = lines[number];
  const next = lines[number + 1];
  const summary = line ? null : results.at(-1);

  const finishLine = (stats) => {
    const all = [...finished, { ...stats, layout: line.layout }];
    setFinished(all);
    if (all.length < lines.length) return;
    const result = summaryOf(all, newLayout);
    setResults((previous) => [...previous, result]);
    saver.save(() => savePracticeResult({
      kind: 'switch', layout: newLayout, score: result.newSpeed, old_score: result.oldSpeed,
      accuracy: result.accuracy, slowdown: result.slowdown, error_keys: result.errorKeys,
    }));
  };

  const startAgain = () => {
    setLines(newLines(words, newLayout, oldLayout));
    setFinished([]);
  };

  return (
    <>
      <SaveError saver={saver} what="Your result wasn't saved." />
      <p className="visually-hidden" role="status">
        {line ? `Line ${number + 1} of ${LINES}, on ${layoutName(line.layout)}` : 'Round finished.'}
      </p>
      {summary ? (
        <Summary summary={summary} newLayout={newLayout} oldLayout={oldLayout} earlier={results.slice(0, -1)} onAgain={startAgain} />
      ) : (
        <>
          <div className="switch-bar" aria-hidden="true">
            <div className="switch-layouts">
              {[newLayout, oldLayout].map((layout) => (
                <span key={layout} className={layout === line.layout ? 'current' : ''}>{layoutName(layout)}</span>
              ))}
            </div>
            <span>Line {number + 1} of {LINES}</span>
          </div>
          <TypingArea text={line.text} round={lines[0].text + number} settings={settings} learningLayout={line.layout} onFinish={finishLine} continues>
            <p className="next-line">{next ? <>Then on {layoutName(next.layout)}: <span>{next.text}</span></> : 'This is the last line.'}</p>
          </TypingArea>
        </>
      )}
    </>
  );
};

const SwitchTrainingPage = () => {
  const { fetchSettings } = useFetchSettings(false);
  const { data, error, reload } = useLoad(() => Promise.all([getPracticeWords(), fetchSettings(), getPracticeResults('switch')]));

  if (error) return <LoadError title="We couldn't load Switch Training" error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const [words, settings, results] = data;
  const { user_learning_layout: newLayout, keyboard_layout: oldLayout } = settings;

  return (
    <div className="lesson-page">
      <h1>Switch Training</h1>
      {newLayout === oldLayout ? (
        <>
          <p>
            This goes back and forth between your new layout and your old one. Settings has {layoutName(newLayout)} for
            both, so there is nothing to switch between yet.
          </p>
          <Link to={ROUTES.SETTINGS} className="btn btn-primary">Choose Your Layouts</Link>
        </>
      ) : (
        <>
          <p>
            Every line changes the layout: {layoutName(newLayout)}, then {layoutName(oldLayout)}, and back. Your computer
            stays on {layoutName(oldLayout)} the whole time. The {layoutName(newLayout)} lines use the keys from the
            lessons you completed.
          </p>
          <Training words={words} settings={settings} earlierResults={results} />
        </>
      )}
    </div>
  );
};

export default SwitchTrainingPage;

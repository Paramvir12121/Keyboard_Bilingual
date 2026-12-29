import { useEffect, useRef, useState } from 'react';
import Button from 'react-bootstrap/Button';
import Card from 'react-bootstrap/Card';
import { Link, useSearchParams } from 'react-router-dom';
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
import { percent, t, wpm } from '../../i18n/language';

const WORDS = 24;

const WeakKeysResults = ({ stats, keys, lessonId, onAgain }) => {
  const headingRef = useRef(null);
  useEffect(() => headingRef.current?.focus(), []);

  return (
    <>
      <Card className="appear">
        <Card.Body className="results-card">
          <h2 ref={headingRef} tabIndex={-1}>{t('Practice Finished')}</h2>
          <StatList
            className="main-results"
            stats={[[t('Speed'), wpm(Math.round(stats.wpm))], [t('Accuracy'), percent(Math.round(stats.accuracy))]]}
          />
          <StatList stats={keys.map(({ key }) => [t('Mistakes on {key}', { key: key.toUpperCase() }), stats.errorKeys[key] || 0])} />
        </Card.Body>
      </Card>
      <nav className="result-navbar" aria-label={t('Practice')}>
        {lessonId && <Link to={ROUTES.LESSON_PAGE(lessonId)} className="btn btn-primary">{t('Retake Lesson')}</Link>}
        <Button variant={lessonId ? 'secondary' : 'primary'} onClick={onAgain}>{t('Practice Again')}</Button>
        <Link to={ROUTES.DASHBOARD} className="btn btn-secondary">{t('Back to Dashboard')}</Link>
      </nav>
    </>
  );
};

const Practice = ({ weak, settings, lessonId, onAgain }) => {
  const [text] = useState(() => shuffled(weak.words.slice(0, WORDS)).join(' '));
  const [stats, setStats] = useState(null);
  const saver = useSave();

  const finish = (result) => {
    setStats(result);
    saver.save(() => savePracticeResult({ kind: 'weak', ...resultOf(result, weak.layout) }));
  };

  return (
    <>
      <SaveError saver={saver} what={t("Your result wasn't saved.")} />
      {stats
        ? <WeakKeysResults stats={stats} keys={weak.keys} lessonId={lessonId} onAgain={onAgain} />
        : <TypingArea text={text} settings={settings} learningLayout={weak.layout} onFinish={finish} />}
    </>
  );
};

const WeakKeysPage = () => {
  const { fetchSettings } = useFetchSettings(false);
  // After a lesson with many mistakes: ?keys=er&lesson=12
  const [query] = useSearchParams();
  const chosen = query.get('keys') || undefined;
  const lessonId = /^\d+$/.test(query.get('lesson')) ? query.get('lesson') : null;
  const { data, error, reload } = useLoad(() => Promise.all([getWeakKeys(chosen), fetchSettings()]), [chosen]);

  if (error) return <LoadError title={t("We couldn't load your weak keys")} error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const [weak, settings] = data;
  return (
    <div className="lesson-page">
      <h1>{t('Weak Keys')}</h1>
      {weak.keys.length ? (
        <>
          <p>
            {chosen
              ? t('Words with the keys you missed most in the lesson.')
              : t('The keys you missed most in your latest results on {layout}. As you get them right, others take their place.', { layout: layoutName(weak.layout) })}
          </p>
          <ul className="weak-keys">
            {weak.keys.map(({ key, missed }) => (
              <li key={key}>
                <kbd>{key.toUpperCase()}</kbd> {missed > 0 && (missed === 1 ? t('missed once') : t('missed {count} times', { count: missed }))}
              </li>
            ))}
          </ul>
          <Practice weak={weak} settings={settings} lessonId={lessonId} onAgain={reload} />
        </>
      ) : (
        <>
          <p>
            {t('You have no weak keys on {layout} right now. When you miss keys in a lesson, a story or Switch Training, you can practice them here.', { layout: layoutName(weak.layout) })}
          </p>
          <Link to={ROUTES.LESSON_LIST} className="btn btn-primary">{t('Choose a Lesson')}</Link>
        </>
      )}
    </div>
  );
};

export default WeakKeysPage;

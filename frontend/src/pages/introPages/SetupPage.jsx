import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import useFetchSettings from '../../hooks/useFetchSettings';
import useLoad from '../../hooks/useLoad';
import useSave from '../../hooks/useSave';
import { getLessons } from '../../hooks/getLessons';
import { errorText } from '../../hooks/errorText';
import { goalOf, nextPractice, typingLanguage } from '../../hooks/goal';
import { resultOf, savePracticeResult } from '../../hooks/practice';
import ROUTES from '../../Routes';
import { askBrowser } from '../../components/keyboard/DetectLayout';
import { hasAccents } from '../../components/keyboard/keyboardLayouts';
import { sortedKeys } from '../../components/stats/statistics';
import ErrorMessage from '../../components/common/ErrorMessage';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import SaveError from '../../components/common/SaveError';
import PlacementTest from './PlacementTest';
import { AccentsQuestion, GoalQuestion, KeyboardQuestion, LanguageQuestion, LayoutQuestion } from './SetupQuestions';
import StartTest from './StartTest';
import Suggestion from './Suggestion';
import { getLanguage, listOf, t } from '../../i18n/language';

/**
 * The first page after the first login. The goal decides the way:
 * - layout: the layout to learn, the keyboard, placement test
 * - language: the language, how to type its accents, placement test in that language
 * - speed: the keyboard, a speed test
 * All end with what to practice first and a speed goal. ?test goes to the test at once.
 */
const SetupPage = () => {
  const { fetchSettings } = useFetchSettings(false);
  // What the browser says is known before the first question about it
  const { data, error, reload } = useLoad(() => Promise.all([fetchSettings(), askBrowser()]));
  if (error) return <LoadError title={t("We couldn't load your settings")} error={error} onRetry={reload} />;
  if (!data) return <Loading />;
  return <Setup loaded={data[0]} detected={data[1]?.isExact ? data[1].layout : null} />;
};

const Setup = ({ loaded, detected }) => {
  const navigate = useNavigate();
  const [query] = useSearchParams();
  const { updateSettings } = useFetchSettings(false);
  const isNewcomer = !loaded.placement;
  const [settings, setSettings] = useState(loaded);
  const [steps, setSteps] = useState([query.has('test') ? 'test' : 'goal']); // the last one is shown
  const [goal, setGoal] = useState(isNewcomer ? '' : goalOf(loaded));
  const [layout, setLayout] = useState(isNewcomer ? '' : loaded.user_learning_layout);
  const [language, setLanguage] = useState(loaded.typing_language || '');
  const [keyboard, setKeyboard] = useState(detected || (isNewcomer ? null : loaded.keyboard_layout));
  const [suggestion, setSuggestion] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const resultSaver = useSave();
  const step = steps.at(-1);

  useEffect(() => { window.scrollTo(0, 0); }, [step]);

  const go = (next) => setSteps([...steps, next]);
  const back = steps.length > 1 ? () => { setError(''); setSteps(steps.slice(0, -1)); } : undefined;

  /** Saves the settings, then calls `next` with them. */
  const save = async (newSettings, next) => {
    setSaving(true);
    setError('');
    try {
      const saved = await updateSettings(newSettings);
      setSettings(saved);
      await next(saved);
    } catch (problem) {
      console.error('Error updating settings:', problem);
      setError(`${t("Your setup wasn't saved.")} ${errorText(problem)}`);
    }
    setSaving(false);
  };

  const startTest = (learning, own) => save({
    goal,
    user_learning_layout: learning,
    keyboard_layout: own,
    typing_language: goal === 'language' ? language : typingLanguage(settings),
    ...(goal !== 'speed' && { show_keyboard: true }),
  }, () => go('test'));

  const answerKeyboard = (own) => {
    setKeyboard(own);
    if (goal === 'layout') startTest(layout, own);
    else if (goal === 'language' && language === 'fr' && !hasAccents(own)) go('accents');
    else startTest(own, own);
  };

  const suggest = (next) => {
    setSuggestion(next);
    go('suggestion');
  };

  /** Starts with a lesson, from `topic` on. */
  const suggestLesson = (topic, stats) => save({ placement: `${settings.user_learning_layout}:${topic}` }, async () => {
    const { lessons, next_id: id } = await getLessons();
    const lesson = lessons.find((candidate) => candidate.id === id);
    if (!lesson) return navigate(ROUTES.DASHBOARD); // someone who completed everything
    return suggest({
      stats,
      title: t('Your Lessons Start Here'),
      reason: goalOf(settings) === 'language' && topic === 'Accents' && t('You know the letters already. The accents come next.'),
      note: t('Every other lesson stays open too, so you can go back or skip ahead at any time.'),
      first: { title: lesson.title, description: lesson.description, action: t('Start This Lesson') },
      path: ROUTES.LESSON_PAGE(lesson.id),
    });
  });

  const finishStartTest = (stats) => {
    const own = settings.user_learning_layout;
    if (!stats) return save({ placement: '-' }, () => navigate(ROUTES.DASHBOARD));
    if (settings.goal !== undefined) resultSaver.save(savePracticeResult({ kind: 'start', ...resultOf(stats, own) })); // older servers refuse it
    const missed = sortedKeys(Object.fromEntries(Object.entries(stats.errorKeys).filter(([key]) => key !== ' ')));
    const practice = nextPractice({ speed: Math.round(stats.wpm), accuracy: Math.round(stats.accuracy), missed });
    if (practice === 'lessons') return suggestLesson('Home Row', stats);
    const shared = { stats, title: t('Your Starting Point'), note: t('Lessons and everything else stay open too.') };
    // They know the letters, so their lessons start after the three rows
    return save({ placement: `${own}:Accents` }, () => suggest(practice === 'weak' ? {
      ...shared,
      first: { title: t('Weak Keys: {keys}', { keys: listOf(missed.slice(0, 3)) }), description: t('You missed these most. Practice them in real words.'), action: t('Practice These Keys') },
      path: ROUTES.WEAK_KEYS,
    } : {
      ...shared,
      first: { title: t('Speed Tests'), description: t('You missed few keys, so you can work on your speed.'), action: t('Choose a Speed Test') },
      path: ROUTES.SPEED_TEST,
    }));
  };

  if (step === 'goal') {
    return (
      <>
        <ErrorMessage message={error} />
        <GoalQuestion
          value={goal}
          isNewcomer={isNewcomer}
          isFirst={!goal}
          onAnswer={(answer) => {
            setGoal(answer);
            go({ layout: 'layout', language: 'language', speed: 'keyboard' }[answer]);
          }}
          onLookAround={() => save({ placement: '-' }, () => navigate(ROUTES.DASHBOARD, { replace: true }))}
        />
      </>
    );
  }
  if (step === 'test') {
    if (saving) return <Loading />;
    return (
      <div className="lesson-page">
        <ErrorMessage message={error} />
        {(steps.length > 1 ? goal : settings.goal) === 'speed' // ?test is also for people who were never asked
          ? <StartTest settings={settings} onDone={finishStartTest} />
          : <PlacementTest settings={settings} onDone={suggestLesson} />}
      </div>
    );
  }
  if (step === 'suggestion') {
    return (
      <>
        <SaveError saver={resultSaver} what={t("Your result wasn't saved.")} />
        <Suggestion
          {...suggestion}
          oldGoal={settings.typing_speed_goal}
          saving={saving}
          error={error}
          onBack={back}
          onStart={(speed) => save({ typing_speed_goal: speed }, () => navigate(suggestion.path))}
        >
          {suggestion.reason && <p className="setup-help">{suggestion.reason}</p>}
        </Suggestion>
      </>
    );
  }
  if (saving) return <Loading />;
  return (
    <>
      <ErrorMessage message={error} />
      {step === 'layout' && <LayoutQuestion value={layout} onBack={back} onAnswer={(answer) => { setLayout(answer); go('keyboard'); }} />}
      {step === 'language' && (
        <LanguageQuestion
          value={language || (getLanguage() === 'en' ? 'fr' : 'en')}
          onBack={back}
          onAnswer={(answer) => {
            setLanguage(answer);
            go(answer === 'fr' && keyboard && !hasAccents(keyboard) ? 'accents' : 'keyboard');
          }}
        />
      )}
      {step === 'keyboard' && <KeyboardQuestion detected={keyboard} onBack={back} onAnswer={answerKeyboard} />}
      {step === 'accents' && (
        <AccentsQuestion
          keyboard={keyboard}
          value={layout}
          onBack={back}
          onChangeKeyboard={() => go('keyboard')}
          onAnswer={(answer) => { setLayout(answer); startTest(answer, keyboard); }}
        />
      )}
    </>
  );
};

export default SetupPage;

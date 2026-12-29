// SetupPage.jsx
import React, { useEffect, useRef, useState } from 'react';
import Button from 'react-bootstrap/Button';
import { useNavigate, useSearchParams } from 'react-router-dom';
import useFetchSettings from '../../hooks/useFetchSettings';
import useLoad from '../../hooks/useLoad';
import { getLessons } from '../../hooks/getLessons';
import { errorText } from '../../hooks/errorText';
import ROUTES from '../../Routes';
import DetectLayout from '../../components/keyboard/DetectLayout';
import { LAYOUTS, layoutName } from '../../components/keyboard/keyboardLayouts';
import ErrorMessage from '../../components/common/ErrorMessage';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import StatList from '../../components/common/StatList';
import SubmitButton from '../../components/common/SubmitButton';
import PlacementTest from './PlacementTest';
import { percent, t, wpm } from '../../i18n/language';

const LayoutChoices = ({ name, question, help, value, onChange, showDescriptions, children }) => (
  <fieldset className={`layout-choices ${showDescriptions ? '' : 'names-only appear'}`}>
    <legend>{question}</legend>
    <p className="setup-help">{help}</p>
    {children}
    {LAYOUTS.map((layout) => (
      <label key={layout.code} className={`layout-choice ${value === layout.code ? 'selected' : ''}`}>
        <span className="layout-choice-name">
          <input
            type="radio"
            name={name}
            value={layout.code}
            checked={value === layout.code}
            onChange={() => onChange(layout.code)}
          />
          {layoutName(layout.code)}
        </span>
        {showDescriptions && <span>{t(layout.description)}</span>}
      </label>
    ))}
  </fieldset>
);

/** Step 1: the two layouts. Newcomers can skip everything. */
const Layouts = ({ settings, onSave, onSkip, saving, error }) => {
  const isNewcomer = !settings.placement;
  const [learningLayout, setLearningLayout] = useState(isNewcomer ? '' : settings.user_learning_layout);
  const [currentLayout, setCurrentLayout] = useState(isNewcomer ? '' : settings.keyboard_layout);

  return (
    <form
      className="setup"
      onSubmit={(event) => {
        event.preventDefault();
        onSave({ user_learning_layout: learningLayout, keyboard_layout: currentLayout });
      }}
    >
      <h1>{isNewcomer ? t('Welcome to Keyboard Bilingual!') : t('Set Up My Lessons')}</h1>
      <p className="setup-help">{t('Two short questions and a one-minute test find the lesson that is right for you.')}</p>
      {isNewcomer && (
        <Button variant="secondary" className="setup-skip" onClick={onSkip} disabled={saving}>
          {t('Skip and Start with {layout}', { layout: layoutName(settings.user_learning_layout) })}
        </Button>
      )}

      <LayoutChoices
        name="learning-layout"
        question={t('Which layout do you want to learn?')}
        help={t('A layout decides which letter each key types. Coming from QWERTY, Colemak moves the fewest keys.')}
        value={learningLayout}
        onChange={setLearningLayout}
        showDescriptions
      />
      {learningLayout && (
        <LayoutChoices
          name="current-layout"
          question={t('Which layout do you type on now?')}
          help={t('If the top row of letters starts with Q W E R T Y, choose QWERTY. You keep this keyboard as it is.')}
          value={currentLayout}
          onChange={setCurrentLayout}
        >
          <DetectLayout current={currentLayout} onDetect={setCurrentLayout} />
        </LayoutChoices>
      )}
      <ErrorMessage message={error} />
      {learningLayout && currentLayout && (
        <SubmitButton loading={saving} loadingText={t('Saving...')} className="appear">{t('Start the Placement Test')}</SubmitButton>
      )}
    </form>
  );
};

/** Step 3: where to start, and the goal. */
const Suggestion = ({ settings, stats, lesson, onStart, saving, error }) => {
  const headingRef = useRef(null);
  const [speedGoal, setSpeedGoal] = useState(Math.min(100, Math.max(30, settings.typing_speed_goal)));
  useEffect(() => headingRef.current?.focus(), []);

  return (
    <form className="setup appear" onSubmit={(event) => { event.preventDefault(); onStart(parseInt(speedGoal, 10)); }}>
      <h1 ref={headingRef} tabIndex={-1}>{t('Your Lessons Start Here')}</h1>
      {stats && (
        <StatList
          className="main-results"
          stats={[[t('Speed'), wpm(Math.round(stats.wpm))], [t('Accuracy'), percent(Math.round(stats.accuracy))]]}
        />
      )}
      <section className="suggested-lesson" aria-labelledby="suggested-lesson-title">
        <h2 id="suggested-lesson-title">{lesson.title}</h2>
        <p>{lesson.description}</p>
      </section>
      <p className="setup-help">{t('Every other lesson stays open too, so you can go back or skip ahead at any time.')}</p>

      <label htmlFor="speed-goal" className="setup-question">{t('How fast do you want to type?')}</label>
      <div className="speed-goal">
        <span>30</span>
        <input
          id="speed-goal"
          type="range"
          min="30"
          max="100"
          value={speedGoal}
          step="5"
          aria-valuetext={t('{speedGoal} words per minute', { speedGoal })}
          onChange={(event) => setSpeedGoal(event.target.value)}
        />
        <span>100</span>
      </div>
      <p>{t('Your goal: {speedGoal} words per minute (WPM). You can change it in Settings at any time.', { speedGoal })}</p>

      <ErrorMessage message={error} />
      <SubmitButton loading={saving} loadingText={t('Saving...')} className="">{t('Start This Lesson')}</SubmitButton>
    </form>
  );
};

// The first page after the first login: layouts, placement test, suggestion. ?test goes to the test at once.
const SetupPage = () => {
  const navigate = useNavigate();
  const [query] = useSearchParams();
  const { fetchSettings, updateSettings } = useFetchSettings(false);
  const { data: loaded, error: loadError, reload } = useLoad(fetchSettings);
  const [changed, setChanged] = useState(null); // the settings, once they were saved here
  const [step, setStep] = useState(query.has('test') ? 'test' : 'layouts');
  const [suggestion, setSuggestion] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const settings = changed || loaded;

  useEffect(() => { window.scrollTo(0, 0); }, [step]);

  /** Saves the settings, then calls `next`. */
  const save = async (newSettings, next) => {
    setSaving(true);
    setError('');
    try {
      setChanged(await updateSettings(newSettings));
      await next();
    } catch (problem) {
      console.error('Error updating settings:', problem);
      setError(`${t("Your setup wasn't saved.")} ${errorText(problem)}`);
    }
    setSaving(false);
  };

  const suggest = (topic, stats) => save({ placement: `${settings.user_learning_layout}:${topic}` }, async () => {
    const { lessons, next_id: id } = await getLessons();
    const lesson = lessons.find((candidate) => candidate.id === id);
    if (!lesson) return navigate(ROUTES.DASHBOARD); // someone who completed everything
    setSuggestion({ stats, lesson });
    return setStep('suggestion');
  });

  if (loadError) return <LoadError title={t("We couldn't load your settings")} error={loadError} onRetry={reload} />;
  if (!settings) return <Loading />;
  if (step === 'test') {
    if (saving) return <Loading />;
    return (
      <div className="lesson-page">
        <ErrorMessage message={error} />
        <PlacementTest settings={settings} onDone={suggest} />
      </div>
    );
  }
  if (step === 'suggestion') {
    return (
      <Suggestion
        settings={settings}
        stats={suggestion.stats}
        lesson={suggestion.lesson}
        saving={saving}
        error={error}
        onStart={(goal) => save({ typing_speed_goal: goal }, () => navigate(ROUTES.LESSON_PAGE(suggestion.lesson.id)))}
      />
    );
  }
  return (
    <Layouts
      settings={settings}
      saving={saving}
      error={error}
      onSave={(layouts) => save({ ...layouts, show_keyboard: true }, () => setStep('test'))}
      onSkip={() => save({ placement: '-' }, () => navigate(ROUTES.DASHBOARD, { replace: true }))}
    />
  );
};

export default SetupPage;

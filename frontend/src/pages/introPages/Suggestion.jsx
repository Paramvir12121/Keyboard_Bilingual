import { useState } from 'react';
import ErrorMessage from '../../components/common/ErrorMessage';
import StatList from '../../components/common/StatList';
import SubmitButton from '../../components/common/SubmitButton';
import { suggestedSpeed } from '../../hooks/goal';
import { StepTitle } from './SetupStep';
import { percent, t, wpm } from '../../i18n/language';

const within = (speed) => Math.min(100, Math.max(30, speed));

/** The last screen: what the test found, what to practice first, and the speed goal. `first` is { title, description, action }. */
const Suggestion = ({ title, stats, first, note, oldGoal, onStart, onBack, saving, error, children }) => {
  const [speedGoal, setSpeedGoal] = useState(stats ? suggestedSpeed(stats.wpm) : within(oldGoal));

  return (
    <form className="setup" onSubmit={(event) => { event.preventDefault(); onStart(Number(speedGoal)); }}>
      <StepTitle step={4} title={title} onBack={onBack} />
      {children}
      {stats && (
        <StatList
          className="main-results"
          stats={[[t('Speed'), wpm(Math.round(stats.wpm))], [t('Accuracy'), percent(Math.round(stats.accuracy))]]}
        />
      )}
      <section className="suggested-lesson" aria-labelledby="suggested-lesson-title">
        <h2 id="suggested-lesson-title">{first.title}</h2>
        <p>{first.description}</p>
      </section>
      <p className="setup-help">{note}</p>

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
      <p>
        {t('Your goal: {speedGoal} words per minute (WPM). You can change it in Settings at any time.', { speedGoal })}
        {stats && ` ${t('We suggest a little more than you reached in the test.')}`}
      </p>

      <ErrorMessage message={error} />
      <SubmitButton loading={saving} loadingText={t('Saving...')} className="">{first.action}</SubmitButton>
    </form>
  );
};

export default Suggestion;

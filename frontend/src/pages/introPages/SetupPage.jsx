// SetupPage.jsx
import React, { useState } from 'react';
import useFetchSettings from '../../hooks/useFetchSettings';
import { useNavigate } from 'react-router-dom';
import { getLessons } from '../../hooks/getLessons';
import { errorText } from '../../hooks/errorText';
import ROUTES from '../../Routes';
import DetectLayout from '../../components/keyboard/DetectLayout';
import { LAYOUTS, layoutName } from '../../components/keyboard/keyboardLayouts';
import SubmitButton from '../../components/common/SubmitButton';
import ErrorMessage from '../../components/common/ErrorMessage';
import { t } from '../../i18n/language';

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

// A page of its own, or the content of a dialog that has the title and passes `closeOverlay`
const SetupPage = ({ closeOverlay }) => {
  const navigate = useNavigate();
  const { updateSettings } = useFetchSettings(false);
  const [learningLayout, setLearningLayout] = useState('');
  const [currentLayout, setCurrentLayout] = useState('');
  const [speedGoal, setSpeedGoal] = useState(60); // Default speed goal
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    const newSettings = {
      user_learning_layout: learningLayout,
      keyboard_layout: currentLayout,
      typing_speed_goal: parseInt(speedGoal, 10),
      show_keyboard: true,
    };

    try {
      await updateSettings(newSettings);
    } catch (error) {
      console.error('Error updating settings:', error);
      setError(`${t("Your setup wasn't saved.")} ${errorText(error)}`);
      return;
    }

    try {
      const data = await getLessons();
      const firstLesson = data.lessons.find((lesson) => lesson.keyboard_type === learningLayout);
      if (!firstLesson) {
        setError(t('Your setup is saved, but there are no lessons for this layout yet.'));
        return;
      }
      if (closeOverlay) closeOverlay();
      navigate(ROUTES.LESSON_PAGE(firstLesson.id));
    } catch (error) {
      console.error('Error fetching lessons:', error);
      setError(`${t("Your setup is saved, but the first lesson didn't open.")} ${errorText(error)}`);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    await save();
    setSaving(false);
  };

  return (
    <form className="setup" onSubmit={handleSubmit}>
      {!closeOverlay && <h1>{t('Set Up Your Keyboard Layouts')}</h1>}

      {/* Step 1: Select Layout to Learn */}
      <LayoutChoices
        name="learning-layout"
        question={t('Which layout do you want to learn?')}
        help={t('A layout decides which letter each key types. Coming from QWERTY, Colemak moves the fewest keys.')}
        value={learningLayout}
        onChange={setLearningLayout}
        showDescriptions
      />

      {/* Step 2: Select Current Layout */}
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

      {/* Step 3: Enter Typing Speed Goal */}
      {learningLayout && currentLayout && (
        <div className="appear">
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
          <SubmitButton loading={saving} loadingText={t('Saving...')} className="">{t('Start Your First Lesson')}</SubmitButton>
        </div>
      )}
    </form>
  );
};

export default SetupPage;

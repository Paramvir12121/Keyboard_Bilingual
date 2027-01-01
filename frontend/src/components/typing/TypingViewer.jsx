import { useState } from 'react';
import Results from './results/Results';
import ResultNavbar from './results/ResultNavbar';
import { adviceFor } from './results/advice';
import FocusButton, { useFocusMode } from './FocusButton';
import { AdviceCard, AdviceStrip } from './LessonAdvice';
import NewKeys from './NewKeys';
import TypingArea from './TypingArea';
import { lessonText } from './typingSession';
import { t } from '../../i18n/language';

/**
 * A lesson with its title, then the text, then the result. Before the text comes advice: for someone who opens a
 * lesson with new keys for the first time a card and the keys to try, otherwise a strip that goes when they type.
 * Give this a new `key` to start over. `isFocused` hides everything but the text.
 */
const TypingViewer = ({ lesson, settings, pathFor, earlierSpeeds, onRetake, isBusy, isFocused, onFocus }) => {
  const [text] = useState(() => lessonText(lesson));
  const [stats, setStats] = useState(null);
  const [showsKeys, setShowsKeys] = useState(() => Boolean(lesson.new_keys?.length) && !earlierSpeeds.length);
  const [showsAdvice, setShowsAdvice] = useState(settings.show_advice !== false);
  // Speed tests ("all") work on any layout; a lesson belongs to one, whatever Settings says
  const isSpeedTest = lesson.keyboard_type === 'all';
  const learningLayout = isSpeedTest ? settings.user_learning_layout : lesson.keyboard_type;
  const isTyping = Boolean(text) && !showsKeys && !stats;
  const isHidden = isFocused && isTyping;
  useFocusMode(isHidden);

  const accuracyGoal = settings.accuracy_goal;
  return (
    <>
      <div className="title-row">
        <h1>{lesson.title}</h1>
        {isTyping && !isSpeedTest && <FocusButton isFocused={isFocused} onChange={onFocus} />}
      </div>
      <p className="lesson-description">{lesson.description}</p>
      {!text && <p>{t('This lesson has no words yet.')}</p>}

      {/* For screen readers, which can't see the results appear */}
      <p className="visually-hidden" role="status">
        {stats && t('Lesson finished. {speed} words per minute, {accuracy} percent accuracy.', { speed: Math.round(stats.wpm), accuracy: Math.round(stats.accuracy) })}
      </p>
      {text && showsKeys && showsAdvice && (
        <AdviceCard
          lesson={lesson}
          layout={learningLayout}
          own={settings.keyboard_layout}
          onTry={() => setShowsAdvice(false)}
          onSkip={() => { setShowsAdvice(false); setShowsKeys(false); }}
        />
      )}
      {text && showsKeys && !showsAdvice && (
        <NewKeys keys={lesson.new_keys} settings={settings} layout={learningLayout} onDone={() => setShowsKeys(false)} />
      )}
      {isTyping && !isHidden && !isSpeedTest && (
        <AdviceStrip lesson={lesson} layout={learningLayout} isOpen={showsAdvice} onHide={() => setShowsAdvice(false)} />
      )}
      {stats && (
        <Results
          lessonId={lesson.id}
          stats={stats}
          earlierSpeeds={earlierSpeeds}
          speedGoal={settings.typing_speed_goal}
          accuracyGoal={accuracyGoal}
          showHeatmap={settings.enable_error_heatmap}
          keyboardLayout={settings.keyboard_layout}
          learningLayout={learningLayout}
        >
          <ResultNavbar
            lesson={lesson}
            pathFor={pathFor}
            onRetake={() => onRetake(Math.round(stats.wpm))}
            isBusy={isBusy}
            accuracyGoal={accuracyGoal}
            // Weak Keys is about the layout in Settings
            advice={isSpeedTest ? 'next' : adviceFor(stats, accuracyGoal, learningLayout === settings.user_learning_layout)}
          />
        </Results>
      )}
      {isTyping && (
        <TypingArea
          text={text}
          settings={isHidden ? { ...settings, show_keyboard: false } : settings}
          learningLayout={learningLayout}
          language={lesson.language}
          onFinish={setStats}
          onStart={() => setShowsAdvice(false)}
          canPause={!isSpeedTest}
        />
      )}
    </>
  );
};

export default TypingViewer;

import React, { useState } from 'react';
import Results from './results/Results';
import ResultNavbar from './results/ResultNavbar';
import TypingArea from './TypingArea';
import { lessonText } from './typingSession';
import { t } from '../../i18n/language';

// Give this a new `key` to start over
const TypingViewer = ({ lesson, settings, pathFor, earlierSpeeds, onRetake }) => {
  const [text] = useState(() => lessonText(lesson));
  const [stats, setStats] = useState(null);
  // Speed tests ("all") work on any layout; a lesson belongs to one, whatever Settings says
  const learningLayout = lesson.keyboard_type === 'all' ? settings.user_learning_layout : lesson.keyboard_type;

  if (!text) return <p>{t('This lesson has no words yet.')}</p>;

  return (
    <>
      {/* For screen readers, which can't see the results appear */}
      <p className="visually-hidden" role="status">
        {stats && t('Lesson finished. {speed} words per minute, {accuracy} percent accuracy.', { speed: Math.round(stats.wpm), accuracy: Math.round(stats.accuracy) })}
      </p>
      {stats ? (
        <Results
          lessonId={lesson.id}
          stats={stats}
          earlierSpeeds={earlierSpeeds}
          speedGoal={settings.typing_speed_goal}
          accuracyGoal={settings.accuracy_goal}
          showHeatmap={settings.enable_error_heatmap}
          keyboardLayout={settings.keyboard_layout}
          learningLayout={learningLayout}
        >
          <ResultNavbar lesson={lesson} pathFor={pathFor} onRetake={() => onRetake(Math.round(stats.wpm))} />
        </Results>
      ) : (
        <TypingArea text={text} settings={settings} learningLayout={learningLayout} onFinish={setStats} />
      )}
    </>
  );
};

export default TypingViewer;

import React, { useCallback, useEffect, useReducer, useState } from 'react';
import { Alert, Card } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import ROUTES from '../../Routes';
import SingleKeyboard from '../keyboard/SingleKeyboard';
import { layoutName, translate } from '../keyboard/keyboardLayouts';
import TextDisplay from './display/TextDisplay';
import Results from './results/Results';
import ResultNavbar from './results/ResultNavbar';
import { spokenName } from './spokenName';
import { lessonWords, newSession, shuffled, statsOf, typeCharacter } from './typingSession';

// Caps Lock is ignored, so it can't make a whole lesson come out wrong
const typedCharacter = ({ key, shiftKey }) =>
  /^[a-z]$/i.test(key) ? (shiftKey ? key.toUpperCase() : key.toLowerCase()) : key;

// Give this a new `key` to start over
const TypingViewer = ({ lesson, settings, pathFor, onRetake }) => {
  const [session, dispatch] = useReducer(typeCharacter, lesson.words, (words) =>
    newSession(shuffled(lessonWords(words)).join(' '))
  );
  const [pressed, setPressed] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [unknown, setUnknown] = useState(''); // the last character, if the keyboard layout doesn't have it

  const { startedAt, endedAt } = session;
  const started = startedAt !== null;
  const finished = endedAt !== null;
  const keyboardLayout = settings.keyboard_layout;
  // Speed tests ("all") work on any layout; a lesson belongs to one, whatever Settings says
  const learningLayout = lesson.keyboard_type === 'all' ? settings.user_learning_layout : lesson.keyboard_type;

  /** Returns whether it was a character we can use. */
  const type = useCallback((typed) => {
    const key = translate(typed, keyboardLayout, learningLayout);
    setUnknown(key ? '' : typed);
    if (!key) return false;
    setPressed((previous) => ({ keyId: key.keyId, count: (previous?.count || 0) + 1 }));
    dispatch({ character: key.character, time: Date.now() });
    return true;
  }, [keyboardLayout, learningLayout]);

  useEffect(() => {
    if (finished) return undefined;

    const handleKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      if (event.key.length !== 1) return; // Shift, Enter, or a phone keyboard, which uses the text field
      const { target } = event;
      if (target.closest?.('input:not(.typing-input), textarea, select')) return;
      // Until the first letter is typed, Space can still press a button that has the focus
      if (event.key === ' ' && !started && target.closest?.('button, [role="button"]')) return;
      // preventDefault: otherwise Space scrolls the page, and ' and / open Firefox's search
      if (event.repeat || type(typedCharacter(event))) event.preventDefault();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [started, finished, type]);

  useEffect(() => {
    if (!started || finished) return undefined;
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 250);
    return () => clearInterval(timer);
  }, [started, startedAt, finished]);

  if (!session.text) return <p>This lesson has no words yet.</p>;

  const stats = finished ? statsOf(session) : null;
  const announcement = stats
    ? `Lesson finished. ${Math.round(stats.wpm)} words per minute, ${Math.round(stats.accuracy)} percent accuracy.`
    : session.isWrong ? `Wrong key. Type ${spokenName(session.text[session.cursor])}.` : '';

  return (
    <>
      {/* For screen readers, which can't see the letter change or the results appear */}
      <p className="visually-hidden" role="status">{announcement}</p>
      <Card className="timer-card">
        <Card.Body>
          <Card.Text>Time: {stats ? Math.round(stats.seconds) : seconds} sec</Card.Text>
        </Card.Body>
      </Card>

      {stats ? (
        <>
          <Results
            lessonId={lesson.id}
            stats={stats}
            speedGoal={settings.typing_speed_goal}
            accuracyGoal={settings.accuracy_goal}
            showHeatmap={settings.enable_error_heatmap}
            keyboardLayout={keyboardLayout}
            learningLayout={learningLayout}
          />
          <ResultNavbar lesson={lesson} pathFor={pathFor} onRetake={onRetake} />
        </>
      ) : (
        <>
          <TextDisplay
            displayText={session.text}
            cursorIndex={session.cursor}
            isWrongKey={session.isWrong}
            onType={type}
          />
          {unknown && (
            <Alert variant="warning">
              Your computer typed &ldquo;{unknown}&rdquo;, which isn&apos;t on a {layoutName(keyboardLayout)} keyboard.
              Switch your computer to {layoutName(keyboardLayout)}, or change your keyboard layout
              in <Link to={ROUTES.SETTINGS} className="alert-link">Settings</Link>.
            </Alert>
          )}
          {settings.show_keyboard && (
            <div className="keyboard-container">
              <SingleKeyboard
                text={session.text}
                pressed={pressed}
                isWrong={session.isWrong}
                userKeyboardLayout={keyboardLayout}
                userLearningLayout={learningLayout}
              />
              <p className="keyboard-legend">
                {learningLayout === keyboardLayout
                  ? 'Each color is one finger.'
                  : `Large letters: ${layoutName(learningLayout)}. Small letters: your ${layoutName(keyboardLayout)} keyboard. Each color is one finger.`}
              </p>
            </div>
          )}
        </>
      )}
    </>
  );
};

export default TypingViewer;

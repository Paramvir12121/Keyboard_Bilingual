import React, { useCallback, useEffect, useLayoutEffect, useReducer, useState } from 'react';
import SingleKeyboard from '../keyboard/SingleKeyboard';
import { layoutName, translate } from '../keyboard/keyboardLayouts';
import TextDisplay from './display/TextDisplay';
import { spokenName } from './spokenName';
import { newSession, statsOf, typeCharacter } from './typingSession';
import UnknownKey from './UnknownKey';
import useTypedKeys from './useTypedKeys';

const reducer = (session, action) => (action.newText === undefined ? typeCharacter(session, action) : newSession(action.newText));

/**
 * A text to type, with the on-screen keyboard. Calls `onFinish` with the statistics.
 *
 * Another `text` or `round` starts over in the same text field, so that a phone's keyboard stays open.
 * `continues` is for texts that follow each other: it ignores the Space that people type out of habit
 * at the end of the one before. `children` go between the text and the keyboard.
 */
const TypingArea = ({ text, round, settings, learningLayout, onFinish, onStart, continues = false, children }) => {
  const [session, dispatch] = useReducer(reducer, text, newSession);
  const [pressed, setPressed] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [unknown, setUnknown] = useState(''); // the last character, if the keyboard layout doesn't have it

  const { startedAt, endedAt } = session;
  const started = startedAt !== null;
  const finished = endedAt !== null;
  const keyboardLayout = settings.keyboard_layout;

  useLayoutEffect(() => {
    dispatch({ newText: text });
    setSeconds(0);
  }, [text, round]);

  /** Returns whether it was a character we can use. */
  const type = useCallback((typed) => {
    const key = translate(typed, keyboardLayout, learningLayout);
    setUnknown(key ? '' : typed);
    if (!key) return false;
    if (continues && !started && key.character === ' ') return true;
    setPressed((previous) => ({ keyId: key.keyId, count: (previous?.count || 0) + 1 }));
    dispatch({ character: key.character, time: Date.now() });
    return true;
  }, [keyboardLayout, learningLayout, continues, started]);

  useTypedKeys({ active: !finished, started, onType: type });

  useEffect(() => {
    if (!started || finished) return undefined;
    onStart?.();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 250);
    return () => clearInterval(timer);
  }, [started, startedAt, finished]);

  useEffect(() => {
    if (finished) onFinish(statsOf(session));
  }, [finished]);

  return (
    <>
      {/* For screen readers, which can't see the letter change */}
      <p className="visually-hidden" role="status">
        {session.isWrong && `Wrong key. Type ${spokenName(session.text[session.cursor])}.`}
      </p>
      <TextDisplay
        displayText={session.text}
        cursorIndex={session.cursor}
        isWrongKey={session.isWrong}
        onType={type}
        seconds={seconds}
      />
      <UnknownKey character={unknown} keyboardLayout={keyboardLayout} />
      {children}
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
  );
};

export default TypingArea;

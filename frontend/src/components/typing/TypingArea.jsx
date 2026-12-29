import React, { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import KeyboardWithLegend from '../keyboard/KeyboardWithLegend';
import { translate } from '../keyboard/keyboardLayouts';
import TextDisplay from './display/TextDisplay';
import { playSound } from './sounds';
import { spokenName } from './spokenName';
import { newSession, pause, resume, statsOf, typeCharacter } from './typingSession';
import UnknownKey from './UnknownKey';
import useTypedKeys from './useTypedKeys';

const reducer = (session, { newText, isPaused, character, time }) => {
  if (newText !== undefined) return newSession(newText);
  if (isPaused) return pause(session, time);
  const running = resume(session, time);
  return character === undefined ? running : typeCharacter(running, { character, time });
};

/**
 * A text to type, with the on-screen keyboard. Calls `onFinish` with the statistics.
 *
 * Another `text` or `round` starts over in the same text field, so that a phone's keyboard stays open.
 * `continues` is for texts that follow each other: it ignores the Space that people type out of habit
 * at the end of the one before. `children` go between the text and the keyboard. `onlyInField` leaves
 * the keys to the rest of the page until the user clicks the text. `canPause` adds a button that stops the
 * clock, also with Esc. Typing on starts it again.
 */
const TypingArea = ({
  text, round, settings, learningLayout, onFinish, onStart, continues = false, children, onlyInField, hint, fieldLabel, canPause = false,
}) => {
  const [session, dispatch] = useReducer(reducer, text, newSession);
  const [pressed, setPressed] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [unknown, setUnknown] = useState(''); // the last character, if the keyboard layout doesn't have it

  const { startedAt, endedAt, pausedAt } = session;
  const started = startedAt !== null;
  const finished = endedAt !== null;
  const paused = pausedAt !== null;
  const keyboardLayout = settings.keyboard_layout;

  useLayoutEffect(() => {
    dispatch({ newText: text });
    setSeconds(0);
  }, [text, round]);

  const wanted = useRef();
  wanted.current = session.text[session.cursor];

  /** Returns whether it was a character we can use. */
  const type = useCallback((typed, press) => {
    const key = translate(typed, keyboardLayout, learningLayout, press);
    setUnknown(key ? '' : typed);
    if (!key) return false;
    // Out of habit: elsewhere, a dead key needs Space to type itself
    if (press?.afterDead && key.character === ' ' && wanted.current !== ' ') return true;
    if (continues && !started && key.character === ' ') return true;
    // Space starts videos too, so it is no mistake here
    if (paused && key.character === ' ' && wanted.current !== ' ') {
      dispatch({ time: Date.now() });
      return true;
    }
    setPressed((previous) => ({ keyId: key.keyId, count: (previous?.count || 0) + 1 }));
    dispatch({ character: key.character, time: Date.now() });
    return true;
  }, [keyboardLayout, learningLayout, continues, started, paused]);

  const togglePause = useCallback(() => dispatch({ isPaused: !paused, time: Date.now() }), [paused]);

  useTypedKeys({
    active: !finished,
    started: started && !paused, // while paused, Space presses the Play button
    onType: type,
    onEscape: canPause && started ? togglePause : undefined,
    onlyInField,
  });

  // `pressed` is new for every key, also when the same wrong one comes again
  useEffect(() => {
    if (pressed) playSound(session.isWrong ? 'wrong' : finished ? 'finished' : 'key', settings);
  }, [pressed]);

  useEffect(() => {
    if (!started || finished || paused) return undefined;
    onStart?.();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 250);
    return () => clearInterval(timer);
  }, [started, startedAt, finished, paused]);

  useEffect(() => {
    if (finished) onFinish(statsOf(session));
  }, [finished]);

  const showsNext = settings.key_hint === 'always' || (settings.key_hint === 'mistake' && session.isWrong);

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
        size={settings.font_size}
        hint={hint}
        fieldLabel={fieldLabel}
        paused={paused}
        onTogglePause={canPause ? togglePause : undefined}
      />
      <UnknownKey character={unknown} keyboardLayout={keyboardLayout} />
      {children}
      {settings.show_keyboard && (
        <KeyboardWithLegend
          settings={settings}
          layout={learningLayout}
          text={session.text}
          pressed={pressed}
          isWrong={session.isWrong}
          next={showsNext ? session.text[session.cursor] : undefined}
        />
      )}
    </>
  );
};

export default TypingArea;

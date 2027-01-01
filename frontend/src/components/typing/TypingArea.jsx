import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import KeyboardWithLegend from '../keyboard/KeyboardWithLegend';
import { translate } from '../keyboard/keyboardLayouts';
import TextDisplay from './display/TextDisplay';
import { playSound } from './sounds';
import { spokenName } from './spokenName';
import { newSession, pause, resume, statsOf, stop, typeCharacter, wantedCharacter } from './typingSession';
import AccentHint from './AccentHint';
import UnknownKey from './UnknownKey';
import useTypedKeys from './useTypedKeys';
import { typingLanguage } from '../../hooks/goal';
import { t } from '../../i18n/language';

const reducer = (session, { start, isPaused, isOver, character, isDead, time }) => {
  if (start) return newSession(start);
  if (isOver) return stop(session, time);
  if (isPaused) return pause(session, time);
  const running = resume(session, time);
  return character === undefined ? running : typeCharacter(running, { character, isDead, time });
};

const IDLE = 10000; // this long without a key means that the user is away

/**
 * A text to type, with the on-screen keyboard. Calls `onFinish` with the statistics.
 *
 * Another `text` or `round` starts over in the same text field, so that a phone's keyboard stays open.
 * `continues` is for texts that follow each other: it ignores the Space that people type out of habit
 * at the end of the one before. `children` go between the text and the keyboard. `onlyInField` leaves
 * the keys to the rest of the page until the user clicks the text. `canPause` adds a button that stops the
 * clock, also with Esc. It also stops when the user goes to another tab or types nothing for a while.
 * Typing on starts it again. `language` is that of the text. After `limit` seconds it is over. `children` can also be a function of the session.
 */
const TypingArea = ({
  text, round, settings, learningLayout, onFinish, onStart, continues = false, children, onlyInField, hint, fieldLabel, canPause = false,
  limit, showsClock = true, language = typingLanguage(settings),
}) => {
  const accentsRequired = settings.accents_required !== false;
  const start = { text, layout: learningLayout, accentsRequired };
  const [session, dispatch] = useReducer(reducer, start, newSession);
  const [pressed, setPressed] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [unknown, setUnknown] = useState(''); // the last character, if the keyboard layout doesn't have it

  const { startedAt, endedAt, pausedAt } = session;
  const started = startedAt !== null;
  const finished = endedAt !== null;
  const paused = pausedAt !== null;
  const keyboardLayout = settings.keyboard_layout;

  useLayoutEffect(() => {
    dispatch({ start });
    setSeconds(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- start is made of these
  }, [text, round, learningLayout, accentsRequired]);

  const lastKeyAt = useRef(0);
  const wanted = useRef();
  wanted.current = wantedCharacter(session);

  const togglePause = useCallback(() => {
    lastKeyAt.current = Date.now();
    dispatch({ isPaused: !paused, time: lastKeyAt.current });
  }, [paused]);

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
      togglePause();
      return true;
    }
    setPressed((previous) => ({ keyId: key.keyId, count: (previous?.count || 0) + 1 }));
    lastKeyAt.current = Date.now();
    dispatch({ character: key.character, isDead: key.isDead, time: lastKeyAt.current });
    return true;
  }, [keyboardLayout, learningLayout, continues, started, paused, togglePause]);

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
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a sound for each key, not for each setting
  }, [pressed]);

  useEffect(() => {
    if (!started || finished || paused) return undefined;
    onStart?.();
    const showTime = () => {
      const time = Date.now();
      setSeconds(Math.floor((time - startedAt) / 1000));
      if (limit && time - startedAt >= limit * 1000) dispatch({ isOver: true, time: startedAt + limit * 1000 });
    };
    showTime(); // after a pause, the time from before it would still be there
    const timer = setInterval(showTime, 250);
    return () => clearInterval(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the other ones are new for every render
  }, [started, startedAt, finished, paused]);

  useEffect(() => {
    if (!canPause || !started || finished || paused) return undefined;
    const pauseAt = (time) => dispatch({ isPaused: true, time });
    const handleHidden = () => document.visibilityState === 'hidden' && pauseAt(Date.now());
    // As of the last key: the user has been away since then
    const timer = setInterval(() => Date.now() - lastKeyAt.current >= IDLE && pauseAt(lastKeyAt.current), 500);
    document.addEventListener('visibilitychange', handleHidden);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleHidden);
    };
  }, [canPause, started, finished, paused]);

  useEffect(() => {
    if (finished) onFinish(statsOf(session));
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the other ones are new for every render
  }, [finished]);

  const showsNext = settings.key_hint === 'always' || (settings.key_hint === 'mistake' && session.isWrong);

  return (
    <>
      {/* For screen readers, which can't see the letter change */}
      <p className="visually-hidden" role="status">
        {session.isWrong && t('Wrong key. Type {character}.', { character: spokenName(wanted.current) })}
      </p>
      <TextDisplay
        displayText={session.text}
        language={language}
        cursorIndex={session.cursor}
        isWrongKey={session.isWrong}
        onType={type}
        seconds={paused ? Math.floor((pausedAt - startedAt) / 1000) : seconds}
        size={settings.font_size}
        hint={hint}
        fieldLabel={fieldLabel}
        paused={paused}
        limit={limit}
        showsClock={showsClock}
        onTogglePause={canPause ? togglePause : undefined}
      />
      <AccentHint session={session} />
      <UnknownKey character={unknown} keyboardLayout={keyboardLayout} />
      {typeof children === 'function' ? children(session) : children}
      {settings.show_keyboard && (
        <KeyboardWithLegend
          settings={settings}
          layout={learningLayout}
          text={session.text}
          pressed={pressed}
          isWrong={session.isWrong}
          next={showsNext ? wanted.current : undefined}
          accentTyped={Boolean(session.accent)}
        />
      )}
    </>
  );
};

export default TypingArea;

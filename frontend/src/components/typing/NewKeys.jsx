import { useEffect, useRef, useState } from 'react';
import Button from 'react-bootstrap/Button';
import { fingerFor, fingerName } from '../keyboard/fingers';
import { keyFor, labelOf, layoutName, strokesFor } from '../keyboard/keyboardLayouts';
import TypingArea from './TypingArea';
import { wantedCharacter } from './typingSession';
import { t } from '../../i18n/language';

const TIMES = 3; // each key is pressed

/** Where the key to press now is, and which finger presses it. */
const KeyHelp = ({ session, own }) => {
  const { layout } = session;
  const character = wantedCharacter(session);
  if (!character || character === ' ') {
    return <p className="key-help">{character && t('Space, with either thumb.')}</p>;
  }
  const strokes = strokesFor(character, layout);
  if (strokes.length !== 1) return <p className="key-help" />; // AccentHint shows both keys
  const finger = fingerFor(character, layout);
  const ownKey = labelOf(keyFor(character, layout), own);
  return (
    <p className="key-help">
      <kbd style={{ backgroundColor: finger.color }}>{character}</kbd>
      <span>
        {t('Press it with your {finger}.', { finger: fingerName(finger) })}
        {strokes[0].shift && ` ${finger.hand === 'left' ? t('Hold the right Shift key.') : t('Hold the left Shift key.')}`}
        {own !== layout && ownKey && ownKey.toLowerCase() !== character.toLowerCase() && ` ${t('On your {own} keyboard, it is the {key} key.', { own: layoutName(own), key: ownKey })}`}
      </span>
    </p>
  );
};

/** Before a lesson with new keys: each one is shown and pressed a few times. Nothing is saved. */
const NewKeys = ({ keys, settings, layout, onDone }) => {
  const [text] = useState(() => keys.map((key) => key.repeat(TIMES)).join(' '));
  const [finished, setFinished] = useState(false);
  const startButton = useRef(null);

  useEffect(() => { if (finished) startButton.current?.focus(); }, [finished]);

  if (finished) {
    return (
      <section className="new-keys appear">
        <h2>{t('You Found All the New Keys')}</h2>
        <p>{t('The lesson uses them right away. Look at the screen, not at your hands.')}</p>
        <Button ref={startButton} onClick={onDone}>{t('Start the Lesson')}</Button>
      </section>
    );
  }
  return (
    <section className="new-keys" aria-labelledby="new-keys-title">
      <div className="title-row">
        <h2 id="new-keys-title">{t('New Keys')}</h2>
        <Button variant="secondary" onClick={onDone}>{t('Skip to the Lesson')}</Button>
      </div>
      <TypingArea
        text={text}
        settings={{ ...settings, key_hint: 'always', show_keyboard: true }}
        learningLayout={layout}
        hint={t('Press each key three times. Take your time.')}
        onFinish={() => setFinished(true)}
        showsClock={false}
      >
        {(session) => <KeyHelp session={session} own={settings.keyboard_layout} />}
      </TypingArea>
    </section>
  );
};

export default NewKeys;

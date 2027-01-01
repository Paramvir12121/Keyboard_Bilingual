import { useState } from 'react';
import Button from 'react-bootstrap/Button';
import TypingArea from '../../components/typing/TypingArea';
import { typingLanguage } from '../../hooks/goal';
import { SECONDS } from './placement';
import { startText } from './startTexts';
import { t } from '../../i18n/language';

/** A minute of sentences on the user's own keyboard. Calls `onDone` with the statistics, or nothing if it was skipped. */
const StartTest = ({ settings, onDone }) => {
  const [text] = useState(() => startText(typingLanguage(settings)));
  return (
    <>
      <div className="title-row">
        <h1>{t('How fast are you now?')}</h1>
        <Button variant="secondary" onClick={() => onDone()}>{t('Skip the Test')}</Button>
      </div>
      <p>{t('Type ordinary sentences for a minute, without the keyboard on the screen. The result is your starting point: your stats compare you with it later.')}</p>
      <TypingArea
        text={text}
        settings={{ ...settings, show_keyboard: false }}
        learningLayout={settings.user_learning_layout}
        limit={SECONDS}
        onFinish={onDone}
      />
    </>
  );
};

export default StartTest;

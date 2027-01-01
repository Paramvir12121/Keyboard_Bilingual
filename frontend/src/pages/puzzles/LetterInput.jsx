import { useCallback, useState } from 'react';
import KeyboardWithLegend from '../../components/keyboard/KeyboardWithLegend';
import { translate, withoutAccent } from '../../components/keyboard/keyboardLayouts';
import TypingInput from '../../components/typing/display/TypingInput';
import UnknownKey from '../../components/typing/UnknownKey';
import useTypedKeys from '../../components/typing/useTypedKeys';
import { t } from '../../i18n/language';

/**
 * The part of a puzzle that is typed on the layout being learned. `children` show the letters; tapping
 * them opens a phone's keyboard. `after` goes between them and the on-screen keyboard.
 */
const LetterInput = ({ settings, layout, letters, label, onLetter, onDelete, onEnter, children, after }) => {
  const [pressed, setPressed] = useState(null);
  const [unknown, setUnknown] = useState('');
  const { keyboard_layout: keyboardLayout } = settings;

  const type = useCallback((typed, press) => {
    const key = translate(typed, keyboardLayout, layout, press);
    setUnknown(key ? '' : typed);
    if (!key) return false;
    setPressed((previous) => ({ keyId: key.keyId, count: (previous?.count || 0) + 1 }));
    // Accents don't count, so one that waits for its letter is nothing yet
    if (key.character !== ' ' && !key.isDead) onLetter(withoutAccent(key.character.toLowerCase()));
    return true;
  }, [keyboardLayout, layout, onLetter]);

  useTypedKeys({ active: true, started: false, onType: type, onDelete, onEnter });

  return (
    <>
      <div className="puzzle-letters">
        {children}
        <TypingInput onType={type} onDelete={onDelete} label={label} />
      </div>
      <p className="touch-only">{t('Tap the letters to open your keyboard.')}</p>
      <UnknownKey character={unknown} keyboardLayout={keyboardLayout} />
      {after}
      <KeyboardWithLegend settings={settings} layout={layout} text={letters} pressed={pressed} />
    </>
  );
};

export default LetterInput;

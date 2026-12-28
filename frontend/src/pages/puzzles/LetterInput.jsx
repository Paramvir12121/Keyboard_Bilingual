import { useCallback, useState } from 'react';
import SingleKeyboard from '../../components/keyboard/SingleKeyboard';
import { layoutName, translate } from '../../components/keyboard/keyboardLayouts';
import TypingInput from '../../components/typing/display/TypingInput';
import UnknownKey from '../../components/typing/UnknownKey';
import useTypedKeys from '../../components/typing/useTypedKeys';

/**
 * The part of a puzzle that is typed on the layout being learned. `children` show the letters; tapping
 * them opens a phone's keyboard. `after` goes between them and the on-screen keyboard.
 */
const LetterInput = ({ settings, layout, letters, label, onLetter, onDelete, onEnter, children, after }) => {
  const [pressed, setPressed] = useState(null);
  const [unknown, setUnknown] = useState('');
  const { keyboard_layout: keyboardLayout } = settings;

  const type = useCallback((typed) => {
    const key = translate(typed, keyboardLayout, layout);
    setUnknown(key ? '' : typed);
    if (!key) return false;
    setPressed((previous) => ({ keyId: key.keyId, count: (previous?.count || 0) + 1 }));
    if (key.character !== ' ') onLetter(key.character.toLowerCase());
    return true;
  }, [keyboardLayout, layout, onLetter]);

  useTypedKeys({ active: true, started: false, onType: type, onDelete, onEnter });

  return (
    <>
      <div className="puzzle-letters">
        {children}
        <TypingInput onType={type} onDelete={onDelete} label={label} />
      </div>
      <p className="touch-only">Tap the letters to open your keyboard.</p>
      <UnknownKey character={unknown} keyboardLayout={keyboardLayout} />
      {after}
      <div className="keyboard-container">
        <SingleKeyboard text={letters} pressed={pressed} userKeyboardLayout={keyboardLayout} userLearningLayout={layout} />
        <p className="keyboard-legend">
          {layout === keyboardLayout
            ? 'Each color is one finger.'
            : `Large letters: ${layoutName(layout)}. Small letters: your ${layoutName(keyboardLayout)} keyboard. Each color is one finger.`}
        </p>
      </div>
    </>
  );
};

export default LetterInput;

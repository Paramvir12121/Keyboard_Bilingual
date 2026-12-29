import React, { useRef } from 'react';
import { t } from '../../../i18n/language';

const STRAIGHT_QUOTES = { '‘': "'", '’': "'", '“': '"', '”': '"' };

// An invisible text field over the lesson text. Phones only open their keyboard for a text
// field, and many of them report what was typed there instead of sending key presses.
const TypingInput = ({ onType, onDelete, label }) => {
  const typedSoFar = useRef('');

  const handleInput = (event) => {
    const { value, dataset } = event.target;
    if (dataset.done === 'true') { // the key press was enough, see useTypedKeys
      typedSoFar.current = value;
      return;
    }
    // Not the last character only: phone keyboards can add several at once
    for (let i = value.length; i < typedSoFar.current.length; i++) onDelete?.();
    const added = value.slice(typedSoFar.current.length);
    typedSoFar.current = value;
    [...added].forEach((character) => onType(STRAIGHT_QUOTES[character] || character));
  };

  return (
    <input
      className="typing-input"
      type="text"
      aria-label={label || t('Type the lesson text here')}
      autoCapitalize="none"
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      onInput={handleInput}
    />
  );
};

export default TypingInput;

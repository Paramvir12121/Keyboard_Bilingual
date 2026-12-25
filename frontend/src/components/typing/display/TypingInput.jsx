import React, { useRef } from 'react';

const STRAIGHT_QUOTES = { '‘': "'", '’': "'", '“': '"', '”': '"' };

// An invisible text field over the lesson text. Phones only open their keyboard for a text
// field, and many of them report what was typed there instead of sending key presses.
const TypingInput = ({ onType }) => {
  const typedSoFar = useRef('');

  const handleInput = (event) => {
    const { value } = event.target;
    // Not the last character only: phone keyboards can add several at once
    const added = value.slice(typedSoFar.current.length);
    typedSoFar.current = value;
    [...added].forEach((character) => onType(STRAIGHT_QUOTES[character] || character));
  };

  return (
    <input
      className="typing-input"
      type="text"
      aria-label="Type the lesson text here"
      autoCapitalize="none"
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      onInput={handleInput}
    />
  );
};

export default TypingInput;

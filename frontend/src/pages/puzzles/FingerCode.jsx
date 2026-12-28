import { useState } from 'react';
import Button from 'react-bootstrap/Button';
import LetterInput from './LetterInput';
import useLetters from './useLetters';
import { fingerFor, fingerName, newCodeWord, sameFinger } from './puzzles';

/** Find a word from the fingers that type it. */
const FingerCode = ({ words, dictionary, layout, keys, settings }) => {
  const [used, setUsed] = useState([]);
  const [word, setWord] = useState(() => newCodeWord(words, []));
  const [typed, setTyped, now] = useLetters();
  const [message, setMessage] = useState('');
  const [solved, setSolved] = useState(0);
  const [isOver, setIsOver] = useState(false);

  const code = [...word].map((letter) => fingerFor(letter, layout));

  const typeLetter = (letter) => {
    const soFar = now.current;
    if (isOver || soFar.length === word.length) return;
    const finger = /[a-z]/.test(letter) ? fingerFor(letter, layout) : null;
    const wanted = code[soFar.length];
    if (!finger || !sameFinger(finger, wanted)) {
      setMessage(finger
        ? `${letter.toUpperCase()} belongs to the ${fingerName(finger)}. This one needs the ${fingerName(wanted)}.`
        : 'These words only have letters.');
      return;
    }
    const answer = soFar + letter;
    setTyped(answer);
    setMessage('');
    if (answer.length < word.length) return;
    if (answer === word || dictionary.has(answer)) {
      setSolved(solved + 1);
      setIsOver(true);
      setMessage(`Solved: ${answer}.`);
    } else {
      setMessage(`The fingers are right, but “${answer}” isn't a word we know. Delete a letter and try another.`);
    }
  };

  const deleteLetter = () => {
    if (isOver) return;
    setTyped(now.current.slice(0, -1));
    setMessage('');
  };

  const giveHint = () => {
    // The letters that are right so far, and the next one
    let right = 0;
    while (typed[right] === word[right]) right += 1;
    const hint = word.slice(0, right + 1);
    setTyped(hint);
    if (hint === word) {
      setIsOver(true);
      setMessage(`The word was ${word}.`);
    } else {
      setMessage(`It starts with ${hint}.`);
    }
  };

  const goOn = () => {
    const seen = [...used, word];
    setUsed(seen);
    setWord(newCodeWord(words, seen));
    setTyped('');
    setMessage('');
    setIsOver(false);
  };

  return (
    <>
      <p>
        Each box is a letter, and says which finger types it. Look at that finger&apos;s keys below and find the word.
        It only uses {[...keys].filter((key) => /[a-z]/.test(key)).join(' ').toUpperCase()}.
      </p>
      <LetterInput
        settings={settings}
        layout={layout}
        letters={word}
        label="Type the word here"
        onLetter={typeLetter}
        onDelete={deleteLetter}
        onEnter={isOver ? goOn : undefined}
        after={(
          <>
            <p className="puzzle-message" role="status">{message}</p>
            <div className="button-row">
              {isOver
                ? <Button onClick={goOn}>Next Word</Button>
                : <Button variant="secondary" onClick={giveHint}>Show a Letter</Button>}
              {!isOver && <Button variant="secondary" onClick={goOn}>Skip Word</Button>}
              <span>{solved} solved</span>
            </div>
          </>
        )}
      >
        <p className="visually-hidden">
          {code.map((finger, index) => `Letter ${index + 1}: ${typed[index] || fingerName(finger)}`).join('. ')}
        </p>
        <ol className="finger-code" aria-hidden="true">
          {code.map((finger, index) => (
            <li key={index} className={index === typed.length ? 'current' : ''} style={{ backgroundColor: finger.color }}>
              <strong>{(typed[index] || '').toUpperCase()}</strong>
              <span>{finger.hand}</span>
              <span>{finger.finger}</span>
            </li>
          ))}
        </ol>
      </LetterInput>
    </>
  );
};

export default FingerCode;

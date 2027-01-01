import { useState } from 'react';
import Button from 'react-bootstrap/Button';
import LetterInput from './LetterInput';
import useLetters from './useLetters';
import { fingerFor, fingerName } from '../../components/keyboard/fingers';
import { newCodeWord, sameFinger } from './puzzles';
import { typingLanguage } from '../../hooks/goal';
import { t } from '../../i18n/language';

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
        ? t('{letter} belongs to the {finger}. This one needs the {wanted}.', { letter: letter.toUpperCase(), finger: fingerName(finger), wanted: fingerName(wanted) })
        : t('These words only have letters.'));
      return;
    }
    const answer = soFar + letter;
    setTyped(answer);
    setMessage('');
    if (answer.length < word.length) return;
    if (answer === word || dictionary.has(answer)) {
      setSolved(solved + 1);
      setIsOver(true);
      setMessage(t('Solved: {answer}.', { answer }));
    } else {
      setMessage(t("The fingers are right, but “{answer}” isn't a word we know. Delete a letter and try another.", { answer }));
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
      setMessage(t('The word was {word}.', { word }));
    } else {
      setMessage(t('It starts with {hint}.', { hint }));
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
        {t("Each box is a letter, and says which finger types it. Look at that finger's keys below and find the word. It only uses {letters}.", { letters: [...keys].filter((key) => /[a-z]/.test(key)).join(' ').toUpperCase() })}
        {typingLanguage(settings) === 'fr' && ` ${t("Accents don't count.")}`}
      </p>
      <LetterInput
        settings={settings}
        layout={layout}
        letters={word}
        label={t('Type the word here')}
        onLetter={typeLetter}
        onDelete={deleteLetter}
        onEnter={isOver ? goOn : undefined}
        after={(
          <>
            <p className="puzzle-message" role="status">{message}</p>
            <div className="button-row">
              {isOver
                ? <Button onClick={goOn}>{t('Next Word')}</Button>
                : <Button variant="secondary" onClick={giveHint}>{t('Show a Letter')}</Button>}
              {!isOver && <Button variant="secondary" onClick={goOn}>{t('Skip Word')}</Button>}
              <span>{t('{solved} solved', { solved })}</span>
            </div>
          </>
        )}
      >
        <p className="visually-hidden">
          {code.map((finger, index) => t('Letter {number}: {letter}', { number: index + 1, letter: typed[index] || fingerName(finger) })).join('. ')}
        </p>
        <ol className="finger-code" aria-hidden="true">
          {code.map((finger, index) => (
            <li key={index} className={index === typed.length ? 'current' : ''} style={{ backgroundColor: finger.color }}>
              <strong>{(typed[index] || '').toUpperCase()}</strong>
              <span>{t(finger.hand)}</span>
              <span>{t(finger.finger)}</span>
            </li>
          ))}
        </ol>
      </LetterInput>
    </>
  );
};

export default FingerCode;

import { useState } from 'react';
import Button from 'react-bootstrap/Button';
import LetterInput from './LetterInput';
import useLetters from './useLetters';
import { fingerFor } from '../../components/keyboard/fingers';
import { newHunt } from './puzzles';
import { typingLanguage } from '../../hooks/goal';
import { t } from '../../i18n/language';

/** Find words made of a few letters. */
const WordHunt = ({ words, dictionary, layout, settings }) => {
  const [hunt, setHunt] = useState(() => newHunt(words));
  const [typed, setTyped, now] = useLetters();
  const [found, setFound] = useState([]);
  const [message, setMessage] = useState('');
  const [isOver, setIsOver] = useState(false);

  const { letters, answers, goal } = hunt;

  const typeLetter = (letter) => {
    if (isOver) return;
    if (!letters.includes(letter)) {
      setMessage(t("{letter} isn't one of the letters.", { letter: letter.toUpperCase() }));
    } else if (now.current.length < 15) {
      setTyped(now.current + letter);
      setMessage('');
    }
  };

  const check = () => {
    if (isOver || !typed) return;
    setTyped('');
    if (typed.length < 3) setMessage(t('Words need at least three letters.'));
    else if (found.includes(typed)) setMessage(t('You already found “{typed}”.', { typed }));
    else if (!dictionary.has(typed) && !answers.includes(typed)) setMessage(t("“{typed}” isn't a word we know.", { typed }));
    else {
      setFound([...found, typed]);
      setMessage(found.length + 1 === goal ? t('“{typed}”. You reached {goal} words. Go on, or take new letters.', { typed, goal }) : t('“{typed}” counts.', { typed }));
    }
  };

  const startOver = () => {
    setHunt(newHunt(words));
    setTyped('');
    setFound([]);
    setMessage('');
    setIsOver(false);
  };

  const missing = answers.filter((word) => !found.includes(word));

  return (
    <>
      <p>
        {t('Find {goal} words with these letters. Each word needs at least three letters, and you can use a letter more than once. Press Enter after each word.', { goal })}
        {typingLanguage(settings) === 'fr' && ` ${t("Accents don't count.")}`}
      </p>
      <LetterInput
        settings={settings}
        layout={layout}
        letters={letters.join('')}
        label={t('Type a word here, then press Enter')}
        onLetter={typeLetter}
        onDelete={() => setTyped(now.current.slice(0, -1))}
        onEnter={isOver ? startOver : check}
        after={(
          <>
            <p className="puzzle-message" role="status">{message}</p>
            <div className="button-row">
              {!isOver && <Button onClick={check} disabled={!typed}>{t('Check Word')}</Button>}
              {!isOver && <Button variant="secondary" onClick={() => { setIsOver(true); setTyped(''); setMessage(''); }}>{t('Show More Words')}</Button>}
              <Button variant={isOver ? 'primary' : 'secondary'} onClick={startOver}>{t('New Letters')}</Button>
              <span>{t('{count} of {goal} found', { count: found.length, goal })}</span>
            </div>
            {found.length > 0 && <p className="found-words"><strong>{t('Found:')}</strong> {found.join(', ')}</p>}
            {isOver && missing.length > 0 && (
              <p className="found-words"><strong>{t('Also possible:')}</strong> {missing.slice(0, 20).join(', ')}</p>
            )}
          </>
        )}
      >
        <p className="visually-hidden">{t('Letters: {letters}. Typed: {typed}.', { letters: letters.join(' ').toUpperCase(), typed: typed || t('nothing yet') })}</p>
        <ul className="hunt-letters" aria-hidden="true">
          {letters.map((letter) => (
            <li key={letter} style={{ backgroundColor: fingerFor(letter, layout).color }}>{letter.toUpperCase()}</li>
          ))}
        </ul>
        <p className="hunt-word" aria-hidden="true">{typed}</p>
      </LetterInput>
    </>
  );
};

export default WordHunt;

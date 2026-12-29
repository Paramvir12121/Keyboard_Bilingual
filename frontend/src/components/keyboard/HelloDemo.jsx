import { useEffect, useRef, useState } from 'react';
import Button from 'react-bootstrap/Button';
import SingleKeyboard from './SingleKeyboard';
import { COMPACT } from './keyboardShape';
import { keyAt, keyFor, labelOf, layoutName } from './keyboardLayouts';
import { getLanguage, t } from '../../i18n/language';

const ENGLISH = { word: 'hello', turns: ['colemak', 'dvorak', 'workman', 'colemakdh'], own: () => 'qwerty' };
const FRENCH = {
  word: 'salut',
  turns: ['bepo', 'dvorak', 'colemak', 'workman'],
  own: () => (navigator.language === 'fr-CA' ? 'canada' : 'azerty'), // what most of them have
};

/**
 * A first word in another layout, typed on the visitor's own keyboard or by tapping the keys. It goes
 * by the place of the key that was pressed, so it works whatever layout the visitor's computer uses.
 */
const HelloDemo = () => {
  const { word, turns, own: ownOf } = getLanguage() === 'fr' ? FRENCH : ENGLISH;
  const own = ownOf();
  const [turn, setTurn] = useState(0);
  const [count, setCount] = useState(0); // letters typed so far
  const [pressed, setPressed] = useState(null);
  const [wrongKey, setWrongKey] = useState(null);

  const layout = turns[turn];
  const name = layoutName(layout);
  const nextTurn = (turn + 1) % turns.length;
  const next = word[count];
  const isDone = !next;

  const pressKey = (keyId) => {
    if (isDone || !labelOf(keyId, layout)?.trim()) return;
    const isRight = keyId === keyFor(next, layout);
    setPressed((before) => ({ keyId, count: (before?.count || 0) + 1 }));
    setWrongKey(isRight ? null : keyId);
    if (isRight) setCount(count + 1);
  };

  // One listener that always calls the newest version, so that no fast press is lost
  const latest = useRef(pressKey);
  latest.current = pressKey;
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.ctrlKey || event.altKey || event.metaKey || event.repeat) return;
      if (event.target.closest?.('input, textarea, select')) return;
      const keyId = keyAt(event.code);
      if (COMPACT.keys.some(({ id }) => id === keyId)) latest.current(keyId);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const startNext = () => {
    setTurn(nextTurn);
    setCount(0);
    setPressed(null);
    setWrongKey(null);
  };

  const letter = next?.toUpperCase();
  const keyName = next && labelOf(keyFor(next, layout), own);
  const place = letter === keyName ? t('{letter} stays where it is.', { letter }) : t('{letter} is on your {keyName} key.', { letter, keyName });
  let message = count ? place : `${place} ${t('Press it, or tap it here.')}`;
  if (count && word[count - 1] === next) message = t('Now {letter} once more.', { letter });
  if (wrongKey) message = `${t('That key types {letter}.', { letter: labelOf(wrongKey, layout) })} ${place}`;
  if (isDone) message = t("That was {name}, and your keyboard hasn't changed.", { name });

  return (
    <section className="hello-demo" aria-labelledby="hello-title">
      <h2 id="hello-title">{t('Say Hello in {name}', { name })}</h2>
      <div className="hello-top">
        <p className={`hello-word ${isDone ? 'done' : ''}`} key={layout}>
          <span className="visually-hidden">{word}</span>
          {[...word].map((character, i) => (
            <span
              key={i}
              aria-hidden="true"
              className={`${i < count ? 'typed' : ''} ${i === count ? 'current' : ''}`}
              style={{ animationDelay: `${i * 60}ms` }}
            >
              {character}
            </span>
          ))}
        </p>
        <Button variant="secondary" onClick={startNext}>{t('Try {name}', { name: layoutName(turns[nextTurn]) })}</Button>
      </div>
      <SingleKeyboard
        compact
        userKeyboardLayout={own}
        userLearningLayout={layout}
        next={next}
        pressed={pressed}
        isWrong={!!wrongKey}
        onKey={pressKey}
      />
      <p className="hello-message" role={pressed ? 'status' : undefined}>{message}</p>
    </section>
  );
};

export default HelloDemo;

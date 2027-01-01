import { useEffect, useRef, useState } from 'react';
import Button from 'react-bootstrap/Button';
import { keyFor, layoutName } from './keyboardLayouts';
import { COMPACT, FULL } from './keyboardShape';
import { prefersReducedMotion } from '../../utils/motion';
import { getLanguage, t } from '../../i18n/language';

const HOME_KEY = 'keyA';
const demo = (keys, characters, sentence, layouts) => ({
  keys,
  characters: [...characters],
  sentence,
  letters: [...sentence.toLowerCase().replaceAll(' ', '')],
  layouts,
  homeRow: keys.find(({ id }) => id === HOME_KEY).y,
});

const ENGLISH = demo(
  COMPACT.keys.filter((key) => key.finger), // without Space, which never moves
  "abcdefghijklmnopqrstuvwxyz;,.'/",
  'You can learn a new layout and keep the old one',
  ['qwerty', 'colemak', 'colemakdh', 'dvorak', 'workman'],
);

const FRENCH = demo(
  FULL.keys.filter((key) => key.finger && key.y > FULL.keys[0].y && key.id !== 'keyBackslash'), // BÉPO has letters on more keys
  "abcdefghijklmnopqrstuvwxyzéèàù;,.'",
  'Vous pouvez apprendre un autre clavier et garder le premier',
  ['azerty', 'bepo', 'qwerty', 'colemak', 'colemakdh', 'dvorak', 'workman'],
);

/**
 * Shows what a layout is: the same keys, with the letters travelling to other places. It changes
 * once by itself when it is first seen, to show that it can. After that, only the buttons do it.
 */
const LayoutDemo = () => {
  const { keys, characters, sentence, letters, layouts, homeRow } = getLanguage() === 'fr' ? FRENCH : ENGLISH;
  const [first, second] = layouts;
  const [layout, setLayout] = useState(first);
  const [touched, setTouched] = useState(false);
  const figureRef = useRef(null);

  useEffect(() => {
    if (touched || prefersReducedMotion()) return undefined;
    let timer;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      timer = setTimeout(() => setLayout(second), 700); // long enough to recognize the first one
    }, { threshold: 0.8 });
    observer.observe(figureRef.current);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- second never changes
  }, [touched]);

  const choose = (code) => {
    setTouched(true);
    setLayout(code);
  };

  const placeOf = (character, code) => keys.find((key) => key.id === keyFor(character, code));
  const count = letters.filter((letter) => placeOf(letter, layout)?.y === homeRow).length;
  const row = keys.filter(({ y }) => y === homeRow)
    .map(({ id }) => characters.find((character) => keyFor(character, layout) === id)?.toUpperCase())
    .filter(Boolean).join(' ');
  const left = Math.min(...keys.map(({ x }) => x));
  const right = Math.max(...keys.map(({ x, width }) => x + width));
  const top = keys[0].y;

  return (
    <figure className="layout-demo" ref={figureRef}>
      <div className="layout-demo-buttons" role="group" aria-label={t('Layout to show')}>
        {layouts.map((code) => (
          <Button key={code} className="toggle-button" active={code === layout} aria-pressed={code === layout} onClick={() => choose(code)}>
            {layoutName(code)}
          </Button>
        ))}
      </div>
      <svg
        className="keyboard compact"
        viewBox={`${left - 2} ${top - 2} ${right - left + 4} ${keys.at(-1).y + keys.at(-1).height - top + 4}`}
        role="img"
        aria-label={t('The letters of a {layout} keyboard. Middle row: {row}.', { layout: layoutName(layout), row })}
      >
        {keys.map(({ id, x, y, width, height }) => (
          <rect key={id} x={x} y={y} width={width} height={height} className={`demo-key ${y === homeRow ? 'home-row' : ''}`} />
        ))}
        {characters.map((character) => {
          const place = placeOf(character, layout);
          // Some characters are elsewhere on some layouts, and fade out where they were
          const { x, y } = place || ['qwerty', 'dvorak', 'bepo', 'azerty'].map((code) => placeOf(character, code)).find(Boolean);
          const hasMoved = keyFor(character, layout) !== keyFor(character, first);
          return (
            <text
              key={character}
              className={`demo-letter ${hasMoved ? 'moved' : ''} ${place ? '' : 'elsewhere'}`}
              // One after the other from left to right, so that they don't all meet in the middle
              style={{ transform: `translate(${x + 25}px, ${y + 33}px)`, transitionDelay: `${Math.round(x / 3)}ms` }}
            >
              {character.toUpperCase()}
            </text>
          );
        })}
      </svg>
      <figcaption role={touched ? 'status' : undefined}>
        {t('“{sentence}” has {total} letters. With {layout}, {count} of them are on the middle row, where your fingers rest.', {
          sentence, total: letters.length, layout: layoutName(layout), count,
        })}{' '}
        {layout === first ? t('Choose a layout to see the letters move.') : t('The colored letters have moved.')}
      </figcaption>
    </figure>
  );
};

export default LayoutDemo;

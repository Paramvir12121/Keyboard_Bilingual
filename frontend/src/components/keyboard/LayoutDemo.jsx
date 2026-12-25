import { useEffect, useRef, useState } from 'react';
import Button from 'react-bootstrap/Button';
import { LAYOUTS, keyFor, layoutName } from './keyboardLayouts';
import { COMPACT } from './keyboardShape';
import { prefersReducedMotion } from '../../utils/motion';

const KEYS = COMPACT.keys.filter((key) => key.finger); // without Space, which never moves
const HOME_ROW = KEYS[10].y;
const HEIGHT = KEYS.at(-1).y + KEYS.at(-1).height;
const CHARACTERS = [..."abcdefghijklmnopqrstuvwxyz;,.'/"];
const SENTENCE = 'You can learn a new layout and keep the old one';
const LETTERS = [...SENTENCE.toLowerCase().replaceAll(' ', '')];

const placeOf = (character, layout) => KEYS.find((key) => key.id === keyFor(character, layout));
const isOnHomeRow = (character, layout) => placeOf(character, layout)?.y === HOME_ROW;

/**
 * Shows what a layout is: the same keys, with the letters travelling to other places. It changes
 * once by itself when it is first seen, to show that it can. After that, only the buttons do it.
 */
const LayoutDemo = () => {
  const [layout, setLayout] = useState('qwerty');
  const [touched, setTouched] = useState(false);
  const figureRef = useRef(null);

  useEffect(() => {
    if (touched || prefersReducedMotion()) return undefined;
    let timer;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      timer = setTimeout(() => setLayout('colemak'), 700); // long enough to recognize QWERTY first
    }, { threshold: 0.8 });
    observer.observe(figureRef.current);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [touched]);

  const choose = (code) => {
    setTouched(true);
    setLayout(code);
  };

  const onHomeRow = LETTERS.filter((letter) => isOnHomeRow(letter, layout)).length;

  return (
    <figure className="layout-demo" ref={figureRef}>
      <div className="layout-demo-buttons" role="group" aria-label="Layout to show">
        {LAYOUTS.map(({ code, name }) => (
          <Button key={code} className="toggle-button" active={code === layout} aria-pressed={code === layout} onClick={() => choose(code)}>
            {name}
          </Button>
        ))}
      </div>
      <svg
        className="keyboard compact"
        viewBox={`-2 -2 ${COMPACT.width + 4} ${HEIGHT + 4}`}
        role="img"
        aria-label={`The letters of a ${layoutName(layout)} keyboard. ${describeHomeRow(layout)}`}
      >
        {KEYS.map(({ id, x, y, width, height }) => (
          <rect key={id} x={x} y={y} width={width} height={height} className={`demo-key ${y === HOME_ROW ? 'home-row' : ''}`} />
        ))}
        {CHARACTERS.map((character) => {
          const place = placeOf(character, layout);
          // Two of the characters are elsewhere on some layouts, and fade out where they were
          const { x, y } = place || placeOf(character, 'qwerty') || placeOf(character, 'dvorak');
          const hasMoved = keyFor(character, layout) !== keyFor(character, 'qwerty');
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
        &ldquo;{SENTENCE}&rdquo; has {LETTERS.length} letters. With {layoutName(layout)}, {onHomeRow} of them are on the
        middle row, where your fingers rest.{' '}
        {layout === 'qwerty' ? 'Choose a layout to see the letters move.' : 'The colored letters have moved.'}
      </figcaption>
    </figure>
  );
};

const describeHomeRow = (layout) =>
  `Middle row: ${KEYS.filter((key) => key.y === HOME_ROW)
    .map((key) => CHARACTERS.find((character) => keyFor(character, layout) === key.id)?.toUpperCase())
    .filter(Boolean)
    .join(' ')}.`;

export default LayoutDemo;

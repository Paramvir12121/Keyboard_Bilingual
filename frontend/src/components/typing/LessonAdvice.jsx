import { useEffect, useMemo, useRef } from 'react';
import Button from 'react-bootstrap/Button';
import Hands from '../hands/Hands';
import { layoutName } from '../keyboard/keyboardLayouts';
import { SIDES, adviceBefore, placesOf } from './lessonAdvice';
import { rich, t } from '../../i18n/language';

const Keys = ({ keys }) => <span className="advice-keys">{keys.map((key) => <kbd key={key}>{key}</kbd>)}</span>;
const withKeys = (text, keys = []) => rich(text, { keys: <Keys keys={keys} /> });

const HANDS = { left: 'Left hand', right: 'Right hand' };
const FINGER_NAMES = { pinky: 'little finger', ring: 'ring finger', middle: 'middle finger', index: 'index finger' };

/** Before someone's first lesson with new keys. */
export const AdviceCard = ({ lesson, layout, own, onTry, onSkip }) => {
  const advice = useMemo(() => adviceBefore(lesson, layout, lesson.new_keys), [lesson, layout]);
  const { ownKeys, row, bumps } = placesOf(advice.keys, layout, own);
  const button = useRef(null);
  useEffect(() => { button.current?.focus({ preventScroll: true }); }, []);

  return (
    <section className="advice-card" aria-labelledby="advice-title">
      <h2 id="advice-title">{t('Before You Start')}</h2>
      <Hands fingers={advice.fingers} />
      <dl>
        <dt>{t('Fingers')}</dt>
        <dd>
          {SIDES.filter((side) => Object.keys(advice.fingers[side]).length).map((side) => (
            <p key={side}>
              {t(HANDS[side])}
              <span className="advice-fingers">
                {Object.entries(advice.fingers[side]).map(([finger, { rows }]) => (
                  <span key={finger}>{t(FINGER_NAMES[finger])} <Keys keys={rows.flat()} /></span>
                ))}
              </span>
            </p>
          ))}
        </dd>
        <dt>{t('Where')}</dt>
        <dd>
          {row && <p>{t(row)}</p>}
          {ownKeys.length > 0 && <p>{rich('On your {own} keyboard: {keys}', { own: layoutName(own), keys: <Keys keys={ownKeys} /> })}</p>}
          {bumps.length > 0 && <p>{withKeys('Most keyboards have a small bump here for your index finger: {keys}', bumps)}</p>}
          {!row && !ownKeys.length && !bumps.length && <p>{t('On several rows, as the hands show.')}</p>}
        </dd>
        <dt>{t('Remember')}</dt>
        <dd><p>{withKeys(advice.tip, advice.tipKeys)}</p></dd>
      </dl>
      <div className="advice-buttons">
        <Button ref={button} onClick={onTry}>{t('Try the New Keys')}</Button>
        <Button variant="secondary" onClick={onSkip}>{t('Skip to the Lesson')}</Button>
      </div>
    </section>
  );
};

/** Above the text of every other lesson, until the first key. */
export const AdviceStrip = ({ lesson, layout, isOpen, onHide }) => {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the ID says whether it is another lesson
  const advice = useMemo(() => adviceBefore(lesson, layout), [lesson.id, layout]);
  return (
    <div className={`advice-fold ${isOpen ? '' : 'closed'}`}>
      <section className="advice-strip" aria-label={t('Before You Start')}>
        <Hands fingers={advice.fingers} label={advice.spoken} />
        <div>
          <p className="advice-title">{withKeys(advice.title, advice.titleKeys)}</p>
          <p>{withKeys(advice.tip, advice.tipKeys)}</p>
        </div>
        <Button variant="secondary" onClick={onHide}>{t('Hide')}</Button>
      </section>
    </div>
  );
};

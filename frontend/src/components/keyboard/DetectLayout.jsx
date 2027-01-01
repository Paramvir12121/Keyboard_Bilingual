import { useEffect, useState } from 'react';
import Button from 'react-bootstrap/Button';
import { closestLayout, layoutFromKeys, layoutName } from './keyboardLayouts';
import { t } from '../../i18n/language';

const KEYS = 5; // the left hand's keys on the middle row are different on every layout but the kinds of QWERTY

/**
 * What the keys mean so far: { found }, or { question } if it takes another one. On Canadian keyboards, the
 * key next to the right Shift types É. The two kinds differ on the second key after L.
 */
const next = (keys) => {
  const found = layoutFromKeys(keys.slice(0, KEYS).join(''));
  if (found?.layout !== 'qwerty') return { found };
  const [slash, quote] = keys.slice(KEYS);
  if (!slash) return { question: 'Now press the key left of the right Shift key.' };
  if (slash !== 'é') return { found };
  if (!quote) return { question: 'Now press the second key to the right of L.' };
  return { found: { layout: quote === 'è' ? 'canadamulti' : 'canada', isExact: true } };
};

/** What the browser says about each key: only Chrome, Edge and the like do, and only on computers. */
export const askBrowser = async () => {
  try {
    const map = await navigator.keyboard.getLayoutMap();
    return closestLayout(Object.fromEntries(map));
  } catch {
    return null;
  }
};

/**
 * Finds out what the keyboard types, by asking the browser or else from the first keys of the middle
 * row. Browsers name the first layout in the computer's list, even if another one is in use: so typing
 * is also offered after that. `startsTyping` is for when the browser was asked before.
 */
const DetectLayout = ({ current, onDetect, startsTyping = false }) => {
  const [typed, setTyped] = useState(startsTyping ? [] : null); // the keys, while the user presses them
  const [message, setMessage] = useState('');

  const show = (found) => {
    if (!found) {
      setMessage(t("We couldn't tell. Is your computer set to another alphabet? Please choose from the list."));
      return;
    }
    const name = layoutName(found.layout);
    const isSame = found.layout === current;
    const text = isSame ? 'Your keyboard types {name}, as chosen.' : 'Your keyboard types {name}.';
    setMessage(t(found.isExact ? text : '{name} is the closest to your keyboard.', { name }));
    if (!isSame) onDetect(found.layout);
  };

  const startTyping = () => {
    setMessage('');
    setTyped([]);
  };

  const detect = async () => {
    const found = await askBrowser();
    if (found) show(found);
    else startTyping();
  };

  useEffect(() => {
    if (typed === null) return undefined;
    const handleKey = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || event.key === 'Tab') return;
      if (event.key === 'Escape') {
        event.stopPropagation(); // the setup can be in a dialog, which would close
        setTyped(null);
      }
      const isDead = event.key === 'Dead'; // an accent that waits for its letter
      if ((event.key.length !== 1 && !isDead) || event.key === ' ') return;
      event.preventDefault();
      const keys = [...typed, isDead ? 'Dead' : event.key.toLowerCase()];
      const step = keys.length < KEYS ? { question: true } : next(keys);
      if (step.question) {
        setTyped(keys);
        return;
      }
      setTyped(null);
      show(step.found);
    };
    window.addEventListener('keydown', handleKey, true); // before the dialog gets it
    return () => window.removeEventListener('keydown', handleKey, true);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- show is new for every render, but does the same
  }, [typed]);

  return (
    <div className="detect-layout">
      <div className="button-row">
        <Button variant="secondary" onClick={typed === null ? detect : () => setTyped(null)}>
          {typed === null ? t('Detect My Keyboard') : t('Cancel')}
        </Button>
        {message && <Button variant="secondary" onClick={startTyping}>{t('Check by Typing')}</Button>}
      </div>
      <p role="status">
        {typed === null && message}
        {typed?.length < KEYS && t('Press the five keys to the right of Caps Lock, one after the other from left to right. {count} of {total} pressed.', { count: typed.length, total: KEYS })}
        {typed?.length >= KEYS && t(next(typed).question)}
      </p>
    </div>
  );
};

export default DetectLayout;

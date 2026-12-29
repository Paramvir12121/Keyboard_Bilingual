import { useEffect, useState } from 'react';
import Button from 'react-bootstrap/Button';
import { closestLayout, layoutFromKeys, layoutName } from './keyboardLayouts';

const KEYS = 5; // the left hand's keys on the middle row are different on every layout

/** What the browser says about each key: only Chrome, Edge and the like do, and only on computers. */
const askBrowser = async () => {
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
 * is also offered after that.
 */
const DetectLayout = ({ current, onDetect }) => {
  const [typed, setTyped] = useState(null); // while the user presses the keys
  const [message, setMessage] = useState('');

  const show = (found) => {
    if (!found) {
      setMessage("We couldn't tell. Is your computer set to another alphabet? Please choose from the list.");
      return;
    }
    const name = layoutName(found.layout);
    const isSame = found.layout === current;
    setMessage(found.isExact
      ? `Your keyboard types ${name}${isSame ? ', as chosen' : ''}.`
      : `${name} is the closest to your keyboard.`);
    if (!isSame) onDetect(found.layout);
  };

  const startTyping = () => {
    setMessage('');
    setTyped('');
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
      if (event.key.length !== 1 || event.key === ' ') return;
      event.preventDefault();
      const keys = typed + event.key.toLowerCase();
      if (keys.length < KEYS) {
        setTyped(keys);
        return;
      }
      setTyped(null);
      show(layoutFromKeys(keys));
    };
    window.addEventListener('keydown', handleKey, true); // before the dialog gets it
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [typed]);

  return (
    <div className="detect-layout">
      <div className="button-row">
        <Button variant="secondary" onClick={typed === null ? detect : () => setTyped(null)}>
          {typed === null ? 'Detect My Keyboard' : 'Cancel'}
        </Button>
        {message && <Button variant="secondary" onClick={startTyping}>Check by Typing</Button>}
      </div>
      <p role="status">
        {typed === null ? message : (
          `Press the five keys to the right of Caps Lock, one after the other from left to right. ${typed.length} of ${KEYS} pressed.`
        )}
      </p>
    </div>
  );
};

export default DetectLayout;

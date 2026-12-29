import { useEffect, useState } from 'react';

const EVENTS = ['keydown', 'keyup', 'mousedown'];

/** Whether Caps Lock is on. Browsers only tell with a key or a click, so it is false until the first one. */
const useCapsLock = () => {
  const [isOn, setIsOn] = useState(false);

  useEffect(() => {
    // Some computers tell the new state when Caps Lock goes down, others when it comes up again
    const check = (event) => event.getModifierState && setIsOn(event.getModifierState('CapsLock'));
    EVENTS.forEach((name) => window.addEventListener(name, check, true));
    return () => EVENTS.forEach((name) => window.removeEventListener(name, check, true));
  }, []);

  return isOn;
};

export default useCapsLock;

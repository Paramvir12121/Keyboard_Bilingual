import { useEffect, useRef } from 'react';
import { keyAt } from '../keyboard/keyboardLayouts';

// Caps Lock is ignored, so it can't make a whole lesson come out wrong
const typedCharacter = ({ key, shiftKey }) =>
  /^[a-z]$/i.test(key) ? (shiftKey ? key.toUpperCase() : key.toLowerCase()) : key;

const isButton = (target) => Boolean(target.closest?.('button, a, [role="button"]'));

/**
 * Listens to the keyboard for the whole page. `onType` gets each character and how it was pressed,
 * { code, shift, afterDead }, and returns whether it could be used. A dead key waits for the next letter
 * to put an accent on it, like ' on US International. We don't wait, and `afterDead` marks that next key.
 * `started` is false while Space can still press a button that has the focus.
 * `onDelete`, `onEnter` and `onEscape` are optional. With `onlyInField`, only what is typed in the text counts.
 */
const useTypedKeys = ({ active, started, onType, onDelete, onEnter, onEscape, onlyInField }) => {
  const wasDead = useRef(false);

  useEffect(() => {
    if (!active) return undefined;

    const handleKeyDown = (event) => {
      const { key, code, shiftKey, target } = event;
      const isField = target.matches?.('.typing-input');
      if (isField) target.dataset.done = false;
      if (event.ctrlKey || event.metaKey || event.altKey) return; // AltGr too, which uses the text field
      const hasPlace = Boolean(keyAt(code));
      if (event.isComposing && !hasPlace) return; // a phone, which uses the text field
      if (onlyInField && !target.closest?.('.typing-input')) return;
      if (target.closest?.('input:not(.typing-input), textarea, select, [role="dialog"], [role="menu"]')) return;
      const special = { Backspace: onDelete, Enter: isButton(target) ? null : onEnter, Escape: onEscape }[key];
      if (special) {
        event.preventDefault();
        special();
        return;
      }
      // Shift, or a phone keyboard. Dead keys and the keyboards of some languages only tell the place.
      if (key.length !== 1 && !hasPlace) return;
      const press = { code, shift: shiftKey, afterDead: wasDead.current };
      // Space can come twice: to finish the ' and for the text
      wasDead.current = key === 'Dead' || (wasDead.current && code === 'Space');
      if (key === ' ' && !started && isButton(target)) return;
      // preventDefault: otherwise Space scrolls the page, and ' and / open Firefox's search
      const isUsed = event.repeat || onType(typedCharacter(event), press);
      if (isUsed) event.preventDefault();
      // Dead keys write into the text field all the same. TypingInput then knows that they are done.
      if (isField) target.dataset.done = isUsed;
      // A button clicked before is done with: from now on, Enter and Space belong to the text
      if (isButton(target)) target.blur();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [active, started, onType, onDelete, onEnter, onEscape, onlyInField]);
};

export default useTypedKeys;

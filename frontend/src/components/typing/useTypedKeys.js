import { useEffect } from 'react';

// Caps Lock is ignored, so it can't make a whole lesson come out wrong
const typedCharacter = ({ key, shiftKey }) =>
  /^[a-z]$/i.test(key) ? (shiftKey ? key.toUpperCase() : key.toLowerCase()) : key;

const isButton = (target) => Boolean(target.closest?.('button, a, [role="button"]'));

/**
 * Listens to the keyboard for the whole page. `onType` gets each character and returns whether it
 * could be used. `started` is false while Space can still press a button that has the focus.
 * `onDelete` and `onEnter` are optional. With `onlyInField`, only what is typed in the text counts.
 */
const useTypedKeys = ({ active, started, onType, onDelete, onEnter, onlyInField }) => {
  useEffect(() => {
    if (!active) return undefined;

    const handleKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      const { key, target } = event;
      if (onlyInField && !target.closest?.('.typing-input')) return;
      if (target.closest?.('input:not(.typing-input), textarea, select, [role="dialog"], [role="menu"]')) return;
      const special = { Backspace: onDelete, Enter: isButton(target) ? null : onEnter }[key];
      if (special) {
        event.preventDefault();
        special();
        return;
      }
      if (key.length !== 1) return; // Shift, or a phone keyboard, which uses the text field
      if (key === ' ' && !started && isButton(target)) return;
      // preventDefault: otherwise Space scrolls the page, and ' and / open Firefox's search
      if (event.repeat || onType(typedCharacter(event))) event.preventDefault();
      // A button clicked before is done with: from now on, Enter and Space belong to the text
      if (isButton(target)) target.blur();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [active, started, onType, onDelete, onEnter, onlyInField]);
};

export default useTypedKeys;

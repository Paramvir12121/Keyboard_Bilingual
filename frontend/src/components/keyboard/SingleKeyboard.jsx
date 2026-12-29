import React from 'react';
import useMediaQuery from '../../hooks/useMediaQuery';
import { keyFor, labelOf, layoutName, needsShift } from './keyboardLayouts';
import { COMPACT, FULL, LEFT_HAND, fitsCompact } from './keyboardShape';

const EDGE = 2; // half of the thickest outline would be cut off otherwise

// Large print: the layout being learned. Small print: the user's own keyboard.
// `text` is what will be typed on it: it decides whether a small screen can leave keys out.
// `next` is the character to type next: its key gets an outline, and so does Shift if it needs it.
// `compact` always leaves out the keys that lessons don't use. `onKey` makes the keys respond to a tap.
// `missedKeys` ({ e: 3 }) colours the keys by how often they were missed, most often = darkest.
const SingleKeyboard = ({ pressed, isWrong, userKeyboardLayout, userLearningLayout, text = '', next, missedKeys, compact, onKey }) => {
    const isNarrow = useMediaQuery('(max-width: 575.98px)');
    const usedKeys = [...new Set(text)].map((character) => keyFor(character, userLearningLayout));
    const isCompact = compact || (isNarrow && fitsCompact(usedKeys));
    const { keys, width, height } = isCompact ? COMPACT : FULL;

    const misses = {};
    Object.entries(missedKeys || {}).forEach(([character, count]) => {
        const keyId = keyFor(character, userLearningLayout);
        if (keyId) misses[keyId] = (misses[keyId] || 0) + count;
    });
    const mostMisses = Math.max(1, ...Object.values(misses));

    // Shift is pressed with the other hand
    const nextKey = next && keys.find(({ id }) => id === keyFor(next, userLearningLayout));
    const nextKeys = nextKey ? [nextKey.id] : [];
    if (nextKey && needsShift(next)) nextKeys.push(LEFT_HAND.has(nextKey.id) ? 'keyShiftRight' : 'keyShiftLeft');

    const colorOf = ({ id, finger }) => {
        if (!missedKeys) return finger ? `var(--finger-${finger})` : 'var(--finger-thumb)';
        return misses[id] ? `rgba(198, 46, 46, ${0.25 + 0.65 * (misses[id] / mostMisses)})` : 'transparent';
    };

    const name = layoutName(userLearningLayout);
    const description = missedKeys
        ? `${name} keyboard with the keys you missed marked in red. They are also listed above.`
        : `${name} keyboard. Each finger's keys have their own color.`;

    return (
        <svg
            className={`keyboard ${isCompact ? 'compact' : ''}`}
            viewBox={`${-EDGE} ${-EDGE} ${width + 2 * EDGE} ${height + 2 * EDGE}`}
            role="img"
            aria-label={description}
        >
            {keys.map((key) => {
                const isPressed = pressed?.keyId === key.id;
                const middle = key.x + key.width / 2;
                return (
                    <g key={key.id} onClick={onKey && (() => onKey(key.id))}>
                        <rect
                            key={isPressed ? pressed.count : 0} // a new element for each press restarts the highlight
                            x={key.x} y={key.y} width={key.width} height={key.height}
                            style={{ fill: colorOf(key) }}
                            className={`key ${isPressed ? 'key-pressed' : ''} ${isWrong ? 'wrong' : ''} ${nextKeys.includes(key.id) ? 'key-next' : ''}`}
                        />
                        <text x={middle} y={key.y + (key.name || userKeyboardLayout === userLearningLayout ? 31 : 25)} className="key-text">{key.name || labelOf(key.id, userLearningLayout)}</text>
                        {!key.name && userKeyboardLayout !== userLearningLayout && <text x={middle} y={key.y + 42} className="key-subtext">{labelOf(key.id, userKeyboardLayout)}</text>}
                    </g>
                );
            })}
        </svg>
    );
};

export default SingleKeyboard;

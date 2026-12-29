import React from 'react';
import useMediaQuery from '../../hooks/useMediaQuery';
import { hasExtraKey, keyFor, labelOf, layoutName, plainLabelOf, strokesFor, upperLabelOf } from './keyboardLayouts';
import { COMPACT, COMPACT_EUROPEAN, FULL, FULL_EUROPEAN, LEFT_HAND, fitsCompact } from './keyboardShape';
import { t } from '../../i18n/language';

const EDGE = 2; // half of the thickest outline would be cut off otherwise

// Large print: the layout being learned. Small print: the user's own keyboard.
// `text` is what will be typed on it: it decides whether a small screen can leave keys out.
// `next` is the character to type next: its key gets an outline, and so does Shift if it needs it. If it
// takes two keys, they get the numbers 1 and 2. `accentTyped` says that the first one is done.
// `capsLock` is true or false where someone types: the letters are then capitals only while it is on.
// `compact` always leaves out the keys that lessons don't use. `onKey` makes the keys respond to a tap.
// `missedKeys` ({ e: 3 }) colours the keys by how often they were missed, most often = darkest.
const SingleKeyboard = ({ pressed, isWrong, userKeyboardLayout, userLearningLayout, text = '', next, accentTyped, capsLock, missedKeys, compact, onKey }) => {
    const isNarrow = useMediaQuery('(max-width: 575.98px)');
    const usedKeys = [...new Set(text)].map((character) => keyFor(character, userLearningLayout));
    const isCompact = compact || (isNarrow && fitsCompact(usedKeys));
    const isEuropean = hasExtraKey(userLearningLayout);
    const full = isEuropean ? FULL_EUROPEAN : FULL;
    const { keys, width, height } = isCompact ? COMPACT : isNarrow && isEuropean ? COMPACT_EUROPEAN : full;
    const isSmall = isCompact || (isNarrow && isEuropean);

    const misses = {};
    Object.entries(missedKeys || {}).forEach(([character, count]) => {
        const keyId = keyFor(character, userLearningLayout);
        if (keyId) misses[keyId] = (misses[keyId] || 0) + count;
    });
    const mostMisses = Math.max(1, ...Object.values(misses));

    // Shift is pressed with the other hand
    const strokes = next ? strokesFor(next, userLearningLayout) : [];
    const order = {}; // of the keys to press next
    strokes.slice(accentTyped ? 1 : 0).forEach(({ keyId, shift }, i) => {
        order[keyId] = i + 1;
        if (shift) order[LEFT_HAND.has(keyId) ? 'keyShiftRight' : 'keyShiftLeft'] ??= i + 1;
    });
    const hasOrder = strokes.length > 1 && !accentTyped;

    const colorOf = ({ id, finger }) => {
        if (!missedKeys) return finger ? `var(--finger-${finger})` : 'var(--finger-thumb)';
        return misses[id] ? `rgba(198, 46, 46, ${0.25 + 0.65 * (misses[id] / mostMisses)})` : 'transparent';
    };

    const name = layoutName(userLearningLayout);
    const description = missedKeys
        ? t('{name} keyboard with the keys you missed marked in red. They are also listed above.', { name })
        : t("{name} keyboard. Each finger's keys have their own color.", { name });
    const print = capsLock === false ? plainLabelOf : labelOf;
    const showsOwn = userKeyboardLayout !== userLearningLayout;

    return (
        <svg
            className={`keyboard ${isSmall ? 'compact' : ''}`}
            viewBox={`${-EDGE} ${-EDGE} ${width + 2 * EDGE} ${height + 2 * EDGE}`}
            role="img"
            aria-label={description}
        >
            {keys.map((key) => {
                const isPressed = pressed?.keyId === key.id;
                const middle = key.x + key.width / 2;
                const press = isPressed ? pressed.count : 0; // a new element for each press restarts the highlight
                const look = {
                    style: { fill: colorOf(key) },
                    className: `key ${isPressed ? 'key-pressed' : ''} ${isWrong ? 'wrong' : ''} ${order[key.id] ? 'key-next' : ''}`,
                };
                const upper = key.name || isSmall ? '' : upperLabelOf(key.id, userLearningLayout);
                return (
                    <g key={key.id} onClick={onKey && (() => onKey(key.id))}>
                        {key.path
                            ? <path key={press} {...look} d={key.path} />
                            : <rect key={press} {...look} x={key.x} y={key.y} width={key.width} height={key.height} />}
                        <text x={middle} y={key.y + (key.name || !showsOwn ? 31 : 25)} className="key-text">{key.name ? t(key.name) : print(key.id, userLearningLayout)}</text>
                        {!key.name && showsOwn && <text x={middle} y={key.y + 42} className="key-subtext">{print(key.id, userKeyboardLayout)}</text>}
                        {key.name === 'Caps' && capsLock !== undefined && (
                            <circle cx={key.x + key.width - 11} cy={key.y + 11} r="4" className={`caps-light ${capsLock ? 'on' : ''}`} />
                        )}
                        {upper && <text x={key.x + 9} y={key.y + 14} className="key-subtext">{upper}</text>}
                        {hasOrder && order[key.id] && (
                            <>
                                <circle cx={key.x + key.width - 4} cy={key.y + 4} r="10" className="key-order" />
                                <text x={key.x + key.width - 4} y={key.y + 9} className="key-order-text">{order[key.id]}</text>
                            </>
                        )}
                    </g>
                );
            })}
        </svg>
    );
};

export default SingleKeyboard;

import React from 'react';
import { LAYOUTS, keyFor, labelOf } from './keyboardLayouts';


const fingerColorMap = {
    leftPinky: 'rgba(255, 111, 97, 0.2)',     // Coral
    leftRing: 'rgba(255, 171, 97, 0.2)',      // Light coral
    leftMiddle: 'rgba(255, 213, 97, 0.2)',    // Yellow
    leftIndex: 'rgba(97, 255, 97, 0.2)',      // Green
    rightIndex: 'rgba(97, 210, 255, 0.2)',    // Light blue
    rightMiddle: 'rgba(97, 150, 255, 0.2)',   // Blue
    rightRing: 'rgba(150, 97, 255, 0.2)',     // Purple
    rightPinky: 'rgba(255, 97, 171, 0.2)',    // Pink
    thumb: 'rgba(97, 255, 150, 0.2)',         // Light green
};

// Large print: the layout being learned. Small print: the user's own keyboard.
// `missedKeys` ({ e: 3 }) colours the keys by how often they were missed, most often = darkest.
const SingleKeyboard = ({ pressed, userKeyboardLayout, userLearningLayout, missedKeys }) => {
    const misses = {};
    Object.entries(missedKeys || {}).forEach(([character, count]) => {
        const keyId = keyFor(character, userLearningLayout);
        if (keyId) misses[keyId] = (misses[keyId] || 0) + count;
    });
    const mostMisses = Math.max(1, ...Object.values(misses));

    const colorOf = (id, fingerColor) => {
        if (!missedKeys) return fingerColor;
        return misses[id] ? `rgba(198, 46, 46, ${0.25 + 0.65 * (misses[id] / mostMisses)})` : 'transparent';
    };

    const drawKey = (id, x, y, width, height, fingerColor, name) => {
        const isPressed = pressed?.keyId === id;
        return (
            <g key={id}>
                <rect
                    key={isPressed ? pressed.count : 0} // a new element for each press restarts the highlight
                    x={x} y={y} width={width} height={height}
                    style={{ fill: colorOf(id, fingerColor) }}
                    className={`key ${isPressed ? 'key-pressed' : ''}`}
                />
                <text x={x + width / 2} y={y + 25} textAnchor="middle" className="key-text">{name || labelOf(id, userLearningLayout)}</text>
                {!name && <text x={x + width / 2} y={y + 40} textAnchor="middle" className="key-subtext">{labelOf(id, userKeyboardLayout)}</text>}
            </g>
        );
    };

    const layoutName = LAYOUTS.find(({ code }) => code === userLearningLayout)?.name || 'QWERTY';
    const description = missedKeys
        ? `${layoutName} keyboard with the keys you missed coloured in. They are also listed above.`
        : `${layoutName} keyboard. Each finger's keys have their own colour.`;

    return (
        <div style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
            <svg width="100%" viewBox="0 0 840 400" preserveAspectRatio="xMidYMid meet" role="img" aria-label={description}>
                {/* Row 1: Numbers and symbols */}
                {drawKey('keyGrave', 10, 10, 50, 50, fingerColorMap.leftPinky)}
                {drawKey('key1', 65, 10, 50, 50, fingerColorMap.leftPinky)}
                {drawKey('key2', 120, 10, 50, 50, fingerColorMap.leftRing)}
                {drawKey('key3', 175, 10, 50, 50, fingerColorMap.leftMiddle)}
                {drawKey('key4', 230, 10, 50, 50, fingerColorMap.leftIndex)}
                {drawKey('key5', 285, 10, 50, 50, fingerColorMap.leftIndex)}
                {drawKey('key6', 340, 10, 50, 50, fingerColorMap.rightIndex)}
                {drawKey('key7', 395, 10, 50, 50, fingerColorMap.rightIndex)}
                {drawKey('key8', 450, 10, 50, 50, fingerColorMap.rightMiddle)}
                {drawKey('key9', 505, 10, 50, 50, fingerColorMap.rightRing)}
                {drawKey('key0', 560, 10, 50, 50, fingerColorMap.rightPinky)}
                {drawKey('keyMinus', 615, 10, 50, 50, fingerColorMap.rightPinky)}
                {drawKey('keyEqual', 670, 10, 50, 50, fingerColorMap.rightPinky)}
                {drawKey('keyBackspace', 725, 10, 110, 50, fingerColorMap.rightPinky, 'Backspace')}

                {/* Row 2: QWERTY */}
                {drawKey('keyTab', 10, 70, 80, 50, fingerColorMap.leftPinky, 'Tab')}
                {drawKey('keyQ', 95, 70, 50, 50, fingerColorMap.leftPinky)}
                {drawKey('keyW', 150, 70, 50, 50, fingerColorMap.leftRing)}
                {drawKey('keyE', 205, 70, 50, 50, fingerColorMap.leftMiddle)}
                {drawKey('keyR', 260, 70, 50, 50, fingerColorMap.leftIndex)}
                {drawKey('keyT', 315, 70, 50, 50, fingerColorMap.leftIndex)}
                {drawKey('keyY', 370, 70, 50, 50, fingerColorMap.rightIndex)}
                {drawKey('keyU', 425, 70, 50, 50, fingerColorMap.rightIndex)}
                {drawKey('keyI', 480, 70, 50, 50, fingerColorMap.rightMiddle)}
                {drawKey('keyO', 535, 70, 50, 50, fingerColorMap.rightRing)}
                {drawKey('keyP', 590, 70, 50, 50, fingerColorMap.rightPinky)}
                {drawKey('keyBracketLeft', 645, 70, 50, 50, fingerColorMap.rightPinky)}
                {drawKey('keyBracketRight', 700, 70, 50, 50, fingerColorMap.rightPinky)}
                {drawKey('keyBackslash', 755, 70, 80, 50, fingerColorMap.rightPinky)}

                {/* Row 3: Home Row */}
                {drawKey('keyCapsLock', 10, 130, 90, 50, fingerColorMap.leftPinky, 'Caps')}
                {drawKey('keyA', 105, 130, 50, 50, fingerColorMap.leftPinky)}
                {drawKey('keyS', 160, 130, 50, 50, fingerColorMap.leftRing)}
                {drawKey('keyD', 215, 130, 50, 50, fingerColorMap.leftMiddle)}
                {drawKey('keyF', 270, 130, 50, 50, fingerColorMap.leftIndex)}
                {drawKey('keyG', 325, 130, 50, 50, fingerColorMap.leftIndex)}
                {drawKey('keyH', 380, 130, 50, 50, fingerColorMap.rightIndex)}
                {drawKey('keyJ', 435, 130, 50, 50, fingerColorMap.rightIndex)}
                {drawKey('keyK', 490, 130, 50, 50, fingerColorMap.rightMiddle)}
                {drawKey('keyL', 545, 130, 50, 50, fingerColorMap.rightRing)}
                {drawKey('keySemicolon', 600, 130, 50, 50, fingerColorMap.rightPinky)}
                {drawKey('keyQuote', 655, 130, 50, 50, fingerColorMap.rightPinky)}
                {drawKey('keyEnter', 710, 130, 125, 50, fingerColorMap.rightPinky, 'Enter')}

                {/* Row 4: Bottom Row */}
                {drawKey('keyShiftLeft', 10, 190, 115, 50, fingerColorMap.leftPinky, 'Shift')}
                {drawKey('keyZ', 130, 190, 50, 50, fingerColorMap.leftPinky)}
                {drawKey('keyX', 185, 190, 50, 50, fingerColorMap.leftRing)}
                {drawKey('keyC', 240, 190, 50, 50, fingerColorMap.leftMiddle)}
                {drawKey('keyV', 295, 190, 50, 50, fingerColorMap.leftIndex)}
                {drawKey('keyB', 350, 190, 50, 50, fingerColorMap.leftIndex)}
                {drawKey('keyN', 405, 190, 50, 50, fingerColorMap.rightIndex)}
                {drawKey('keyM', 460, 190, 50, 50, fingerColorMap.rightIndex)}
                {drawKey('keyComma', 515, 190, 50, 50, fingerColorMap.rightMiddle)}
                {drawKey('keyPeriod', 570, 190, 50, 50, fingerColorMap.rightRing)}
                {drawKey('keySlash', 625, 190, 50, 50, fingerColorMap.rightPinky)}
                {drawKey('keyShiftRight', 680, 190, 135, 50, fingerColorMap.rightPinky, 'Shift')}

                {/* Row 5: Space bar and modifiers */}
                {drawKey('keyCtrlLeft', 10, 250, 75, 50, fingerColorMap.leftPinky, 'Ctrl')}
                {drawKey('keyAltLeft', 90, 250, 75, 50, fingerColorMap.leftPinky, 'Alt')}
                {drawKey('keySpace', 170, 250, 350, 50, fingerColorMap.thumb, 'Space')}
                {drawKey('keyAltRight', 525, 250, 75, 50, fingerColorMap.rightPinky, 'Alt')}
                {drawKey('keyCtrlRight', 605, 250, 75, 50, fingerColorMap.rightPinky, 'Ctrl')}
            </svg>
        </div>
    );
};

export default SingleKeyboard;

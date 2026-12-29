// Which finger presses what.
import { FULL } from './keyboardShape';
import { keyFor } from './keyboardLayouts';
import { t } from '../../i18n/language';

const KEYS = Object.fromEntries(FULL.keys.map((key) => [key.id, key]));
const FINGER_NAMES = { pinky: 'little', ring: 'ring', middle: 'middle', 'left-index': 'index', 'right-index': 'index' };
// The first key of the right hand on each row
const RIGHT_HAND_STARTS = ['key6', 'keyY', 'keyH', 'keyN'];

/** { hand: 'left', finger: 'ring', color } for a character on a layout. */
export const fingerFor = (character, layout) => {
  const key = KEYS[keyFor(character, layout)] || KEYS.keyZ; // the key left of Z, which American keyboards don't have
  const firstOnTheRight = FULL.keys.find(({ id, y }) => y === key.y && RIGHT_HAND_STARTS.includes(id));
  return {
    hand: key.x >= firstOnTheRight.x ? 'right' : 'left',
    finger: FINGER_NAMES[key.finger],
    color: `var(--finger-${key.finger})`,
  };
};

export const fingerName = ({ hand, finger }) => t(`${hand} ${finger} finger`);

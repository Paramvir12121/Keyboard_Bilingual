// Which finger presses what.
import { FULL, FULL_EUROPEAN } from './keyboardShape';
import { hasExtraKey, keyFor } from './keyboardLayouts';
import { t } from '../../i18n/language';

const byId = ({ keys }) => Object.fromEntries(keys.map((key) => [key.id, key]));
const KEYS = byId(FULL);
const EUROPEAN_KEYS = byId(FULL_EUROPEAN);
const FINGER_NAMES = { pinky: 'little', ring: 'ring', middle: 'middle', 'left-index': 'index', 'right-index': 'index' };
// The first key of the right hand on each row
const RIGHT_HAND_STARTS = ['key6', 'keyY', 'keyH', 'keyN'];

/** The place of a key on the full keyboard. */
export const placeOf = (keyId, layout) => (hasExtraKey(layout) ? EUROPEAN_KEYS : KEYS)[keyId];

/** { hand: 'left', finger: 'ring', color } for a character on a layout. */
export const fingerFor = (character, layout) => fingerOfKey(keyFor(character, layout));

/** The same for a key. */
export const fingerOfKey = (keyId) => {
  const key = KEYS[keyId] || KEYS.keyZ; // the key left of Z, which American keyboards don't have
  const firstOnTheRight = FULL.keys.find(({ id, y }) => y === key.y && RIGHT_HAND_STARTS.includes(id));
  return {
    hand: key.x >= firstOnTheRight.x ? 'right' : 'left',
    finger: FINGER_NAMES[key.finger],
    color: `var(--finger-${key.finger})`,
  };
};

export const fingerName = ({ hand, finger }) => t(`${hand} ${finger} finger`);

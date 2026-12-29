import { canType, labelOf, layoutName, strokesFor, withoutAccent } from '../keyboard/keyboardLayouts';
import { rich, t } from '../../i18n/language';
import { wantedCharacter } from './typingSession';

const Keys = ({ stroke: { keyId, shift }, layout, mark }) => (
  <span className="text-nowrap">{shift && <><kbd>{t('Shift')}</kbd> + </>}<kbd>{mark || labelOf(keyId, layout)}</kbd></span>
);

/** Below a text with accents: which two keys make the next one, or that a layout has no keys for them. */
const AccentHint = ({ session }) => {
  const { text, cursor, layout, accentsRequired, accent } = session;
  const accented = [...new Set(text)].filter((character) => character !== withoutAccent(character));
  if (!accentsRequired || !accented.length) return null;

  const missing = accented.find((character) => !canType(character, layout));
  const needsTwoKeys = accented.some((character) => strokesFor(character, layout).length > 1);
  const strokes = strokesFor(wantedCharacter(session), layout);

  if (strokes.length > 1) {
    return (
      <p className="accent-hint">
        {rich(accent ? '{character} takes two keys: now {second}' : '{character} takes two keys: {first} then {second}', {
          character: <strong>{text[cursor]}</strong>,
          first: <Keys stroke={strokes[0]} layout={layout} />,
          second: <Keys stroke={strokes[1]} layout={layout} />,
        })}
      </p>
    );
  }
  if (missing && !needsTwoKeys && !accented.some((character) => canType(character, layout))) {
    return (
      <p className="accent-hint">
        {t('{layout} has no keys for accents, so {letter} counts for {character}.', {
          layout: layoutName(layout), letter: withoutAccent(missing), character: missing,
        })}
      </p>
    );
  }
  return needsTwoKeys ? <p className="accent-hint" aria-hidden="true">&nbsp;</p> : null; // so that nothing moves
};

export default AccentHint;

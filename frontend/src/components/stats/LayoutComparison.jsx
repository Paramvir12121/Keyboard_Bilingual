import { layoutName } from '../keyboard/keyboardLayouts';
import { percent, t, wpm } from '../../i18n/language';

/** The new layout and the user's own one in a sentence. Without a speed on both: only the new one. */
export const comparisonTitle = ({ layout, own, speed, ownSpeed }) => {
  const name = layoutName(layout);
  if (!ownSpeed || !speed) return t('You type {speed} on {name}', { speed: wpm(speed), name });
  const ownName = layoutName(own);
  if (speed > ownSpeed) return t('Your {name} is faster than your {ownName}', { name, ownName });
  if (speed === ownSpeed) return t('Your {name} is as fast as your {ownName}', { name, ownName });
  return t('Your {name} is at {share} of your {ownName} speed', {
    name, ownName, share: percent(Math.min(99, Math.round((speed / ownSpeed) * 100))),
  });
};

/** The two speeds as bars. */
const LayoutComparison = ({ layout, own, speed, ownSpeed }) => (
  <dl className="speed-bars">
    {[[layout, speed], [own, ownSpeed]].map(([code, value]) => (
      <div key={code}>
        <dt>{layoutName(code)}</dt>
        <dd>
          <span className="speed-bar" aria-hidden="true">
            <span className={code === own ? 'own' : ''} style={{ width: `${(value / Math.max(speed, ownSpeed)) * 100}%` }} />
          </span>
          <span className="speed-value">{wpm(value)}</span>
        </dd>
      </div>
    ))}
  </dl>
);

export default LayoutComparison;

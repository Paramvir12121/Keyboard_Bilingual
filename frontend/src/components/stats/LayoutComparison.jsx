import { layoutName } from '../keyboard/keyboardLayouts';

/** The new layout and the user's own one in a sentence. Without a speed on both: only the new one. */
export const comparisonTitle = ({ layout, own, speed, ownSpeed }) => {
  const name = layoutName(layout);
  if (!ownSpeed || !speed) return `You type ${speed} WPM on ${name}`;
  const ownName = layoutName(own);
  if (speed > ownSpeed) return `Your ${name} is faster than your ${ownName}`;
  if (speed === ownSpeed) return `Your ${name} is as fast as your ${ownName}`;
  return `Your ${name} is at ${Math.min(99, Math.round((speed / ownSpeed) * 100))}% of your ${ownName} speed`;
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
          <span className="speed-value">{value} WPM</span>
        </dd>
      </div>
    ))}
  </dl>
);

export default LayoutComparison;

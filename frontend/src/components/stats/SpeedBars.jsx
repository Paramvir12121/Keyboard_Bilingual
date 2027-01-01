import { wpm } from '../../i18n/language';

/** Speeds to compare, as bars. `rows` holds { name, speed, look }, where the look is '', 'own' or 'goal'. */
const SpeedBars = ({ rows }) => {
  const highest = Math.max(...rows.map(({ speed }) => speed));
  return (
    <dl className="speed-bars">
      {rows.map(({ name, speed, look }) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>
            <span className="speed-bar" aria-hidden="true">
              <span className={look} style={{ width: `${(speed / highest) * 100}%` }} />
            </span>
            <span className="speed-value">{wpm(speed)}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
};

export default SpeedBars;

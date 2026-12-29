const MOST = 4;

/** 'Faster than last time' in words. */
export const comparedWithLast = (speed, earlier) => {
  const change = speed - earlier.at(-1);
  if (!change) return 'Same speed as last time';
  return `${Math.abs(change)} WPM ${change > 0 ? 'faster' : 'slower'} than last time`;
};

/** The speeds of the latest tries at a lesson and of this one, as small columns. */
const EarlierTries = ({ speed, earlier }) => {
  const speeds = [...earlier.slice(-MOST), speed];
  const best = Math.max(1, ...speeds);
  return (
    <figure className="tries">
      <figcaption>Your Last Tries (WPM)</figcaption>
      <ol>
        {speeds.map((value, i) => (
          <li key={i} className={i === speeds.length - 1 ? 'now' : ''}>
            <span aria-hidden="true" style={{ height: `${(value / best) * 4}rem` }} />
            {value}
          </li>
        ))}
      </ol>
    </figure>
  );
};

export default EarlierTries;

/**
 * Names and values, such as "Speed: 47 WPM". `stats` holds [name, value, note]; the note is
 * optional, and entries that are false are left out.
 */
const StatList = ({ stats, className = '' }) => (
  <dl className={`stat-list ${className}`}>
    {stats.filter(Boolean).map(([name, value, note]) => (
      <div key={name}>
        <dt>{name}</dt>
        <dd>{value} {note}</dd>
      </div>
    ))}
  </dl>
);

export default StatList;

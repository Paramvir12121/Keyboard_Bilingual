import Card from 'react-bootstrap/Card';
import { dayName, dayOf, daysPracticed } from './statistics';

const WEEKS = 10;
const WEEKDAYS = ['Mon', '', 'Wed', '', 'Fri', '', ''];
const levelOf = (count) => (count >= 5 ? 3 : count >= 2 ? 2 : count);

/** The last ten weeks, one column each. `days` comes from countDays. */
const PracticeDays = ({ days }) => {
  const now = new Date();
  const sinceMonday = (now.getDay() + 6) % 7;
  const cells = Array.from({ length: (WEEKS - 1) * 7 + sinceMonday + 1 }, (_, i) => {
    const day = dayOf(now, (WEEKS - 1) * 7 + sinceMonday - i);
    return { day, count: days.get(day) || 0, column: Math.floor(i / 7) + 2, row: (i % 7) + 2 };
  });
  const mondays = cells.filter(({ row }) => row === 2);
  const monthOf = ({ day }) => new Date(day).toLocaleDateString('en-US', { month: 'short' });
  // Where a month begins. The first one only if the next leaves room for its name.
  const months = mondays.filter((monday, i) => (i ? monthOf(monday) !== monthOf(mondays[i - 1]) : monthOf(monday) === monthOf(mondays[1])));

  return (
    <Card className="graph-card">
      <div className="graph-header"><h3>Practice Days</h3></div>
      <div
        className="practice-days"
        role="img"
        aria-label={`Calendar. You practiced on ${daysPracticed(days, cells.length, now)} of the last ${cells.length} days.`}
      >
        {months.map((monday) => (
          <span key={monday.day} className="month" style={{ gridColumnStart: monday.column }}>{monthOf(monday)}</span>
        ))}
        {WEEKDAYS.map((name, i) => name && <span key={name} style={{ gridRow: i + 2, gridColumn: 1 }}>{name}</span>)}
        {cells.map(({ day, count, column, row }) => (
          <i
            key={day}
            className={`level-${levelOf(count)} ${day === dayOf(now) ? 'today' : ''}`}
            style={{ gridColumn: column, gridRow: row }}
            title={`${dayName(day, now)}: ${count ? `${count} ${count === 1 ? 'result' : 'results'}` : 'no practice'}`}
          />
        ))}
      </div>
      <p className="graph-key practice-days-key" aria-hidden="true">
        <span>Less <i className="level-0" /><i className="level-1" /><i className="level-2" /><i className="level-3" /> More</span>
      </p>
    </Card>
  );
};

export default PracticeDays;

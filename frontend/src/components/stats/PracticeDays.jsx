import Card from 'react-bootstrap/Card';
import { dayName, dayOf, daysPracticed } from './statistics';
import { dateText, t } from '../../i18n/language';

const WEEKS = 10;
const NAMED_DAYS = [0, 2, 4]; // Monday, Wednesday, Friday
const FIRST_MONDAY = new Date(2024, 0, 1);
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
  const monthOf = ({ day }) => dateText(day, { month: 'short' });
  // Where a month begins. The first one only if the next leaves room for its name.
  const months = mondays.filter((monday, i) => (i ? monthOf(monday) !== monthOf(mondays[i - 1]) : monthOf(monday) === monthOf(mondays[1])));

  return (
    <Card className="graph-card">
      <div className="graph-header"><h3>{t('Practice Days')}</h3></div>
      <div
        className="practice-days"
        role="img"
        aria-label={t('Calendar. You practiced on {count} of the last {total} days.', { count: daysPracticed(days, cells.length, now), total: cells.length })}
      >
        {months.map((monday) => (
          <span key={monday.day} className="month" style={{ gridColumnStart: monday.column }}>{monthOf(monday)}</span>
        ))}
        {NAMED_DAYS.map((i) => (
          <span key={i} style={{ gridRow: i + 2, gridColumn: 1 }}>{dateText(dayOf(FIRST_MONDAY, -i), { weekday: 'short' })}</span>
        ))}
        {cells.map(({ day, count, column, row }) => (
          <i
            key={day}
            className={`level-${levelOf(count)} ${day === dayOf(now) ? 'today' : ''}`}
            style={{ gridColumn: column, gridRow: row }}
            title={`${dayName(day, now)}: ${!count ? t('no practice') : count === 1 ? t('1 result') : t('{count} results', { count })}`}
          />
        ))}
      </div>
      <p className="graph-key practice-days-key" aria-hidden="true">
        <span>{t('Less')} <i className="level-0" /><i className="level-1" /><i className="level-2" /><i className="level-3" /> {t('More')}</span>
      </p>
    </Card>
  );
};

export default PracticeDays;

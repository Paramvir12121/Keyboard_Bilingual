import Card from 'react-bootstrap/Card';
import { dayName, dayOf, daysPracticed } from './statistics';
import useMediaQuery from '../../hooks/useMediaQuery';
import { dateText, t } from '../../i18n/language';

const NAMED_DAYS = [0, 2, 4]; // Monday, Wednesday, Friday
const FIRST_MONDAY = new Date(2024, 0, 1);
const levelOf = (count) => (count >= 5 ? 3 : count >= 2 ? 2 : count);

/** The last year, one column for each week, or as much of it as the screen has room for. Or as many `weeks` as given.
 * `days` comes from countDays. */
const PracticeDays = ({ days, weeks: fixedWeeks }) => {
  const isWide = useMediaQuery('(min-width: 992px)');
  const isNarrow = useMediaQuery('(max-width: 575.98px)');
  const weeks = fixedWeeks || (isWide ? 53 : isNarrow ? 15 : 30);

  const now = new Date();
  const sinceMonday = (now.getDay() + 6) % 7;
  const cells = Array.from({ length: (weeks - 1) * 7 + sinceMonday + 1 }, (_, i) => {
    const day = dayOf(now, (weeks - 1) * 7 + sinceMonday - i);
    return { day, count: days.get(day) || 0, column: Math.floor(i / 7) + 2, row: (i % 7) + 2 };
  });
  const mondays = cells.filter(({ row }) => row === 2);
  const monthOf = ({ day }) => dateText(day, { month: 'short' });
  // Where a month begins. The first one only if the next leaves room for its name.
  const months = mondays.filter((monday, i) => (i
    ? monthOf(monday) !== monthOf(mondays[i - 1])
    : mondays.slice(1, 3).every((next) => monthOf(next) === monthOf(monday))));

  return (
    <Card className="graph-card">
      <div className="graph-header">
        <h2>{t('Practice Days')}</h2>
        {!fixedWeeks && <span className="goal">{t('{count} of the last {total} days', { count: daysPracticed(days, cells.length, now), total: cells.length })}</span>}
      </div>
      <div
        className="practice-days"
        style={{ gridTemplateColumns: `auto repeat(${weeks}, minmax(0, 1fr))` }}
        role="img"
        aria-label={t('Calendar. You practiced on {count} of the last {total} days.', { count: daysPracticed(days, cells.length, now), total: cells.length })}
      >
        {months.map((monday) => (
          <span key={monday.day} className="month" style={{ gridColumn: monday.column }}>{monthOf(monday)}</span>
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

import Card from 'react-bootstrap/Card';
import { accuracyNow, bestOf, speedNow } from './statistics';
import { percent, t, wpm } from '../../i18n/language';

/**
 * Speeds next to each other, such as on each layout. `rows` holds { code, name, results }, and `main` is the code of
 * the one in the main colour. `children` is a sentence above the table.
 */
const SpeedTable = ({ title, column, rows, main, children }) => {
  const speeds = rows.map(({ results }) => speedNow(results));
  const highest = Math.max(1, ...speeds);
  return (
    <Card className="graph-card">
      <div className="graph-header"><h2>{title}</h2></div>
      {children && <p>{children}</p>}
      <table className="stats-table">
        <thead>
          <tr>
            <th scope="col">{column}</th>
            <th scope="col" className="number">{t('Now')}</th>
            <th aria-hidden="true" className="speed-bar" />
            <th scope="col" className="number">{t('Best')}</th>
            <th scope="col" className="number">{t('Accuracy')}</th>
            <th scope="col" className="number">{t('Results')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ code, name, results }, i) => {
            const accuracy = accuracyNow(results);
            return (
              <tr key={code}>
                <th scope="row">{name}</th>
                <td className="number">{wpm(speeds[i])}</td>
                <td aria-hidden="true" className="speed-bar">
                  <span className={code === main ? '' : 'own'} style={{ width: `${(speeds[i] / highest) * 100}%` }} />
                </td>
                <td className="number">{wpm(bestOf(results).speed)}</td>
                <td className="number">{accuracy === null ? '–' : percent(accuracy)}</td>
                <td className="number">{results.length}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
};

export default SpeedTable;

import { useState } from 'react';
import Button from 'react-bootstrap/Button';
import Card from 'react-bootstrap/Card';
import { layoutName } from '../../components/keyboard/keyboardLayouts';
import { resultName } from '../../components/stats/resultName';
import { dayName } from '../../components/stats/statistics';
import { percent, t, wpm } from '../../i18n/language';

const FIRST = 10;
const MORE = 20;

/** Everything typed, the latest first. `results` come from resultsIn. */
const LatestResults = ({ results }) => {
  const [count, setCount] = useState(FIRST);
  return (
    <Card className="graph-card">
      <div className="graph-header"><h2>{t('Latest Results')}</h2></div>
      <table className="stats-table">
        <thead>
          <tr>
            <th scope="col">{t('What You Typed')}</th>
            <th scope="col" className="extra">{t('Layout')}</th>
            <th scope="col" className="number">{t('Speed')}</th>
            <th scope="col" className="number">{t('Accuracy')}</th>
            <th scope="col" className="number">{t('Date')}</th>
          </tr>
        </thead>
        <tbody>
          {results.slice(-count).reverse().map((result, i) => (
            <tr key={results.length - i}>
              <th scope="row">{resultName(result).join(', ')}</th>
              <td className="extra">{layoutName(result.layout)}</td>
              <td className="number">{wpm(result.speed)}</td>
              <td className="number">{result.accuracy === null ? '–' : percent(result.accuracy)}</td>
              <td className="number">{dayName(result.time)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {results.length > count && <div className="button-row"><Button variant="secondary" onClick={() => setCount(count + MORE)}>{t('Show More')}</Button></div>}
    </Card>
  );
};

export default LatestResults;

import StatList from '../../components/common/StatList';
import { percent, t, wpm } from '../../i18n/language';

const average = (values) => Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);

const timeText = (seconds) => {
  const minutes = Math.round(seconds / 60);
  if (minutes < 1) return t('Under 1 min');
  return minutes < 60 ? t('{minutes} min', { minutes }) : t('{hours} h {minutes} min', { hours: Math.floor(minutes / 60), minutes: minutes % 60 });
};

/** The three keys missed most. `error_keys` holds entries such as 'a:3', and ',:1' for the comma. */
const missedKeys = (scores) => {
  const counts = {};
  scores.flatMap(({ error_keys: entries = [] }) => entries).forEach((entry) => {
    const key = entry[0].toLowerCase();
    counts[key] = (counts[key] || 0) + Number(entry.slice(2));
  });
  return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([key]) => (key === ' ' ? t('Space') : key.toUpperCase()));
};

/** Numbers about a chapter. `scores` has the best try of each passage that was typed. */
const ChapterSummary = ({ scores, passages }) => {
  const missed = missedKeys(scores);
  // The time isn't stored: it follows from the speed, which is in words of five letters
  const seconds = scores.reduce((sum, { passage, score }) => sum + (score ? (passages[passage].length / 5 / score) * 60 : 0), 0);

  return (
    <>
      <StatList
        className="stats-bar"
        stats={[
          [t('Speed'), wpm(average(scores.map(({ score }) => score)))],
          [t('Accuracy'), percent(average(scores.map(({ accuracy }) => accuracy)))],
          [t('Typing Time'), timeText(seconds)],
          [t('Passages Typed'), scores.length, <span key="of" className="goal">{t('of {total}', { total: passages.length })}</span>],
          missed.length > 0 && [t('Most Missed Keys'), missed.join(' ')],
        ]}
      />
      <p className="results-note">{t('From your best try of each passage.')}</p>
    </>
  );
};

export default ChapterSummary;

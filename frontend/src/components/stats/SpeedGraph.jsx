import { useLayoutEffect, useRef, useState } from 'react';
import Card from 'react-bootstrap/Card';
import { averages, dayName, dayOf } from './statistics';

const MOST_RESULTS = 300; // more would run into each other
const FEW_DAYS = 7; // below that, dates would push all results into one corner
const MARGIN = { top: 8, right: 36, bottom: 28, left: 32 };
const DAY = 24 * 60 * 60 * 1000;

/** The graph in one sentence, for people who can't see it. */
const describe = (speeds, now, goal) => `Graph of your speed in your ${speeds.length === 1 ? 'result' : `last ${speeds.length} results`}. `
  + `Lowest: ${Math.min(...speeds)} WPM, highest: ${Math.max(...speeds)} WPM, average now: ${now} WPM.${goal ? ` Your goal is ${goal} WPM.` : ''}`;

/**
 * Every result as a dot and their average as a line. `results` come from resultsOn. Point at the graph
 * or use the arrow keys to read single results.
 */
const SpeedGraph = ({ results: allResults, goal }) => {
  const results = allResults.slice(-MOST_RESULTS);
  const averageLine = averages(allResults).slice(-MOST_RESULTS);
  const last = results.length - 1;
  const plotRef = useRef(null);
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const [chosen, setChosen] = useState(null);

  useLayoutEffect(() => {
    const measure = () => setSize({ width: plotRef.current.clientWidth, height: plotRef.current.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(plotRef.current);
    return () => observer.disconnect();
  }, []);

  // Room for the best speed and the goal, and at most five lines
  const max = Math.max(40, goal || 0, ...results.map(({ speed }) => speed)) + 10;
  const step = [10, 25, 50, 100].find((size) => max / size <= 5) || 100;
  const ticks = Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);

  const right = width - MARGIN.right;
  const start = results[0].time;
  const span = results[last].time - start;
  const isByDate = span >= FEW_DAYS * DAY;
  const across = (share) => MARGIN.left + share * (right - MARGIN.left);
  const x = (index) => across(isByDate ? (results[index].time - start) / span : last ? index / last : 0.5);
  const y = (value) => MARGIN.top + ((max - value) / max) * (height - MARGIN.top - MARGIN.bottom);

  // By date, one point for each day: several results on it would make the line go up and down in place
  const linePoints = averageLine
    .map((value, index) => ({ value, index }))
    .filter(({ index }) => !isByDate || index === last || dayOf(new Date(results[index].time)) !== dayOf(new Date(results[index + 1].time)));

  const shares = !isByDate ? [0, 1] : width < 480 ? [0, 0.5, 1] : [0, 1 / 3, 2 / 3, 1];
  const dates = shares
    .map((share) => ({ share, name: dayName(start + share * span) }))
    .filter(({ name }, i, all) => i === all.length - 1 || name !== all[i + 1].name)
    .map((date, _, all) => (all.length > 1 ? date : { ...date, share: 0.5 }));

  const pointAt = (event) => {
    const box = plotRef.current.getBoundingClientRect();
    const distance = (index) => Math.hypot(x(index) - (event.clientX - box.left), y(results[index].speed) - (event.clientY - box.top));
    setChosen(results.reduce((nearest, _, index) => (distance(index) < distance(nearest) ? index : nearest), last));
  };

  const onKeyDown = (event) => {
    const current = chosen ?? last;
    const next = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setChosen(Math.min(last, Math.max(0, next)));
  };

  const shown = results[chosen]; // undefined while nothing is chosen
  const read = shown || results[last];
  const now = Math.round(averageLine[last]);

  return (
    <Card className="graph-card">
      <div className="graph-header">
        <h2>Speed</h2>
        {goal > 0 && <span className="graph-goal">Goal: {goal} WPM</span>}
      </div>
      <div
        ref={plotRef}
        className="graph-plot"
        role="slider"
        tabIndex={0}
        aria-label={describe(results.map(({ speed }) => speed), now, goal)}
        aria-valuemin={1}
        aria-valuemax={last + 1}
        aria-valuenow={(chosen ?? last) + 1}
        aria-valuetext={`Result ${(chosen ?? last) + 1} of ${last + 1}: ${read.speed} WPM, ${read.name}, ${dayName(read.time)}`}
        onPointerMove={pointAt}
        onPointerDown={pointAt}
        onPointerLeave={(event) => event.pointerType === 'mouse' && setChosen(null)}
        onFocus={() => setChosen((current) => current ?? last)}
        onBlur={() => setChosen(null)}
        onKeyDown={onKeyDown}
      >
        {width > 0 && (
          <svg width={width} height={height} aria-hidden="true">
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={MARGIN.left} x2={right} y1={y(tick)} y2={y(tick)} className="graph-grid" />
                <text x={MARGIN.left - 8} y={y(tick)} dy="0.35em" textAnchor="end">{tick}</text>
              </g>
            ))}
            {dates.map(({ share, name }) => (
              <text key={share} x={across(share)} y={height - 4} textAnchor={share === 1 ? 'end' : share ? 'middle' : 'start'}>{name}</text>
            ))}
            {goal > 0 && <line x1={MARGIN.left} x2={right} y1={y(goal)} y2={y(goal)} className="graph-goal-line" />}
            {results.map(({ speed }, index) => <circle key={index} cx={x(index)} cy={y(speed)} r={3.5} className="graph-result" />)}
            <polyline points={linePoints.map(({ value, index }) => `${x(index)},${y(value)}`).join(' ')} className="graph-line" />
            <circle cx={x(last)} cy={y(averageLine[last])} r={5} className="graph-marker" />
            <text x={x(last) + 10} y={y(averageLine[last])} dy="0.35em" className="graph-latest">{now}</text>
            {shown && <circle cx={x(chosen)} cy={y(shown.speed)} r={6} className="graph-chosen" />}
          </svg>
        )}
        {shown && (
          <div className="graph-tooltip" style={x(chosen) < width / 2 ? { left: x(chosen) + 12 } : { right: width - x(chosen) + 12 }}>
            <strong>{shown.speed} WPM</strong> {shown.name}, {dayName(shown.time)}
          </div>
        )}
      </div>
      <p className="graph-key" aria-hidden="true">
        <span><i className="line" /> Average</span>
        <span><i className="dot" /> One lesson, story or practice</span>
      </p>
    </Card>
  );
};

export default SpeedGraph;

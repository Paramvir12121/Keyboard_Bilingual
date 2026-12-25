import { useLayoutEffect, useRef, useState } from 'react';
import Card from 'react-bootstrap/Card';
import { describeGraph } from './describeGraph';

const MOST_RESULTS = 100; // more would run into each other
const MOST_MARKERS = 25;
const MARGIN = { top: 8, right: 36, bottom: 8, left: 32 };

/**
 * Results over time and the goal for them. `results` are { value, lesson }, oldest first; `unit`
 * is ' WPM' or '%'; `ticks` are the numbers on the axis. Point at it or use the arrow keys to
 * read single results.
 */
const LineGraph = ({ name, results: allResults, unit, goal, min, max, ticks }) => {
  const results = allResults.slice(-MOST_RESULTS);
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

  const right = width - MARGIN.right;
  const x = (index) => (last ? MARGIN.left + (index / last) * (right - MARGIN.left) : (MARGIN.left + right) / 2);
  const y = (value) => MARGIN.top + ((max - value) / (max - min)) * (height - MARGIN.top - MARGIN.bottom);

  const pointAt = (event) => {
    const fromLeft = event.clientX - plotRef.current.getBoundingClientRect().left - MARGIN.left;
    const index = Math.round((fromLeft / (right - MARGIN.left)) * last);
    setChosen(Math.min(last, Math.max(0, index)));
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

  return (
    <Card className="graph-card">
      <div className="graph-header">
        <h2>{name}, last {results.length === 1 ? 'result' : `${results.length} results`}</h2>
        <span className="graph-goal">Goal: {goal}{unit}</span>
      </div>
      <div
        ref={plotRef}
        className="graph-plot"
        role="slider"
        tabIndex={0}
        aria-label={describeGraph(name.toLowerCase(), results.map((result) => result.value), unit, goal)}
        aria-valuemin={1}
        aria-valuemax={last + 1}
        aria-valuenow={(chosen ?? last) + 1}
        aria-valuetext={`Result ${(chosen ?? last) + 1} of ${last + 1}: ${read.value}${unit}, ${read.lesson}`}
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
            <line x1={MARGIN.left} x2={right} y1={y(goal)} y2={y(goal)} className="graph-goal-line" />
            <polyline points={results.map(({ value }, index) => `${x(index)},${y(value)}`).join(' ')} className="graph-line" />
            {shown && <line x1={x(chosen)} x2={x(chosen)} y1={MARGIN.top} y2={height - MARGIN.bottom} className="graph-crosshair" />}
            {results.map(({ value }, index) => (
              (last < MOST_MARKERS || index === last || index === chosen)
                && <circle key={index} cx={x(index)} cy={y(value)} r={index === chosen ? 6 : 4} className="graph-marker" />
            ))}
            <text x={x(last) + 10} y={y(results[last].value)} dy="0.35em" className="graph-latest">{results[last].value}</text>
          </svg>
        )}
        {shown && (
          <div className="graph-tooltip" style={x(chosen) < width / 2 ? { left: x(chosen) + 12 } : { right: width - x(chosen) + 12 }}>
            <strong>{shown.value}{unit}</strong> {shown.lesson}
          </div>
        )}
      </div>
    </Card>
  );
};

export default LineGraph;

import { ResponsiveLine } from '@nivo/line';
import Card from 'react-bootstrap/Card';
import { describeGraph } from './describeGraph';
import { prefersReducedMotion } from '../../utils/motion';

const textStyle = { fill: 'var(--text-dim-color)' };
const lineStyle = { stroke: 'var(--line-color)' };

/** Results over time and the goal for them. `unit` is ' WPM' or '%'; `ticks` are the numbers on the axis. */
const LineGraph = ({ name, values, unit, goal, min, max, ticks }) => (
  <Card className="graph-card">
    <div className="graph-plot" role="img" aria-label={describeGraph(name.toLowerCase(), values, unit, goal)}>
      <ResponsiveLine
        role="presentation" // described above
        animate={!prefersReducedMotion()}
        data={[{ id: name, data: values.map((value, index) => ({ x: index + 1, y: value })) }]}
        margin={{ top: 5, right: 5, bottom: 5, left: 45 }}
        xScale={{ type: 'point' }}
        yScale={{ type: 'linear', min, max }}
        axisLeft={{
          legend: `${name} (${unit.trim()})`,
          legendOffset: -35,
          legendPosition: 'middle',
          tickValues: ticks,
        }}
        axisBottom={null}
        enableGridX={false}
        gridYValues={ticks}
        pointSize={6}
        useMesh
        lineWidth={2}
        colors={['var(--primary-color)']}
        crosshairType="y"
        theme={{
          axis: { ticks: { line: lineStyle, text: textStyle }, legend: { text: textStyle } },
          grid: { line: lineStyle },
          crosshair: { line: { stroke: 'var(--text-dim-color)' } },
        }}
        markers={[
          {
            axis: 'y',
            value: goal,
            lineStyle: { stroke: 'var(--secondary-color)', strokeWidth: 2, strokeDasharray: '6 4' },
            legend: `Goal: ${goal}${unit}`,
            textStyle: { fill: 'var(--text-color)' },
            legendPosition: 'top-left',
          },
        ]}
        tooltip={({ point }) => <div className="graph-tooltip">{point.data.yFormatted}{unit}</div>}
      />
    </div>
  </Card>
);

export default LineGraph;

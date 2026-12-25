import React from 'react';
import { ResponsiveLine } from '@nivo/line';
import Card from 'react-bootstrap/Card';
import { describeGraph } from './describeGraph';
import { prefersReducedMotion } from '../../utils/motion';

const TypingSpeedGraph = ({ userTypingData, speedGoal = 50 }) => {
  const scores = userTypingData.map((entry) => entry.score).filter((score) => typeof score === 'number');
  const typingData = [
    { id: 'Typing Score', data: scores.map((score, index) => ({ x: `Reading ${index + 1}`, y: score })) },
  ];
  // Room for the best score and the goal line
  const maxScore = Math.max(40, speedGoal, ...scores) + 10;

  const ticks = Array.from({ length: Math.ceil(maxScore / 25) + 1 }, (_, i) => i * 25);

  return (
    <Card className="graph-card">
      <div className="graph-plot" role="img" aria-label={describeGraph('typing speed', scores, ' WPM', speedGoal)}>
        <ResponsiveLine
          role="presentation" // described above
          animate={!prefersReducedMotion()}
          data={typingData}
          margin={{ top: 5, right: 5, bottom: 5, left: 45 }}
          xScale={{ type: 'point' }}
          yScale={{ type: 'linear', min: 0, max: maxScore, stacked: false, reverse: false }}
          axisBottom={null}
          axisLeft={{
            orient: 'left',
            legend: 'Speed (WPM)',
            legendOffset: -30,
            legendPosition: 'middle',
            tickValues: ticks,
            tickLabelComponent: (props) => (
              <text {...props} className="graph-axis-labels" />
            ),
          }}
          axisTop={null}
          axisRight={null}
          enableGridX={false}
          enableGridY={true}
          gridYValues={ticks}
          enablePoints={true}
          lineWidth={2}
          pointSize={6}
          pointBorderWidth={2}
          pointLabelYOffset={-12}
          useMesh={true}
          crosshairType="y"
          tooltip={({ point }) => (
            <div
              style={{
                background: 'rgba(0,0,0,0.3)',
                color: 'var(--text-color)',
                padding: '5px',
                borderRadius: 'var(--minor-border-radius)',
              }}
            >
              {point.data.yFormatted} WPM
            </div>
          )}
          colors={['var(--primary-color)']}
          theme={{
            axis: {
              ticks: {
                line: { stroke: 'var(--line-color)' },
                text: { fill: 'var(--text-dim-color)' },
              },
              legend: {
                text: { fill: 'var(--text-dim-color)' },
              },
            },
            grid: {
              line: { stroke: 'var(--line-color)' },
            },
            crosshair: {
              line: {
                stroke: 'var(--secondary-color)',
                strokeWidth: 1,
                strokeDasharray: '.5 .5',
              },
            },
          }}
          legends={[]}
          markers={[
            {
              axis: 'y',
              value: speedGoal,
              lineStyle: { stroke: 'var(--secondary-color)', strokeWidth: 2, strokeDasharray: '6 4' },
              legend: `Goal: ${speedGoal} WPM`,
              textStyle: { fill: 'var(--text-color)' },
              legendPosition: 'top-left',
              legendOffsetY: -10,
              legendOffsetX: -10,
              legendOrientation: 'horizontal',
            },
          ]}
        />
      </div>
    </Card>
  );
};

export default TypingSpeedGraph;

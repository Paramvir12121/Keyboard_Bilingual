import React from 'react';
import { ResponsiveLine } from '@nivo/line';
import Card from 'react-bootstrap/Card';
import { describeGraph } from './describeGraph';
import { prefersReducedMotion } from '../../utils/motion';

const AccuracyGraph = ({ userTypingData, accuracyGoal = 90 }) => {
  const accuracies = userTypingData.map((entry) => entry.accuracy).filter((value) => typeof value === 'number');
  const typingData = [
    { id: 'Accuracy', data: accuracies.map((value, index) => ({ x: `Lesson ${index + 1}`, y: value })) },
  ];
  // Usually 70 to 100%, but low enough for the worst result and the goal to stay on the graph
  const minAccuracy = Math.floor(Math.min(70, accuracyGoal, ...accuracies) / 10) * 10;
  const tickSize = minAccuracy < 70 ? 10 : 5;

  return (
    <Card className="graph-card">
      <div style={{ height: 300 }} role="img" aria-label={describeGraph('accuracy', accuracies, '%', accuracyGoal)}>
        <ResponsiveLine
          role="presentation" // described above
          animate={!prefersReducedMotion()}
          data={typingData}
          margin={{ top: 5, right: 5, bottom: 5, left: 45 }}
          xScale={{ type: 'point' }}
          yScale={{ type: 'linear', min: minAccuracy, max: 100, stacked: false, reverse: false }}
          axisLeft={{
            orient: 'left',
            legend: 'Accuracy (%)',
            legendOffset: -35,
            legendPosition: 'middle',
            tickValues: Array.from({ length: (100 - minAccuracy) / tickSize + 1 }, (_, i) => minAccuracy + i * tickSize),
            tickLabelComponent: (props) => (
              <text {...props} className="graph-axis-labels" />
            ),
          }}
          axisBottom={null}
          axisTop={null}
          axisRight={null}
          enableGridX={false}
          enableGridY={true}
          enablePoints={true}
          pointSize={6}
          pointBorderWidth={2}
          pointLabelYOffset={-12}
          useMesh={true}
          lineWidth={2}
          colors={['var(--primary-color)']}
          crosshairType="y" // This ensures only the horizontal crosshair appears
          theme={{
            axis: {
              ticks: {
                line: {
                  stroke: 'var(--primary-color)',
                },
                text: {
                  fill: 'var(--text-dim-color)',
                },
              },
              legend: {
                text: {
                  fill: 'var(--text-dim-color)',
                },
              },
            },
            grid: {
              line: {
                stroke: 'var(--grid-line-color)',
              },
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
              value: accuracyGoal,
              lineStyle: { stroke: 'var(--secondary-color)', strokeWidth: 2 },
              legend: `Accuracy Goal (${accuracyGoal}%)`,
              textStyle: { fill: 'var(--text-color)' },
              legendPosition: 'top-left',
              legendOrientation: 'horizontal',
            },
            {
              axis: 'y',
              value: 100,
              lineStyle: { stroke: 'green', strokeWidth: 2 },
              legendPosition: 'top-left',
              legendOffsetY: -10,
              legendOffsetX: -10,
              legendOrientation: 'horizontal',
            },
            {
              axis: 'y',
              value: 95,
              lineStyle: { stroke: 'yellow', strokeWidth: 2 },
              legendPosition: 'top-left',
              legendOffsetY: 10,
              legendOffsetX: -10,
              legendOrientation: 'horizontal',
            },
            {
              axis: 'y',
              value: 90,
              lineStyle: { stroke: 'red', strokeWidth: 2 },
              legendPosition: 'top-left',
              legendOffsetY: 30,
              legendOffsetX: -10,
              legendOrientation: 'horizontal',
            },
          ]}
          tooltip={({ point }) => (
            <div
              style={{
                background: 'rgba(0,0,0,0.3)',
                color: 'var(--text-color)',
                padding: '5px',
                borderRadius: 'var(--minor-border-radius)',
              }}
            >
              {point.data.yFormatted}% accuracy
            </div>
          )}
        />
      </div>
    </Card>
  );
};

export default AccuracyGraph;

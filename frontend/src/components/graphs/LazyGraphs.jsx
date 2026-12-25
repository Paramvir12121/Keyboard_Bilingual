import { lazy, Suspense } from 'react';
import Button from 'react-bootstrap/Button';
import Card from 'react-bootstrap/Card';

// The lessons still work without a graph, so this doesn't replace the whole page
const GraphUnavailable = () => (
  <Card className="graph-card text-center">
    <p>This graph didn&apos;t load.</p>
    <Button className="mx-auto" onClick={() => window.location.reload()}>Reload Page</Button>
  </Card>
);

// The graph library is the largest part of the app, so it is only downloaded once there are
// results to show. Until then, an empty card of the same size keeps the page from jumping.
const withPlaceholder = (load) => {
  const Graph = lazy(() => load().catch(() => ({ default: GraphUnavailable })));
  const GraphWithPlaceholder = (props) => (
    <Suspense fallback={<Card className="graph-card"><div style={{ height: 300 }} /></Card>}>
      <Graph {...props} />
    </Suspense>
  );
  return GraphWithPlaceholder;
};

export const TypingSpeedGraph = withPlaceholder(() => import('./TypingSpeedGraph'));
export const AccuracyGraph = withPlaceholder(() => import('./AccuracyGraph'));

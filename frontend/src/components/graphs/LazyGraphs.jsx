import { lazy, Suspense } from 'react';
import Card from 'react-bootstrap/Card';

// The graph library is the largest part of the app, so it is only downloaded once there are
// results to show. Until then, an empty card of the same size keeps the page from jumping.
const withPlaceholder = (Graph) => {
  const GraphWithPlaceholder = (props) => (
    <Suspense fallback={<Card className="graph-card"><div style={{ height: 300 }} /></Card>}>
      <Graph {...props} />
    </Suspense>
  );
  return GraphWithPlaceholder;
};

export const TypingSpeedGraph = withPlaceholder(lazy(() => import('./TypingSpeedGraph')));
export const AccuracyGraph = withPlaceholder(lazy(() => import('./AccuracyGraph')));

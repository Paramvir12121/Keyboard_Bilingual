import Button from 'react-bootstrap/Button';
import { errorText } from '../../hooks/errorText';

/** In place of something that couldn't be loaded. `heading` is 'h2' for a part of a page. */
const LoadError = ({ title, error, onRetry, heading: Heading = 'h1' }) => (
  <div className="message-page" role="alert">
    <Heading className="h2">{title}</Heading>
    <p>{errorText(error)}</p>
    <Button onClick={onRetry}>Try Again</Button>
  </div>
);

export default LoadError;

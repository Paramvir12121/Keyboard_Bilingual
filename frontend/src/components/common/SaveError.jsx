import { Alert, Button } from 'react-bootstrap';
import { errorText } from '../../hooks/errorText';

/** `saver` comes from useSave. `what` says what wasn't saved, `action` is for the button. */
const SaveError = ({ saver, what, action = 'Save Result' }) => saver.error && (
  <Alert variant="danger" className="d-flex justify-content-between align-items-center">
    <span>{what} {errorText(saver.error)}</span>
    {saver.canRetry && (
      <Button variant="danger" onClick={saver.retry} disabled={saver.saving}>
        {saver.saving ? 'Saving...' : action}
      </Button>
    )}
  </Alert>
);

export default SaveError;

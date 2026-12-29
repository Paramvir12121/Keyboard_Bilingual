import { Alert, Button } from 'react-bootstrap';
import { errorText } from '../../hooks/errorText';
import { t } from '../../i18n/language';

/** `saver` comes from useSave. `what` says what wasn't saved, `action` is for the button. */
const SaveError = ({ saver, what, action }) => saver.error && (
  <Alert variant="danger" className="d-flex justify-content-between align-items-center">
    <span>{what} {errorText(saver.error)}</span>
    {saver.canRetry && (
      <Button variant="danger" onClick={saver.retry} disabled={saver.saving}>
        {saver.saving ? t('Saving...') : action || t('Save Result')}
      </Button>
    )}
  </Alert>
);

export default SaveError;

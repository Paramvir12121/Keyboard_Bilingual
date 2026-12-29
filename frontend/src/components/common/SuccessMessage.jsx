import { t } from '../../i18n/language';

/**
 * Good news doesn't interrupt what a screen reader is saying; an ErrorMessage does.
 * `message` comes from the server, in English.
 */
const SuccessMessage = ({ message }) => (
    message ? <div className="alert alert-success" role="status">{t(message)}</div> : null
);

export default SuccessMessage;

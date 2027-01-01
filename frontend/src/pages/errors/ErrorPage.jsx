import Button from 'react-bootstrap/Button';
import { t } from '../../i18n/language';

// Shown when a page crashes or can't be downloaded. The second also happens in a tab that was
// open during a new release, because the old files are gone; reloading fixes it.
const ErrorPage = () => (
    <div className="message-page" role="alert">
        <h1>{t("This Page Didn't Load")}</h1>
        <p>{t('Check your connection, then reload the page.')}</p>
        <Button onClick={() => window.location.reload()}>{t('Reload Page')}</Button>
    </div>
);

export default ErrorPage;

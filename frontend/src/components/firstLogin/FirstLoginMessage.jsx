// FirstLoginMessage.jsx
import Button from 'react-bootstrap/Button';
import { layoutName } from '../keyboard/keyboardLayouts';
import { t } from '../../i18n/language';

// The welcome dialog's content. `headingId` gives the dialog its name.
const FirstLoginMessage = ({ closeOverlay, startSetup, layout, headingId }) => {
  return (
    <div className="first-login-message">
      <h2 id={headingId} className="h1">{t('Welcome to Keyboard Bilingual!')}</h2>
      <p>
        {t('Learn a new keyboard layout, a few keys at a time, and keep the one you already know.')}
      </p>
      <p>{t('Three short questions set up your lessons. Without them, you start with {layout}.', { layout: layoutName(layout) })}</p>
      <div className="d-flex flex-wrap justify-content-center gap-2">
        <Button onClick={startSetup}>{t('Set Up My Lessons')}</Button>
        <Button variant="secondary" onClick={closeOverlay}>{t('Start with {layout}', { layout: layoutName(layout) })}</Button>
      </div>
    </div>
  );
};

export default FirstLoginMessage;

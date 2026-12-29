import { Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import ROUTES from '../../Routes';
import { layoutName } from '../keyboard/keyboardLayouts';
import { rich, t } from '../../i18n/language';

/** After a character that the keyboard layout from Settings doesn't have. */
const UnknownKey = ({ character, keyboardLayout }) => character && (
  <Alert variant="warning">
    {rich("Your computer typed “{character}”, which isn't on a {layout} keyboard. Switch your computer to {layout}, or change your keyboard layout in {link}.", { character, layout: layoutName(keyboardLayout), link: <Link to={ROUTES.SETTINGS} className="alert-link">{t('Settings')}</Link> })}
  </Alert>
);

export default UnknownKey;

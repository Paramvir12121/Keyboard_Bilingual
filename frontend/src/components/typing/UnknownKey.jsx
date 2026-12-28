import { Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import ROUTES from '../../Routes';
import { layoutName } from '../keyboard/keyboardLayouts';

/** After a character that the keyboard layout from Settings doesn't have. */
const UnknownKey = ({ character, keyboardLayout }) => character && (
  <Alert variant="warning">
    Your computer typed &ldquo;{character}&rdquo;, which isn&apos;t on a {layoutName(keyboardLayout)} keyboard.
    Switch your computer to {layoutName(keyboardLayout)}, or change your keyboard layout
    in <Link to={ROUTES.SETTINGS} className="alert-link">Settings</Link>.
  </Alert>
);

export default UnknownKey;

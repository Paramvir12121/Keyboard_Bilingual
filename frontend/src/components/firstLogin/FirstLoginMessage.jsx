// FirstLoginMessage.jsx
import Button from 'react-bootstrap/Button';
import { layoutName } from '../keyboard/keyboardLayouts';

// Shown on the empty dashboard and in a dialog, which needs its own heading level and an id
const FirstLoginMessage = ({ closeOverlay, startSetup, layout, heading: Heading = 'h1', headingId }) => {
  return (
    <div className="first-login-message">
      <Heading id={headingId} className="h1">Welcome to Keyboard Bilingual!</Heading>
      <p>
        Learn a new keyboard layout, a few keys at a time, and keep the one you already know.
      </p>
      <p>Three short questions set up your lessons. Without them, you start with {layoutName(layout)}.</p>
      <div className="d-flex flex-wrap justify-content-center gap-2">
        <Button onClick={startSetup}>Set Up My Lessons</Button>
        <Button variant="secondary" onClick={closeOverlay}>Start with {layoutName(layout)}</Button>
      </div>
    </div>
  );
};

export default FirstLoginMessage;

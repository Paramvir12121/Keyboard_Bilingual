// FirstLoginMessage.jsx
import Button from 'react-bootstrap/Button';

// Shown on the empty dashboard and in a dialog, which needs its own heading level and an id
const FirstLoginMessage = ({ closeOverlay, startSetup, heading: Heading = 'h1', headingId }) => {
  return (
    <div className="first-login-message">
      <Heading id={headingId} className="h1">Welcome to Keyboard Bilingual!</Heading>
      <p>
        Enhance your typing skills by learning a new keyboard layout without losing proficiency in your current one.
      </p>
      <p>Let&apos;s get started by selecting your current keyboard layout and the one you&apos;d like to learn.</p>
      <div className="d-flex flex-wrap justify-content-center gap-2">
        <Button onClick={startSetup}>Start Setup</Button>
        <Button onClick={closeOverlay}>Start Typing</Button>
      </div>
    </div>
  );
};

export default FirstLoginMessage;

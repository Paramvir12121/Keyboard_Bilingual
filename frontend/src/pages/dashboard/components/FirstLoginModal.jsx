import React from 'react';
import { Modal } from 'react-bootstrap';
import FirstLoginMessage from '../../../components/firstLogin/FirstLoginMessage';
import SetupPage from '../../introPages/SetupPage';
import { t } from '../../../i18n/language';

// backdrop="static": a click next to a dialog doesn't close it. Escape does.
const FirstLoginModal = ({ layout, showFirstLoginModal, setShowFirstLoginModal, showSetupModal, setShowSetupModal }) => {
    return (
        <>
        <Modal
        show={showFirstLoginModal}
        onHide={() => setShowFirstLoginModal(false)}
        centered
        backdrop="static"
        aria-labelledby="first-login-title"
      >
        <Modal.Body>
          <FirstLoginMessage
            headingId="first-login-title"
            layout={layout}
            closeOverlay={() => setShowFirstLoginModal(false)}
            startSetup={() => {
              setShowFirstLoginModal(false);
              setShowSetupModal(true);
            }}
          />
        </Modal.Body>
      </Modal>

      {/* SetupPage Modal */}
      <Modal
        show={showSetupModal}
        onHide={() => setShowSetupModal(false)}
        centered
        backdrop="static"
        size="lg"
        aria-labelledby="setup-title"
      >
        <Modal.Header closeButton>
          <Modal.Title as="h2" id="setup-title">{t('Set Up Your Keyboard Layouts')}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <SetupPage closeOverlay={() => setShowSetupModal(false)} />
        </Modal.Body>
      </Modal>
      </>
    );
};

export default FirstLoginModal;

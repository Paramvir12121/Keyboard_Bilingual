import { useEffect } from 'react';
import Button from 'react-bootstrap/Button';
import { t } from '../../i18n/language';

/** Hides the header and the footer, which belong to App, and whatever else App.css lists under .focus-mode. */
export const useFocusMode = (isOn) => {
  useEffect(() => {
    document.body.classList.toggle('focus-mode', isOn);
    return () => document.body.classList.remove('focus-mode');
  }, [isOn]);
};

const FocusButton = ({ isFocused, onChange }) => (
  <Button variant="secondary" aria-pressed={isFocused} onClick={() => onChange(!isFocused)}>
    {isFocused ? t('Leave Focus Mode') : t('Focus Mode')}
  </Button>
);

export default FocusButton;

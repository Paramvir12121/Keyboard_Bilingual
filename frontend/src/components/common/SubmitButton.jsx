import Button from 'react-bootstrap/Button';
import Spinner from 'react-bootstrap/Spinner';

/** The main button of a form. While `loading`, it can't send the form a second time. */
const SubmitButton = ({ loading, loadingText, children, className = 'w-100 mb-3' }) => (
  <Button type="submit" className={className} disabled={loading}>
    {loading ? <><Spinner as="span" size="sm" aria-hidden="true" /> {loadingText}</> : children}
  </Button>
);

export default SubmitButton;

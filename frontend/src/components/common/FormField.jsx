import Form from 'react-bootstrap/Form';

/** A labeled text field with its help text or, instead of that, its error. All other props go to the <input>. */
const FormField = ({ id, label, help, error, ...input }) => (
  <Form.Group controlId={id} className="mb-3">
    <Form.Label>{label}</Form.Label>
    <Form.Control
      type="text"
      isInvalid={!!error}
      aria-invalid={!!error}
      aria-describedby={error || help ? `${id}-message` : undefined}
      {...input}
    />
    {error
      ? <Form.Control.Feedback type="invalid" id={`${id}-message`}>{error}</Form.Control.Feedback>
      : help && <Form.Text id={`${id}-message`}>{help}</Form.Text>}
  </Form.Group>
);

export default FormField;

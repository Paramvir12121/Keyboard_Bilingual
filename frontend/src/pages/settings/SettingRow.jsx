import { Row, Col, Form } from 'react-bootstrap';

/** One setting: its name, its control, and below that its help text or its error. */
export const SettingRow = ({ id, label, help, error, children }) => (
    <Form.Group as={Row} className="mb-3" controlId={id}>
        <Form.Label column sm={3}>{label}</Form.Label>
        <Col sm={9}>
            {children}
            {error
                ? <Form.Control.Feedback type="invalid" id={`${id}-message`}>{error}</Form.Control.Feedback>
                : help && <Form.Text id={`${id}-message`}>{help}</Form.Text>}
        </Col>
    </Form.Group>
);

export const SwitchRow = ({ id, label, checked, onChange }) => (
    <SettingRow id={id} label={label}>
        <Form.Check type="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </SettingRow>
);

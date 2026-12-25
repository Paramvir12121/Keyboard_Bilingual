import { Row, Col, Form } from 'react-bootstrap';

/**
 * One setting: its name, its control, and below that its help text or its error. On a phone, the
 * control is below the name, or `beside` it if it is small.
 */
export const SettingRow = ({ id, label, help, error, beside, children }) => (
    <Form.Group as={Row} className="mb-3" controlId={id}>
        <Form.Label column xs={beside ? 9 : 12} sm={5}>{label}</Form.Label>
        <Col xs={beside ? 3 : 12} sm={7}>
            {children}
            {error
                ? <Form.Control.Feedback type="invalid" id={`${id}-message`}>{error}</Form.Control.Feedback>
                : help && <Form.Text id={`${id}-message`}>{help}</Form.Text>}
        </Col>
    </Form.Group>
);

export const SwitchRow = ({ id, label, checked, onChange }) => (
    <SettingRow id={id} label={label} beside>
        <Form.Check type="switch" className="setting-switch" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </SettingRow>
);

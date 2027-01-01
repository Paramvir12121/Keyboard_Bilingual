import { Row, Col, Form } from 'react-bootstrap';

/**
 * One setting: its name, its control, and below that its help text or its error. On a phone, the
 * control is below the name, or `beside` it if it is small.
 */
export const SettingRow = ({ id, label, help, error, beside, children }) => (
    <Form.Group as={Row} className="mb-3" controlId={id}>
        <Form.Label column xs={beside ? 9 : 12} sm={beside ? 9 : 5}>
            {label}
            {beside && help && <Form.Text id={`${id}-message`} className="d-block">{help}</Form.Text>}
        </Form.Label>
        <Col xs={beside ? 3 : 12} sm={beside ? 3 : 7}>
            {children}
            {error
                ? <Form.Control.Feedback type="invalid" id={`${id}-message`}>{error}</Form.Control.Feedback>
                : !beside && help && <Form.Text id={`${id}-message`}>{help}</Form.Text>}
        </Col>
    </Form.Group>
);

export const SwitchRow = ({ id, label, help, checked, onChange }) => (
    <SettingRow id={id} label={label} help={help} beside>
        <Form.Check type="switch" className="setting-switch" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </SettingRow>
);

/** `options` are pairs of what is saved and what it is called. `children` go between the list and its help. */
export const SelectRow = ({ id, label, help, options, value, onChange, autoFocus, children }) => (
    <SettingRow id={id} label={label} help={help}>
        <Form.Select value={value} autoFocus={autoFocus} aria-describedby={help && `${id}-message`} onChange={(event) => onChange(event.target.value)}>
            {options.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </Form.Select>
        {children}
    </SettingRow>
);

/** Saved when the user is done with it: on Enter, or on leaving the field. */
export const NumberRow = ({ id, label, min, max, value, error, onChange, onDone }) => (
    <SettingRow id={id} label={label} error={error}>
        <Form.Control
            type="number"
            min={min}
            max={max}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onBlur={onDone}
            onKeyDown={(event) => event.key === 'Enter' && onDone()}
            isInvalid={!!error}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-message` : undefined}
        />
    </SettingRow>
);

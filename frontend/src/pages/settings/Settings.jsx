import React, { useState } from 'react';
import { flushSync } from 'react-dom';
import { Container, Row, Col, Form, Card } from 'react-bootstrap';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import ErrorMessage from '../../components/common/ErrorMessage';
import SubmitButton from '../../components/common/SubmitButton';
import { errorText } from '../../hooks/errorText';
import useLoad from '../../hooks/useLoad';
import useFetchSettings from '../../hooks/useFetchSettings';
import { useNavigate } from 'react-router-dom';
import ROUTES from '../../Routes';
import { LAYOUTS } from '../../components/keyboard/keyboardLayouts';

// The server has the same limits
const GOALS = [
    { name: 'typing_speed_goal', id: 'speed-goal', label: 'Typing Speed Goal (WPM)', min: 1, max: 400 },
    { name: 'accuracy_goal', id: 'accuracy-goal', label: 'Accuracy Goal (%)', min: 0, max: 100 },
];

const Settings = () => {
    const { fetchSettings, updateSettings } = useFetchSettings(false);
    const { data: saved, error, reload } = useLoad(fetchSettings);
    const [changes, setChanges] = useState({});
    const [formErrors, setFormErrors] = useState({});
    const [saveError, setSaveError] = useState('');
    const [saving, setSaving] = useState(false);
    const navigate = useNavigate();

    if (error) return <LoadError title="We couldn't load your settings" error={error} onRetry={reload} />;
    if (!saved) return <Loading />;

    const settings = { ...saved, ...changes };
    const handleChange = (key, value) => setChanges((previous) => ({ ...previous, [key]: value }));

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSaveError('');
        const errors = {};
        GOALS.forEach(({ name, min, max }) => {
            const goal = Number(settings[name]);
            if (settings[name] === '' || !Number.isInteger(goal) || goal < min || goal > max) {
                errors[name] = `Enter a whole number from ${min} to ${max}.`;
            }
        });
        const form = event.currentTarget;
        flushSync(() => setFormErrors(errors)); // the message has to be there when the field gets the focus
        const [firstWrongField] = Object.keys(errors);
        if (firstWrongField) {
            form.elements[firstWrongField].focus();
            return;
        }

        setSaving(true);
        try {
            await updateSettings(settings);
            navigate(ROUTES.DASHBOARD);
        } catch (error) {
            setSaveError(`Your settings weren't saved. ${errorText(error)}`);
            setSaving(false);
        }
    };

    return (
        <Container className='my-4'>
            <h1 className="my-4">Settings</h1>
            <Form noValidate onSubmit={handleSubmit}>
                {/* General Settings */}
                <Card className="mb-4">
                    <Card.Header as="h2" className="h6">Layouts</Card.Header>
                    <Card.Body>
                    <Form.Group as={Row} className="mb-3" controlId="learning-layout">
                            <Form.Label column sm={3}>Learning Layout</Form.Label>
                            <Col sm={9}>
                                <Form.Select
                                    value={settings.user_learning_layout}
                                    aria-describedby="user-learning-layout-help"
                                    onChange={e => handleChange('user_learning_layout', e.target.value)}>
                                    {LAYOUTS.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
                                </Form.Select>
                                <Form.Text id="user-learning-layout-help">The lessons are made for this layout.</Form.Text>
                            </Col>
                        </Form.Group>
                        <Form.Group as={Row} className="mb-3" controlId="keyboard-layout">
                            <Form.Label column sm={3}>Keyboard Layout</Form.Label>
                            <Col sm={9}>
                                <Form.Select
                                    value={settings.keyboard_layout}
                                    aria-describedby="keyboard-layout-help"
                                    onChange={e => handleChange('keyboard_layout', e.target.value)}>
                                    {LAYOUTS.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
                                </Form.Select>
                                <Form.Text id="keyboard-layout-help">What your keyboard types now. Lessons work without changing it.</Form.Text>
                            </Col>
                        </Form.Group>
                        
                        {/* <Form.Group as={Row} className="mb-3">
                            <Form.Label column sm={3}>Font Size</Form.Label>
                            <Col sm={9}>
                                <Form.Control
                                    as="select"
                                    value={settings.font_size}
                                    onChange={e => handleChange('font_size', e.target.value)}
                                >
                                    <option value="small">Small</option>
                                    <option value="medium">Medium</option>
                                    <option value="large">Large</option>
                                </Form.Control>
                            </Col>
                        </Form.Group> */}
                        <Form.Group as={Row} className="mb-3" controlId="show-keyboard">
                            <Form.Label column sm={3}>Show Keyboard</Form.Label>
                            <Col sm={9}>
                                <Form.Check
                                    type="switch"
                                    checked={settings.show_keyboard}
                                    onChange={e => handleChange('show_keyboard', e.target.checked)}
                                />
                            </Col>
                        </Form.Group>
                    </Card.Body>
                </Card>

                {/* Audio Feedback Settings
                <Card className="mb-4">
                    <Card.Header>Audio Feedback</Card.Header>
                    <Card.Body>
                        <Form.Group as={Row} className="mb-3">
                            <Form.Label column sm={3}>Key Press Sound</Form.Label>
                            <Col sm={9}>
                                <Form.Check
                                    type="switch"
                                    checked={settings.key_press_sound}
                                    onChange={e => handleChange('key_press_sound', e.target.checked)}
                                />
                            </Col>
                        </Form.Group>
                        <Form.Group as={Row} className="mb-3">
                            <Form.Label column sm={3}>Completion Sound</Form.Label>
                            <Col sm={9}>
                                <Form.Check
                                    type="switch"
                                    checked={settings.completion_sound}
                                    onChange={e => handleChange('completion_sound', e.target.checked)}
                                />
                            </Col>
                        </Form.Group>
                        <Form.Group as={Row} className="mb-3">
                            <Form.Label column sm={3}>Error Sound</Form.Label>
                            <Col sm={9}>
                                <Form.Check
                                    type="switch"
                                    checked={settings.error_sound}
                                    onChange={e => handleChange('error_sound', e.target.checked)}
                                />
                            </Col>
                        </Form.Group>
                        <Form.Group as={Row} className="mb-3">
                            <Form.Label column sm={3}>Background Music Enabled</Form.Label>
                            <Col sm={9}>
                                <Form.Check
                                    type="switch"
                                    checked={settings.background_music_enabled}
                                    onChange={e => handleChange('background_music_enabled', e.target.checked)}
                                />
                            </Col>
                        </Form.Group>
                        <Form.Group as={Row} className="mb-3">
                            <Form.Label column sm={3}>Background Music Volume</Form.Label>
                            <Col sm={9}>
                                <Form.Control
                                    type="range"
                                    min="0"
                                    max="1"
                                    step="0.1"
                                    value={settings.background_music_volume}
                                    onChange={e => handleChange('background_music_volume', e.target.value)}
                                />
                            </Col>
                        </Form.Group>
                        <Form.Group as={Row} className="mb-3">
                            <Form.Label column sm={3}>Background Music Track</Form.Label>
                            <Col sm={9}>
                                <Form.Control
                                    type="text"
                                    value={settings.background_music_track}
                                    onChange={e => handleChange('background_music_track', e.target.value)}
                                />
                            </Col>
                        </Form.Group>
                    </Card.Body>
                </Card> */}

                {/* Feedback Settings */}
                <Card className="mb-4">
                    <Card.Header as="h2" className="h6">Results</Card.Header>
                    <Card.Body>
                        <Form.Group as={Row} className="mb-3" controlId="show-success-rate">
                            <Form.Label column sm={3}>Show Average Accuracy</Form.Label>
                            <Col sm={9}>
                                <Form.Check
                                    type="switch"
                                    checked={settings.show_success_rate}
                                    onChange={e => handleChange('show_success_rate', e.target.checked)}
                                />
                            </Col>
                        </Form.Group>
                        <Form.Group as={Row} className="mb-3" controlId="show-average-time">
                            <Form.Label column sm={3}>Show Average Time</Form.Label>
                            <Col sm={9}>
                                <Form.Check
                                    type="switch"
                                    checked={settings.show_average_time}
                                    onChange={e => handleChange('show_average_time', e.target.checked)}
                                />
                            </Col>
                        </Form.Group>
                        <Form.Group as={Row} className="mb-3" controlId="error-heatmap">
                            <Form.Label column sm={3}>Mark Missed Keys on a Keyboard</Form.Label>
                            <Col sm={9}>
                                <Form.Check
                                    type="switch"
                                    checked={settings.enable_error_heatmap}
                                    onChange={e => handleChange('enable_error_heatmap', e.target.checked)}
                                />
                            </Col>
                        </Form.Group>
                    </Card.Body>
                </Card>

                {/* Advanced Learning Options */}
                <Card className="mb-4">
                    <Card.Header as="h2" className="h6">Goals</Card.Header>
                    <Card.Body>
                        {GOALS.map(({ name, id, label, min, max }) => (
                            <Form.Group as={Row} className="mb-3" controlId={id} key={name}>
                                <Form.Label column sm={3}>{label}</Form.Label>
                                <Col sm={9}>
                                    <Form.Control
                                        type="number"
                                        name={name}
                                        min={min}
                                        max={max}
                                        value={settings[name]}
                                        onChange={e => handleChange(name, e.target.value)}
                                        isInvalid={!!formErrors[name]}
                                        aria-invalid={!!formErrors[name]}
                                        aria-describedby={formErrors[name] ? `${id}-error` : undefined}
                                    />
                                    <Form.Control.Feedback type="invalid" id={`${id}-error`}>{formErrors[name]}</Form.Control.Feedback>
                                </Col>
                            </Form.Group>
                        ))}
                    </Card.Body>
                </Card>

                {/* Custom lessons, notifications and reminders are stored by the backend, but
                    nothing uses them yet, so there are no controls for them here. */}
                <ErrorMessage message={saveError} />
                <SubmitButton loading={saving} loadingText="Saving..." className="mb-4">Save Settings</SubmitButton>
            </Form>
        </Container>
    );
};

export default Settings;

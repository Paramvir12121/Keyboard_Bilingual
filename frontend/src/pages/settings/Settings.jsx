import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Form, Button, Card, Alert } from 'react-bootstrap';
import Loading from '../../components/common/Loading';
import useFetchSettings from '../../hooks/useFetchSettings';
import { useNavigate } from 'react-router-dom';
import ROUTES from '../../Routes';
import { LAYOUTS } from '../../components/keyboard/keyboardLayouts';


const Settings = () => {
    const { fetchSettings, updateSettings } = useFetchSettings(false);
    const navigate = useNavigate();
    const [saveStatus, setSaveStatus] = useState(null);
    const [settings, setSettings] = useState(null);
    const [loadFailed, setLoadFailed] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetchSettings()
            .then(setSettings)
            .catch(() => setLoadFailed(true));
    }, []);

    const handleChange = (key, value) => {
        setSettings(prevSettings => ({ ...prevSettings, [key]: value }));
    };

    const handleSubmit = async () => {
        setSaving(true);
        setSaveStatus(null);
        try {
            await updateSettings(settings);
            navigate(ROUTES.DASHBOARD);
        } catch (error) {
            setSaveStatus({
                type: 'danger',
                message: error.response?.data?.message || "Your settings weren't saved. Please try again.",
            });
            setSaving(false);
            window.scrollTo(0, 0);
        }
    }

    if (loadFailed) {
        return <Alert variant="danger" className="m-4">We couldn't load your settings. Please refresh the page.</Alert>;
    }
    if (!settings) return <Loading />;

    return (
        <Container className='my-4'>
            <h1 className="my-4">Settings</h1>
            {saveStatus && (
                <Alert variant={saveStatus.type} onClose={() => setSaveStatus(null)} dismissible>
                    {saveStatus.message}
                </Alert>
            )}
            <Form>
                {/* General Settings */}
                <Card className="mb-4">
                    <Card.Header as="h2" className="h6">General Settings</Card.Header>
                    <Card.Body>
                    <Form.Group as={Row} className="mb-3" controlId="learning-layout">
                            <Form.Label column sm={3}>Learning Layout</Form.Label>
                            <Col sm={9}>
                                <Form.Select
                                    value={settings.user_learning_layout}
                                    onChange={e => handleChange('user_learning_layout', e.target.value)}>
                                    {LAYOUTS.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
                                </Form.Select>
                            </Col>
                        </Form.Group>
                        <Form.Group as={Row} className="mb-3" controlId="keyboard-layout">
                            <Form.Label column sm={3}>Keyboard Layout</Form.Label>
                            <Col sm={9}>
                                <Form.Select
                                    value={settings.keyboard_layout}
                                    onChange={e => handleChange('keyboard_layout', e.target.value)}>
                                    {LAYOUTS.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
                                </Form.Select>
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
                    <Card.Header as="h2" className="h6">Feedback Settings</Card.Header>
                    <Card.Body>
                        <Form.Group as={Row} className="mb-3" controlId="show-success-rate">
                            <Form.Label column sm={3}>Show Success Rate</Form.Label>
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
                            <Form.Label column sm={3}>Enable Error Heatmap</Form.Label>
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
                    <Card.Header as="h2" className="h6">Advanced Learning Options</Card.Header>
                    <Card.Body>
                        <Form.Group as={Row} className="mb-3" controlId="speed-goal">
                            <Form.Label column sm={3}>Typing Speed Goal (WPM)</Form.Label>
                            <Col sm={9}>
                                <Form.Control
                                    type="number"
                                    min={1}
                                    max={400}
                                    value={settings.typing_speed_goal}
                                    onChange={e => handleChange('typing_speed_goal', e.target.value)}
                                />
                            </Col>
                        </Form.Group>
                        <Form.Group as={Row} className="mb-3" controlId="accuracy-goal">
                            <Form.Label column sm={3}>Accuracy Goal (%)</Form.Label>
                            <Col sm={9}>
                                <Form.Control
                                    type="number"
                                    min={0}
                                    max={100}
                                    value={settings.accuracy_goal}
                                    onChange={e => handleChange('accuracy_goal', e.target.value)}
                                />
                            </Col>
                        </Form.Group>
                    </Card.Body>
                </Card>

                {/* Custom lessons, notifications and reminders are stored by the backend, but
                    nothing uses them yet, so there are no controls for them here. */}
                <Button variant="primary" onClick={handleSubmit} disabled={saving} className="mb-4">
                    {saving ? 'Saving...' : 'Save Settings'}
                </Button>
            </Form>
        </Container>
    );
};

export default Settings;

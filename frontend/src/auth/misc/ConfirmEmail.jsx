import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ErrorMessage from '../../components/common/ErrorMessage';
import SuccessMessage from '../../components/common/SuccessMessage';
import baseApi from '../../hooks/baseApi';
import Cookies from 'js-cookie';
import ROUTES from '../../Routes'; // Importing ROUTES for navigation
import Card from 'react-bootstrap/Card';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';

const ConfirmEmail = () => {
    const [error, setError] = useState(''); // Error state
    const [message, setMessage] = useState('');
    // Empty if the cookie from signup is gone, e.g. on another device
    const [username, setUsername] = useState(Cookies.get('signup_username') || '');
    const [verificationCode, setVerificationCode] = useState('');
    const navigate = useNavigate();

    const handleVerificationCodeChange = (e) => {
        setVerificationCode(e.target.value);
    };

    const send = async (path, body) => {
        setError(''); // Clear previous messages
        setMessage('');
        try {
            const response = await baseApi().post(path, body);
            return response.data;
        } catch (error) {
            setError(error.response?.data?.message || 'Something went wrong. Please try again.');
            return null;
        }
    };

    const handleResendCode = async () => {
        const data = await send('/auth/signup_resend_code', { username });
        if (data) setMessage(data.message);
    };

    const handleConfirmEmail = async (e) => {
        e.preventDefault();
        const data = await send('/auth/signup_confirmation', { username, verificationCode });
        if (data) {
            Cookies.remove('signup_username');
            navigate(ROUTES.LOGIN); // Navigate using ROUTES
        }
    };

    return (
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: "80vh" }}>
            <Card className="shadow p-4" style={{ maxWidth: '500px', width: '100%' }}>
                <Card.Body>
                    <h2 className="text-center mb-4">Confirm Email</h2>
                    <Form onSubmit={handleConfirmEmail}>
                        <Form.Group controlId="username" className="mb-3">
                            <Form.Label>Username</Form.Label>
                            <Form.Control
                                type="text"
                                value={username}
                                autoComplete="username"
                                onChange={(e) => setUsername(e.target.value)}
                                required
                            />
                        </Form.Group>

                        <Form.Group controlId="verificationCode" className="mb-3">
                            <Form.Label>Verification Code</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter verification code"
                                value={verificationCode}
                                autoComplete="one-time-code"
                                required
                                onChange={handleVerificationCodeChange}
                            />
                        </Form.Group>

                        <div className="d-flex justify-content-center gap-2 mt-3">
                            <Button type="submit" size="sm" className="w-auto">Confirm</Button>
                            <Button onClick={handleResendCode} size="sm" variant="secondary" className="w-auto">Resend Code</Button>
                        </div>
                        
                        {error && <ErrorMessage message={error} />}
                        {message && <SuccessMessage message={message} />}
                    </Form>
                </Card.Body>
            </Card>
        </div>
    );
};

export default ConfirmEmail;

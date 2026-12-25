import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import ErrorMessage from '../../components/common/ErrorMessage';
import SuccessMessage from '../../components/common/SuccessMessage';
import baseApi from '../../hooks/baseApi';
import Cookies from 'js-cookie';
import ROUTES from '../../Routes'; // Importing ROUTES for navigation
import AuthCard from '../AuthCard';
import Button from 'react-bootstrap/Button';
import { errorText } from '../../hooks/errorText';
import { cleanCode } from '../cleanCode';
import Form from 'react-bootstrap/Form';

const ConfirmEmail = () => {
    const [error, setError] = useState(''); // Error state
    const { state } = useLocation();
    const [message, setMessage] = useState(state?.notice || ''); // from signup
    // Empty if the cookie from signup is gone, e.g. on another device
    const [username, setUsername] = useState(Cookies.get('signup_username') || '');
    const [verificationCode, setVerificationCode] = useState('');
    const [sending, setSending] = useState(false);
    const navigate = useNavigate();

    const handleVerificationCodeChange = (e) => {
        setVerificationCode(e.target.value);
    };

    const send = async (path, body) => {
        setError(''); // Clear previous messages
        setMessage('');
        setSending(true);
        try {
            const response = await baseApi().post(path, body);
            return response.data;
        } catch (error) {
            setError(errorText(error));
            return null;
        } finally {
            setSending(false);
        }
    };

    const handleResendCode = async () => {
        const data = await send('/auth/signup_resend_code', { username: username.trim() });
        if (data) setMessage(data.message);
    };

    const handleConfirmEmail = async (e) => {
        e.preventDefault();
        const data = await send('/auth/signup_confirmation', {
            username: username.trim(),
            verificationCode: cleanCode(verificationCode),
        });
        if (data) {
            Cookies.remove('signup_username');
            navigate(ROUTES.LOGIN, { state: { notice: data.message } });
        }
    };

    return (
        <AuthCard title="Confirm Your Email">
            {message && <SuccessMessage message={message} />}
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
                        value={verificationCode}
                        autoComplete="one-time-code"
                        inputMode="numeric"
                        required
                        aria-describedby="code-help"
                        onChange={handleVerificationCodeChange}
                    />
                    <Form.Text id="code-help">
                        It&apos;s in the email we sent you. If it doesn&apos;t arrive within a few minutes, check your
                        spam folder or request a new code.
                    </Form.Text>
                </Form.Group>

                <div className="d-flex justify-content-center gap-2 mt-3">
                    <Button type="submit" size="sm" className="w-auto" disabled={sending}>Confirm Email</Button>
                    <Button onClick={handleResendCode} size="sm" variant="secondary" className="w-auto" disabled={sending || !username.trim()}>Send a New Code</Button>
                </div>
                
                {error && <ErrorMessage message={error} />}
            </Form>
        </AuthCard>
    );
};

export default ConfirmEmail;

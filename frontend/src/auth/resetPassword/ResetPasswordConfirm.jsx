import React, { useState } from 'react';
import Cookies from 'js-cookie';
import baseApi from '../../hooks/baseApi';
import { Link } from 'react-router-dom';
import Form from 'react-bootstrap/Form';
import { errorText } from '../../hooks/errorText';
import SubmitButton from '../../components/common/SubmitButton';
import { cleanCode } from '../cleanCode';
import AuthCard from '../AuthCard';
import { PASSWORD_ERROR, PASSWORD_RULES, isValidPassword } from '../passwordRules';
import { useNavigate } from "react-router-dom";
import ErrorMessage from "../../components/common/ErrorMessage";
import SuccessMessage from "../../components/common/SuccessMessage";
import ROUTES from "../../Routes";

const ResetPasswordConfirm = () => {
    const [code, setCode] = useState('');
    const [error, setError] = useState(null);
    const [message, setMessage] = useState(null);
    const [password, setPassword] = useState('');
    const [sending, setSending] = useState(false);
    // Remembered from the page before. Gone on another device, or after the browser was closed.
    const [remembered] = useState(() => ({
        username: Cookies.get('forgot_password_username'),
        email: Cookies.get('forgot_password_email'),
    }));
    const isRemembered = !!(remembered.username || remembered.email);
    const [account, setAccount] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        if (!isValidPassword(password)) { // before sending, because the code only allows a few attempts
            setError(PASSWORD_ERROR);
            return;
        }
        setSending(true);
        const typed = account.trim();
        const user = isRemembered ? remembered : { [typed.includes('@') ? 'email' : 'username']: typed };
        try {
            const response = await baseApi().post('/auth/reset_forgotten_password_confirmation', {
                ...user, verificationCode: cleanCode(code), password,
            });
            Cookies.remove('forgot_password_username');
            Cookies.remove('forgot_password_email');
            setMessage(response.data.message);
            setTimeout(() => navigate(ROUTES.LOGIN), 1500);
        } catch (error) {
            setError(errorText(error));
            setSending(false);
        }
    }

    return (
        <AuthCard title="Set a New Password">
            <Form onSubmit={handleSubmit}>
                {!isRemembered && (
                    <Form.Group controlId="Account" className="mb-3">
                        <Form.Label>Username or Email</Form.Label>
                        <Form.Control
                            type="text"
                            required
                            value={account}
                            autoComplete="username"
                            onChange={(e) => setAccount(e.target.value)}
                        />
                    </Form.Group>
                )}
                <Form.Group controlId="VerificationCode" className="mb-3">
                    <Form.Label>Verification Code</Form.Label>
                    <Form.Control
                        placeholder="Enter the code from the email"
                        type="text"
                        required
                        value={code}
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        onChange={(e) => setCode(e.target.value)}
                    />
                </Form.Group>
                <Form.Group controlId="Password" className="mb-3">
                    <Form.Label>New Password</Form.Label>
                    <Form.Control
                        placeholder="Enter new password"
                        type="password"
                        required
                        autoComplete="new-password"
                        aria-describedby="password-rules"
                        onChange={(e) => setPassword(e.target.value)}
                    />
                    <Form.Text id="password-rules">{PASSWORD_RULES}</Form.Text>
                </Form.Group>
                {error ? <ErrorMessage message={error} /> : message && <SuccessMessage message={message} />}
                <SubmitButton loading={sending} loadingText="Saving...">Set New Password</SubmitButton>
                <div className="text-center">
                    Didn&apos;t get a code? <Link to={ROUTES.FORGOT_PASSWORD}>Request another one</Link>
                </div>
            </Form>
        </AuthCard>
    )
}

export default ResetPasswordConfirm;

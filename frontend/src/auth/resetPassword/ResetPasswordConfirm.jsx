import React, { useState } from 'react';
import Cookies from 'js-cookie';
import baseApi from '../../hooks/baseApi';
import { Link } from 'react-router-dom';
import Form from 'react-bootstrap/Form';
import Button from 'react-bootstrap/Button';
import AuthCard from '../AuthCard';
import { PASSWORD_RULES } from '../passwordRules';
import { useNavigate } from "react-router-dom";
import ErrorMessage from "../../components/common/ErrorMessage";
import SuccessMessage from "../../components/common/SuccessMessage";
import ROUTES from "../../Routes";

const ResetPasswordConfirm = () => {
    const [code, setCode] = useState('');
    const [error, setError] = useState(null);
    const [message, setMessage] = useState(null);
    const [password, setPassword] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        // check if username and email are stored in cookies
        const username = Cookies.get('forgot_password_username');
        const email = Cookies.get('forgot_password_email');
        e.preventDefault();
        setError(null);
        try {
            const api = baseApi();
            const response = await api.post('/auth/reset_forgotten_password_confirmation', { "verificationCode":code, "username": username, "email": email,"password":password }, { withCredentials: true });
            if (response.status === 201) {
                Cookies.remove('forgot_password_username');
                Cookies.remove('forgot_password_email');
                setMessage(response.data.message);
                setTimeout(() => navigate(ROUTES.LOGIN), 1500);
            }
        } catch (error) {
            setError(error.response?.data?.message || 'Something went wrong.');
        }
    }

    return (
        <AuthCard title="Set a New Password">
            <Form onSubmit={handleSubmit}>
                <Form.Group controlId="VerificationCode" className="mb-3">
                    <Form.Label>Verification Code</Form.Label>
                    <Form.Control
                        placeholder="Enter the code from the email"
                        type="text"
                        required
                        value={code}
                        maxLength={6}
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
                <Button type="submit" className="w-100 mb-3">Set New Password</Button>
                <div className="text-center">
                    Didn&apos;t get a code? <Link to={ROUTES.FORGOT_PASSWORD}>Request another one</Link>
                </div>
            </Form>
        </AuthCard>
    )
}

export default ResetPasswordConfirm;

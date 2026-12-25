import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Form from 'react-bootstrap/Form';
import Button from 'react-bootstrap/Button';
import AuthCard from '../AuthCard';
import ROUTES from '../../Routes';
import ErrorMessage from "../../components/common/ErrorMessage";
import SuccessMessage from "../../components/common/SuccessMessage";
import baseApi from '../../hooks/baseApi';
import Cookies from 'js-cookie';  

const ForgotPassword = () => {
    const [username, setUsername] = useState('');
    const [error, setError] = useState(null);
    const [message, setMessage] = useState(null);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        // The next page needs one of the two, so an old value of the other must go
        Cookies.set('forgot_password_username', username);
        Cookies.remove('forgot_password_email');
        setError(null);
        setMessage(null);
        try {
            const api = baseApi();
            const response = await api.post('/auth/reset_forgotten_password_request', { username: username }, { withCredentials: true });
            if (response.status === 201) {
                setMessage(response.data.message);
                setTimeout(() => navigate(ROUTES.RESET_PASSWORD_CONFIRM), 2000);
            }
        } catch (error) {
            const errorMessage = error.response?.data?.message || 'An error occurred! Please try again after some time.';
            console.error("Error: ", errorMessage);
            setError(errorMessage);
        }
    }

    return (
        <AuthCard title="Forgot Password?">
            <Form onSubmit={handleSubmit}>
                <p id="reset-help">We&apos;ll email you a code to set a new password.</p>
                <Form.Group controlId="Username" className="mb-3">
                    <Form.Label>Username</Form.Label>
                    <Form.Control
                        placeholder="Enter your username"
                        type="text"
                        required
                        value={username}
                        autoComplete="username"
                        aria-describedby="reset-help"
                        onChange={(e) => setUsername(e.target.value)}
                    />
                </Form.Group>
                {error && <ErrorMessage message={error} />}
                {message && <SuccessMessage message={message} />}
                <Button type="submit" className="w-100 mb-3">Request Code</Button>
                <div className="text-center">
                    Can&apos;t remember your username? <Link to={ROUTES.FORGOT_PASSWORD_EMAIL}>Use your email</Link><br />
                    Don&apos;t have an account? <Link to={ROUTES.SIGNUP}>Signup</Link> here!
                </div>
            </Form>
        </AuthCard>
    );
}

export default ForgotPassword;

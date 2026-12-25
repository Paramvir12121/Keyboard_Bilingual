import React, { useContext, useState } from "react";
import baseApi from "../hooks/baseApi";
import ErrorMessage from "../components/common/ErrorMessage";
import SuccessMessage from "../components/common/SuccessMessage";
import { useLocation, useNavigate } from "react-router-dom";
import { Context } from "../App";
import Form from 'react-bootstrap/Form';
import { errorText } from '../hooks/errorText';
import SubmitButton from '../components/common/SubmitButton';
import { startLocalSession } from "./localSession";
import Cookies from 'js-cookie';
import { Link } from 'react-router-dom';
import ROUTES from '../Routes';
import AuthCard from './AuthCard';

const Login = () => {
    const [, setSignedIn] = useContext(Context);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState(null);
    const [message, setMessage] = useState(null);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const { state } = useLocation();

    const handleSubmit = async (e) => {
        e.preventDefault();
        const name = username.trim(); // phone keyboards add a space after a suggested word
        if (loading) return; // Prevent multiple submissions

        setError(null);
        setMessage(null);
        setLoading(true);

        try {
            const api = baseApi();
            const response = await api.post('/auth/login', { username: name, password }, { withCredentials: true });
            if (response.data) {
                startLocalSession(response.data);
                setSignedIn(true);
                setMessage('Login successful');
                // Back to the page that asked for the login (see ProtectedRoutes.jsx)
                navigate(state?.returnTo || ROUTES.DASHBOARD, { replace: true });
            }
        } catch (error) {
            if (error.response?.data?.code === 'UserNotConfirmedException') {
                // Signed up but never entered the emailed code
                Cookies.set('signup_username', name, { expires: 1 });
                navigate(ROUTES.CONFIRM_EMAIL);
                return;
            }
            setError(errorText(error));
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthCard title="Login">
            <Form onSubmit={handleSubmit}>
                <Form.Group controlId="username" className="mb-3">
                    <Form.Label>Username</Form.Label>
                    <Form.Control
                        placeholder="Enter your username"
                        type="text"
                        value={username}
                        autoComplete="username"
                        onChange={(e) => setUsername(e.target.value)}
                        required
                        disabled={loading} // Disable input when loading
                    />
                </Form.Group>

                <Form.Group controlId="password" className="mb-3">
                    <Form.Label>Password</Form.Label>
                    <Form.Control
                        placeholder="Enter your password"
                        type="password"
                        value={password}
                        autoComplete="current-password"
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        disabled={loading} // Disable input when loading
                    />
                </Form.Group>

                {error && <ErrorMessage message={error} />}
                {message && <SuccessMessage message={message} />}
                <br />
                <SubmitButton loading={loading} loadingText="Logging in...">Login</SubmitButton>
                <div className="text-center">
                    <Link to={ROUTES.FORGOT_PASSWORD}>Forgot Password?</Link><br />
                    Don't have an account? <Link to={ROUTES.SIGNUP}>Signup</Link> here!
                </div>
            </Form>
        </AuthCard>
    );
};

export default Login;

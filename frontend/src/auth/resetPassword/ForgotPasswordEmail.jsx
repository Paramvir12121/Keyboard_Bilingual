import React,{useState} from 'react'
import Cookies from 'js-cookie'
import baseApi from '../../hooks/baseApi';
import {Link} from 'react-router-dom';
import Form from 'react-bootstrap/Form';
import Button from 'react-bootstrap/Button';
import AuthCard from '../AuthCard';
import ROUTES from '../../Routes';
import { useNavigate } from "react-router-dom";
import ErrorMessage from "../../components/common/ErrorMessage";
import SucessMessage from "../../components/common/SuccessMessage";
// import Cookies from 'js-cookie';

const ForgotPasswordEmail = () => {
    const [email, setEmail] = useState('');
    const [error, setError] = useState(null);
    const [message, setMessage] = useState(null);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        // The next page needs one of the two, so an old value of the other must go
        Cookies.set('forgot_password_email', email);
        Cookies.remove('forgot_password_username');
        setError(null);
        setMessage(null);
        try {
            const api = baseApi();
            const response = await api.post('/auth/reset_forgotten_password_request', {email: email}, {withCredentials: true});
            if (response.status === 201) {
                setMessage(response.data.message);
                setTimeout(() => navigate(ROUTES.RESET_PASSWORD_CONFIRM), 2000);
            }
        } catch (error) {
            setError(error.response?.data?.message || 'An error occurred! Please try again after some time.');
    }
}
  return (
    <AuthCard title="Forgot Password?">
        <Form onSubmit={handleSubmit}>
            <p id="reset-help">We&apos;ll email you a code to set a new password.</p>
            <Form.Group controlId="Email" className="mb-3">
                <Form.Label>Email</Form.Label>
                <Form.Control
                    placeholder="Enter your email"
                    type="email"
                    required
                    value={email}
                    autoComplete="email"
                    aria-describedby="reset-help"
                    onChange={(e) => setEmail(e.target.value)}
                />
            </Form.Group>
            {error ? <ErrorMessage message={error} /> : message && <SucessMessage message={message} />}
            <Button type="submit" className="w-100 mb-3">Request Code</Button>
            <div className="text-center">
                Know your username? <Link to={ROUTES.FORGOT_PASSWORD}>Use it instead</Link><br />
                Don&apos;t have an account? <Link to={ROUTES.SIGNUP}>Signup</Link> here!
            </div>
        </Form>
    </AuthCard>
  )
}

export default ForgotPasswordEmail
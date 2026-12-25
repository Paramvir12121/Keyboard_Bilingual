import React, { useState } from 'react';
import Cookies from 'js-cookie';
import baseApi from '../../hooks/baseApi';
import { Link } from 'react-router-dom';
import Form from 'react-bootstrap/Form';
import Card from 'react-bootstrap/Card';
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
        <>
        <Card className="shadow p-4">
            <div className='text-center'>
            <h3>Reset Password Confirmation</h3>
            </div>
            <div className="row mb-3 text-center">
                <div className="col-3"></div>
                <Form className="col-6" onSubmit={handleSubmit}>
                    <Form.Group controlId="VerificationCode">
                        <Form.Control 
                            placeholder="Enter Verification Code" 
                            type="text" 
                            value={code} 
                            maxLength={6}
                            autoComplete="one-time-code" 
                            onChange={(e) => setCode(e.target.value)} 
                        />
                    </Form.Group>
                    <br />
                    <Form.Group controlId="Password">
                        <Form.Control 
                            placeholder="Enter new password" 
                            type="password" 
                            autoComplete="new-password" 
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </Form.Group>
                    <Card.Footer>
                        Don't have an account? <Link to="/signup">Signup</Link> here!
                    </Card.Footer>
                    <button type="submit">Submit Code</button>
                    {error ? <ErrorMessage message={error} /> : message && <SuccessMessage message={message} />}
                </Form>
                <div className="col-3"></div>
            </div>
            </Card>
        </>
    )
}

export default ResetPasswordConfirm;

import React, { useState } from 'react';
import { flushSync } from 'react-dom';
import baseApi from "../hooks/baseApi";
import { useNavigate } from 'react-router-dom';
import Cookies from 'js-cookie';
import Form from 'react-bootstrap/Form';
import Button from 'react-bootstrap/Button';
import { Link } from 'react-router-dom';
import ROUTES from '../Routes';
import AuthCard from './AuthCard';
import { PASSWORD_RULES, isValidPassword } from './passwordRules';
import ErrorMessage from '../components/common/ErrorMessage';
import SuccessMessage from '../components/common/SuccessMessage';
import Spinner from 'react-bootstrap/Spinner';

const FIELDS = [
    { name: 'email', label: 'Email', type: 'email', placeholder: 'Enter your email', autoComplete: 'email' },
    { name: 'username', label: 'Username', type: 'text', placeholder: 'Enter your username', autoComplete: 'username' },
    { name: 'password', label: 'Password', type: 'password', placeholder: 'Enter your password', autoComplete: 'new-password', hint: PASSWORD_RULES },
];

/** The messages for the wrong fields, in the order of the form. */
const validate = ({ email, username, password }) => {
    const errors = {};
    if (!/\S+@\S+\.\S+/.test(email)) {
        errors.email = 'Please enter a valid email address.';
    }
    if (username.length < 3) {
        errors.username = 'Username must be at least 3 characters long.';
    }
    if (!isValidPassword(password)) {
        errors.password = 'Password must be at least 8 characters, including one uppercase letter, one lowercase letter, and one number.';
    }
    return errors;
};

const Signup = () => {
    const [formData, setFormData] = useState({
        email: '',
        username: '',
        password: ''
    });

    const [formErrors, setFormErrors] = useState({});
    const [errorMessage, setErrorMessage] = useState('');
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSignup = async (e) => {
        e.preventDefault();
        setErrorMessage('');
        setMessage('');

        const errors = validate(formData);
        // flushSync: the message has to be there when the field gets the focus, to be read out with it
        flushSync(() => setFormErrors(errors));
        const [firstWrongField] = Object.keys(errors);
        if (firstWrongField) {
            e.target.elements[firstWrongField].focus();
            return;
        }

        setLoading(true);

        try {
            const api = baseApi();
            const response = await api.post('/auth/signup', formData, { withCredentials: true });
            if (response.data) {
                Cookies.set('signup_username', formData.username, { expires: 1 });
                setMessage(response.data.message);
                setTimeout(() => {
                    navigate(ROUTES.CONFIRM_EMAIL);
                }, 2000);
            }
        } catch (error) {
            setErrorMessage(error.response?.data?.message || 'An error occurred during signup. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthCard title="Signup">
            <Form noValidate onSubmit={handleSignup}>
                {FIELDS.map(({ name, label, hint, ...field }) => {
                    const error = formErrors[name];
                    const showHint = hint && !error;
                    return (
                        <Form.Group controlId={name} className="mb-3" key={name}>
                            <Form.Label>{label}</Form.Label>
                            <Form.Control
                                {...field}
                                name={name}
                                value={formData[name]}
                                onChange={handleChange}
                                isInvalid={!!error}
                                aria-invalid={!!error}
                                aria-describedby={error || showHint ? `${name}-message` : undefined}
                            />
                            {showHint && <Form.Text id={`${name}-message`}>{hint}</Form.Text>}
                            {error && (
                                <Form.Control.Feedback type="invalid" id={`${name}-message`}>{error}</Form.Control.Feedback>
                            )}
                        </Form.Group>
                    );
                })}

                {errorMessage && <ErrorMessage message={errorMessage} />}
                {message && <SuccessMessage message={message} />}
                <br />
                <Button type="submit" variant="primary" className="w-100 mb-3" disabled={loading}>
                    {loading ? (
                        <>
                            <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" />
                            {' '}Loading...
                        </>
                    ) : 'Signup'}
                </Button>

                <p className="text-center">
                    Already have an account? <Link to={ROUTES.LOGIN}>Login Here!</Link>
                </p>
            </Form>
        </AuthCard>
    );
};

export default Signup;

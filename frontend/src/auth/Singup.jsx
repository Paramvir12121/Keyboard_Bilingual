import React, { useState } from 'react';
import { flushSync } from 'react-dom';
import baseApi from "../hooks/baseApi";
import { useNavigate } from 'react-router-dom';
import Cookies from 'js-cookie';
import Form from 'react-bootstrap/Form';
import { errorText } from '../hooks/errorText';
import SubmitButton from '../components/common/SubmitButton';
import { Link } from 'react-router-dom';
import ROUTES from '../Routes';
import AuthCard from './AuthCard';
import { PASSWORD_ERROR, PASSWORD_RULES, isValidPassword } from './passwordRules';
import ErrorMessage from '../components/common/ErrorMessage';
import SuccessMessage from '../components/common/SuccessMessage';

const FIELDS = [
    { name: 'email', label: 'Email', type: 'email', placeholder: 'Enter your email', autoComplete: 'email', maxLength: 120 },
    { name: 'username', label: 'Username', type: 'text', placeholder: 'Enter your username', autoComplete: 'username', maxLength: 80 },
    { name: 'password', label: 'Password', type: 'password', placeholder: 'Enter your password', autoComplete: 'new-password', hint: PASSWORD_RULES },
];

// What the server answers with a 409, and the field it is about
const TAKEN = { 'Email already exists.': 'email', 'Username already exists.': 'username' };

/** The messages for the wrong fields, in the order of the form. */
const validate = ({ email, username, password }) => {
    const errors = {};
    if (!/\S+@\S+\.\S+/.test(email)) {
        errors.email = 'Please enter a valid email address.';
    }
    if (username.length < 3) {
        errors.username = 'Username must be at least 3 characters long.';
    } else if (/\s/.test(username)) {
        errors.username = "Username can't contain spaces.";
    }
    if (!isValidPassword(password)) {
        errors.password = PASSWORD_ERROR;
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

        const form = e.target;
        const showErrors = (errors) => {
            // flushSync: the message has to be there when the field gets the focus, to be read out with it
            flushSync(() => setFormErrors(errors));
            const [firstWrongField] = Object.keys(errors);
            if (firstWrongField) form.elements[firstWrongField].focus();
            return !!firstWrongField;
        };
        // Phone keyboards add a space after a suggested word
        const signup = { ...formData, email: formData.email.trim(), username: formData.username.trim() };
        if (showErrors(validate(signup))) return;

        setLoading(true);

        try {
            const api = baseApi();
            const response = await api.post('/auth/signup', signup, { withCredentials: true });
            if (response.data) {
                Cookies.set('signup_username', signup.username, { expires: 1 });
                setMessage(response.data.message);
                setTimeout(() => {
                    navigate(ROUTES.CONFIRM_EMAIL);
                }, 2000);
            }
        } catch (error) {
            setLoading(false);
            const text = errorText(error);
            if (TAKEN[text]) showErrors({ [TAKEN[text]]: text });
            else setErrorMessage(text);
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
                <SubmitButton loading={loading} loadingText="Signing up...">Signup</SubmitButton>

                <p className="text-center">
                    Already have an account? <Link to={ROUTES.LOGIN}>Login Here!</Link>
                </p>
            </Form>
        </AuthCard>
    );
};

export default Signup;

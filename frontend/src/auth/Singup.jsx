import React, { useState } from 'react';
import baseApi from "../hooks/baseApi";
import { useNavigate } from 'react-router-dom';
import Cookies from 'js-cookie';
import Form from 'react-bootstrap/Form';
import useFormErrors from '../hooks/useFormErrors';
import { errorText } from '../hooks/errorText';
import FormField from '../components/common/FormField';
import SubmitButton from '../components/common/SubmitButton';
import { Link } from 'react-router-dom';
import ROUTES from '../Routes';
import AuthCard from './AuthCard';
import { PASSWORD_ERROR, PASSWORD_RULES, isValidPassword } from './passwordRules';
import ErrorMessage from '../components/common/ErrorMessage';

const FIELDS = [
    { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', maxLength: 120 },
    { name: 'username', label: 'Username', type: 'text', autoComplete: 'username', autoCapitalize: 'none', maxLength: 80 },
    { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', help: PASSWORD_RULES },
];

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

    const [formErrors, showErrors] = useFormErrors();
    const [errorMessage, setErrorMessage] = useState('');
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

        const form = e.target;
        // Phone keyboards add a space after a suggested word
        const signup = { ...formData, email: formData.email.trim(), username: formData.username.trim() };
        if (showErrors(form, validate(signup))) return;

        setLoading(true);

        try {
            const api = baseApi();
            const response = await api.post('/auth/signup', signup, { withCredentials: true });
            if (response.data) {
                Cookies.set('signup_username', signup.username, { expires: 1 });
                navigate(ROUTES.CONFIRM_EMAIL, { state: { notice: response.data.message } });
            }
        } catch (error) {
            setLoading(false);
            const field = error.response?.data?.field; // which one is taken
            if (field) showErrors(form, { [field]: errorText(error) });
            else setErrorMessage(errorText(error));
        }
    };

    return (
        <AuthCard title="Sign Up">
            <Form noValidate onSubmit={handleSignup}>
                {FIELDS.map(({ name, ...field }) => (
                    <FormField
                        key={name}
                        id={name}
                        name={name}
                        value={formData[name]}
                        onChange={handleChange}
                        error={formErrors[name]}
                        {...field}
                    />
                ))}

                <ErrorMessage message={errorMessage} />
                <SubmitButton loading={loading} loadingText="Signing up...">Sign Up</SubmitButton>

                <p className="text-center">
                    Already have an account? <Link to={ROUTES.LOGIN}>Log In</Link>
                </p>
            </Form>
        </AuthCard>
    );
};

export default Signup;

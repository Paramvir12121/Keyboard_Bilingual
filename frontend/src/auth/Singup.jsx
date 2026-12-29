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
import { MIN_AGE, TERMS_VERSION, legalReady } from '../pages/legal/details';
import { rich, t } from '../i18n/language';

const FIELDS = [
    { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', maxLength: 120 },
    { name: 'username', label: 'Username', type: 'text', autoComplete: 'username', autoCapitalize: 'none', maxLength: 80 },
    { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', help: PASSWORD_RULES },
];

/** The messages for the wrong fields, in the order of the form. */
const validate = ({ email, username, password }, accepted) => {
    const errors = {};
    if (!/\S+@\S+\.\S+/.test(email)) {
        errors.email = t('Please enter a valid email address.');
    }
    if (username.length < 3) {
        errors.username = t('Username must be at least 3 characters long.');
    } else if (/\s/.test(username)) {
        errors.username = t("Username can't contain spaces.");
    }
    if (!isValidPassword(password)) {
        errors.password = t(PASSWORD_ERROR);
    }
    if (legalReady && !accepted) {
        errors.terms = t('Please tick the box to sign up.');
    }
    return errors;
};

const Signup = () => {
    const [formData, setFormData] = useState({
        email: '',
        username: '',
        password: ''
    });

    const [accepted, setAccepted] = useState(false);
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
        if (showErrors(form, validate(signup, accepted))) return;
        if (legalReady) signup.acceptedTerms = TERMS_VERSION;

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
        <AuthCard title={t('Sign Up')}>
            <Form noValidate onSubmit={handleSignup}>
                {FIELDS.map(({ name, label, help, ...field }) => (
                    <FormField
                        key={name}
                        id={name}
                        name={name}
                        label={t(label)}
                        help={help && t(help)}
                        value={formData[name]}
                        onChange={handleChange}
                        error={formErrors[name]}
                        {...field}
                    />
                ))}

                {legalReady && (
                    <Form.Group className="mb-3">
                        {/* New tabs, so that the form keeps what was typed */}
                        <Form.Check
                            id="terms"
                            name="terms"
                            checked={accepted}
                            onChange={(e) => setAccepted(e.target.checked)}
                            isInvalid={!!formErrors.terms}
                            aria-invalid={!!formErrors.terms}
                            aria-describedby={formErrors.terms ? 'terms-message' : undefined}
                            label={<>{rich('I’m {MIN_AGE} or older, and I accept the {terms} and the {policy}.', { MIN_AGE, terms: <Link to={ROUTES.TERMS} target="_blank">{rich('Terms of Use{span}', { span: <span className="visually-hidden">{' '}{t('(opens in a new tab)')}</span> })}</Link>, policy: <Link to={ROUTES.PRIVACY} target="_blank">{rich('Privacy Policy{span}', { span: <span className="visually-hidden">{' '}{t('(opens in a new tab)')}</span> })}</Link> })}</>}
                        />
                        {formErrors.terms && <div className="invalid-feedback d-block" id="terms-message">{formErrors.terms}</div>}
                    </Form.Group>
                )}

                <ErrorMessage message={errorMessage} />
                <SubmitButton loading={loading} loadingText={t('Signing up...')}>{t('Sign Up')}</SubmitButton>

                <p className="text-center">
                    {rich('Already have an account? {link}', { link: <Link to={ROUTES.LOGIN}>{t('Log In')}</Link> })}
                </p>
            </Form>
        </AuthCard>
    );
};

export default Signup;

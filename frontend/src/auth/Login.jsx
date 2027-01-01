import { useContext, useState } from "react";
import baseApi from "../hooks/baseApi";
import ErrorMessage from "../components/common/ErrorMessage";
import SuccessMessage from "../components/common/SuccessMessage";
import { useLocation, useNavigate } from "react-router-dom";
import { Context } from "../App";
import Form from 'react-bootstrap/Form';
import { errorText } from '../hooks/errorText';
import FormField from '../components/common/FormField';
import SubmitButton from '../components/common/SubmitButton';
import { startLocalSession } from "./localSession";
import { hasUnsaved, sendUnsaved } from '../hooks/unsaved';
import Cookies from 'js-cookie';
import { Link } from 'react-router-dom';
import ROUTES from '../Routes';
import AuthCard from './AuthCard';
import { forgetChoice, languageForLogin, rich, setLanguage, t } from '../i18n/language';

const Login = () => {
    const [, setSignedIn] = useContext(Context);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const { state } = useLocation();

    const handleSubmit = async (e) => {
        e.preventDefault();
        const name = username.trim(); // phone keyboards add a space after a suggested word
        if (loading) return; // Prevent multiple submissions

        setError(null);
        setLoading(true);

        try {
            const api = baseApi();
            const response = await api.post('/auth/login', { username: name, password, ...languageForLogin() }, { withCredentials: true });
            if (response.data) {
                startLocalSession(response.data);
                forgetChoice(); // the account has it now
                await sendUnsaved(response.data.username);
                await setLanguage(response.data.language);
                setSignedIn(true);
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
        <AuthCard title={t('Log In')}>
            {!error && <SuccessMessage message={state?.notice} />}
            {!error && state?.returnTo && (
                <p className="text-center">
                    {t('Please log in to continue.')}{hasUnsaved() && ` ${t('What you typed last is saved as soon as you do.')}`}
                </p>
            )}
            <Form onSubmit={handleSubmit}>
                <FormField
                    id="username"
                    label={t('Username')}
                    required
                    autoComplete="username"
                    autoCapitalize="none"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={loading}
                />
                <FormField
                    id="password"
                    label={t('Password')}
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                />

                <ErrorMessage message={error} />
                <SubmitButton loading={loading} loadingText={t('Logging in...')}>{t('Log In')}</SubmitButton>
                <div className="text-center">
                    <Link to={ROUTES.FORGOT_PASSWORD} className="d-block">{t('Forgot your password?')}</Link>
                    {rich("Don't have an account? {link}", { link: <Link to={ROUTES.SIGNUP}>{t('Sign Up')}</Link> })}
                </div>
            </Form>
        </AuthCard>
    );
};

export default Login;

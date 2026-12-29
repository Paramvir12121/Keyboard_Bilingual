import React, { useState } from 'react';
import Cookies from 'js-cookie';
import baseApi from '../../hooks/baseApi';
import { Link } from 'react-router-dom';
import Form from 'react-bootstrap/Form';
import { errorText } from '../../hooks/errorText';
import SubmitButton from '../../components/common/SubmitButton';
import FormField from '../../components/common/FormField';
import { accountFrom } from '../accountFrom';
import { cleanCode } from '../cleanCode';
import AuthCard from '../AuthCard';
import { PASSWORD_ERROR, PASSWORD_RULES, isValidPassword } from '../passwordRules';
import { useLocation, useNavigate } from "react-router-dom";
import ErrorMessage from "../../components/common/ErrorMessage";
import SuccessMessage from "../../components/common/SuccessMessage";
import ROUTES from "../../Routes";
import { rich, t } from '../../i18n/language';

const ResetPasswordConfirm = () => {
    const [code, setCode] = useState('');
    const [error, setError] = useState(null);
    const { state } = useLocation(); // says that the code is on its way
    const [password, setPassword] = useState('');
    const [sending, setSending] = useState(false);
    // Remembered from the page before. Gone on another device, or after the browser was closed.
    const [remembered] = useState(() => ({
        username: Cookies.get('forgot_password_username'),
        email: Cookies.get('forgot_password_email'),
    }));
    const isRemembered = !!(remembered.username || remembered.email);
    const [account, setAccount] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        if (!isValidPassword(password)) { // before sending, because the code only allows a few attempts
            setError(t(PASSWORD_ERROR));
            return;
        }
        setSending(true);
        const user = isRemembered ? remembered : accountFrom(account);
        try {
            const response = await baseApi().post('/auth/reset_forgotten_password_confirmation', {
                ...user, verificationCode: cleanCode(code), password,
            });
            Cookies.remove('forgot_password_username');
            Cookies.remove('forgot_password_email');
            navigate(ROUTES.LOGIN, { state: { notice: response.data.message } });
        } catch (error) {
            setError(errorText(error));
            setSending(false);
        }
    }

    return (
        <AuthCard title={t('Set a New Password')}>
            {state?.notice && !error && <SuccessMessage message={state.notice} />}
            <Form onSubmit={handleSubmit}>
                {!isRemembered && (
                    <FormField
                        id="Account"
                        label={t('Username or Email')}
                        required
                        autoComplete="username"
                        autoCapitalize="none"
                        value={account}
                        onChange={(e) => setAccount(e.target.value)}
                    />
                )}
                <FormField
                    id="VerificationCode"
                    label={t('Verification Code')}
                    required
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                />
                <FormField
                    id="Password"
                    label={t('New Password')}
                    help={PASSWORD_RULES}
                    type="password"
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
                <ErrorMessage message={error} />
                <SubmitButton loading={sending} loadingText={t('Saving...')}>{t('Set New Password')}</SubmitButton>
                <div className="text-center">
                    {rich("Didn't get a code? {link}", { link: <Link to={ROUTES.FORGOT_PASSWORD}>{t('Request a new one')}</Link> })}
                </div>
            </Form>
        </AuthCard>
    )
}

export default ResetPasswordConfirm;

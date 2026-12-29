import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import ErrorMessage from '../../components/common/ErrorMessage';
import SuccessMessage from '../../components/common/SuccessMessage';
import baseApi from '../../hooks/baseApi';
import Cookies from 'js-cookie';
import ROUTES from '../../Routes'; // Importing ROUTES for navigation
import AuthCard from '../AuthCard';
import Button from 'react-bootstrap/Button';
import { errorText } from '../../hooks/errorText';
import FormField from '../../components/common/FormField';
import { cleanCode } from '../cleanCode';
import Form from 'react-bootstrap/Form';
import { t } from '../../i18n/language';

const ConfirmEmail = () => {
    const [error, setError] = useState(''); // Error state
    const { state } = useLocation();
    const [message, setMessage] = useState(state?.notice || ''); // from signup
    // Empty if the cookie from signup is gone, e.g. on another device
    const [username, setUsername] = useState(Cookies.get('signup_username') || '');
    const [verificationCode, setVerificationCode] = useState('');
    const [sending, setSending] = useState(false);
    const navigate = useNavigate();

    const send = async (path, body) => {
        setError(''); // Clear previous messages
        setMessage('');
        setSending(true);
        try {
            const response = await baseApi().post(path, body);
            return response.data;
        } catch (error) {
            setError(errorText(error));
            return null;
        } finally {
            setSending(false);
        }
    };

    const handleResendCode = async () => {
        const data = await send('/auth/signup_resend_code', { username: username.trim() });
        if (data) setMessage(data.message);
    };

    const handleConfirmEmail = async (e) => {
        e.preventDefault();
        const data = await send('/auth/signup_confirmation', {
            username: username.trim(),
            verificationCode: cleanCode(verificationCode),
        });
        if (data) {
            Cookies.remove('signup_username');
            navigate(ROUTES.LOGIN, { state: { notice: data.message } });
        }
    };

    return (
        <AuthCard title={t('Confirm Your Email')}>
            {message && <SuccessMessage message={message} />}
            <Form onSubmit={handleConfirmEmail}>
                <FormField
                    id="username"
                    label={t('Username')}
                    required
                    autoComplete="username"
                    autoCapitalize="none"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                />
                <FormField
                    id="verificationCode"
                    label={t('Verification Code')}
                    help={t("It's in the email we sent you. If it doesn't arrive within a few minutes, check your spam folder or request a new code.")}
                    required
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                />
                <ErrorMessage message={error} />

                <div className="d-flex justify-content-center gap-2 mt-3">
                    <Button type="submit" size="sm" className="w-auto" disabled={sending}>{t('Confirm Email')}</Button>
                    <Button onClick={handleResendCode} size="sm" variant="secondary" className="w-auto" disabled={sending || !username.trim()}>{t('Send a New Code')}</Button>
                </div>
            </Form>
        </AuthCard>
    );
};

export default ConfirmEmail;

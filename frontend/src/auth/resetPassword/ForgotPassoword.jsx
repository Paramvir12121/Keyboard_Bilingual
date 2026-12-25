import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Cookies from 'js-cookie';
import Form from 'react-bootstrap/Form';
import AuthCard from '../AuthCard';
import { accountFrom } from '../accountFrom';
import ErrorMessage from '../../components/common/ErrorMessage';
import FormField from '../../components/common/FormField';
import SubmitButton from '../../components/common/SubmitButton';
import baseApi from '../../hooks/baseApi';
import { errorText } from '../../hooks/errorText';
import ROUTES from '../../Routes';

const ForgotPassword = () => {
    const [name, setName] = useState('');
    const [error, setError] = useState(null);
    const [sending, setSending] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        const account = accountFrom(name);
        setError(null);
        setSending(true);
        try {
            const response = await baseApi().post('/auth/reset_forgotten_password_request', account);
            // The next page needs one of the two, so an old value of the other must go
            ['username', 'email'].forEach((key) => {
                if (account[key]) Cookies.set(`forgot_password_${key}`, account[key]);
                else Cookies.remove(`forgot_password_${key}`);
            });
            navigate(ROUTES.RESET_PASSWORD_CONFIRM, { state: { notice: response.data.message } });
        } catch (error) {
            setError(errorText(error));
            setSending(false);
        }
    };

    return (
        <AuthCard title="Reset Your Password">
            <Form onSubmit={handleSubmit}>
                <FormField
                    id="Account"
                    label="Username or Email"
                    help="We'll email you a code to set a new password."
                    required
                    autoComplete="username"
                    autoCapitalize="none"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                />
                <ErrorMessage message={error} />
                <SubmitButton loading={sending} loadingText="Sending...">Email Me a Code</SubmitButton>
                <div className="text-center">
                    Don&apos;t have an account? <Link to={ROUTES.SIGNUP}>Sign Up</Link>
                </div>
            </Form>
        </AuthCard>
    );
};

export default ForgotPassword;

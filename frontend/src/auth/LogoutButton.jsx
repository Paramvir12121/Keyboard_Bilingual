import React, { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Context } from '../App';
import ROUTES from '../Routes';
import { Button } from 'react-bootstrap';
import baseApi from '../hooks/baseApi';
import { clearLocalSession } from './localSession';
import { t } from '../i18n/language';

const LogoutButton = () => {
    const [, setSignedIn] = useContext(Context);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleLogout = async () => {
        setLoading(true);
        setError('');
        try {
            await baseApi().post('/auth/logout');
        } catch (err) {
            // The account is still open on this browser, so don't pretend otherwise
            setError(t("Couldn't log you out. Check your connection and try again."));
            setLoading(false);
            return;
        }
        clearLocalSession();
        // Finish this first, or ProtectedRoute would lead the next login back to this page
        await navigate(ROUTES.LOGIN, { flushSync: true });
        setSignedIn(false);
    };

    return (
        <div className="text-center">
            <Button variant="secondary" className="px-3 small-logout-btn" onClick={handleLogout} disabled={loading}>
                {loading ? t('Logging out...') : t('Log Out')}
            </Button>
            {error && <p className="text-danger small mt-2 mb-0 px-2" role="alert">{error}</p>}
        </div>
    );
};

export default LogoutButton;

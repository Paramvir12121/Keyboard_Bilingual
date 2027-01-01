import Cookies from 'js-cookie';
import { rememberSettings } from '../hooks/settingsStore';

// What this browser remembers about the user, for display only. The session that actually
// grants access is an HttpOnly cookie that only the server can create or end.

// As long as the server keeps a session (PERMANENT_SESSION_LIFETIME in backend/main.py)
const SESSION_DAYS = 30;
// The last two come from older versions of the app
const USER_COOKIES = ['signedIn', 'username', 'email', 'settings', 'completePercentage'];

/** Sent by hooks/baseApi.jsx when the server has ended the session; App.jsx listens. */
export const SESSION_EXPIRED_EVENT = 'session-expired';

export const clearLocalSession = () => {
    USER_COOKIES.forEach((name) => Cookies.remove(name));
    localStorage.removeItem('signedIn');
    sessionStorage.clear();
    rememberSettings(null);
};

const DAY = 24 * 60 * 60 * 1000;
let renewedAt = 0;

const remember = (values) => {
    Object.entries(values).forEach(([name, value]) => Cookies.set(name, value, { expires: SESSION_DAYS, sameSite: 'Lax' }));
    renewedAt = Date.now();
};

export const startLocalSession = ({ username, email }) => {
    clearLocalSession(); // the previous user's settings must not carry over
    remember({ signedIn: 'true', username, email });
};

/** The server keeps the session of someone who comes back, so this browser has to remember it as long. */
export const renewLocalSession = () => {
    if (Date.now() - renewedAt < DAY || Cookies.get('signedIn') !== 'true') return;
    remember({ signedIn: 'true', username: Cookies.get('username') || '', email: Cookies.get('email') || '' });
};

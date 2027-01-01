import axios from 'axios';
import { SESSION_EXPIRED_EVENT, renewLocalSession } from '../auth/localSession';

const PRODUCTION_API = 'https://backend-service-4r3uedulzq-ue.a.run.app';

// In the Docker image, entrypoint.sh writes the real address into env-config.js.
// Everywhere else that file still holds its %VITE_API_URL% placeholder.
const getBaseURL = () => {
    const configured = window._env_?.VITE_API_URL;
    if (configured && !configured.includes('%')) return configured;
    return import.meta.env.VITE_API_URL
        || (import.meta.env.DEV ? 'http://localhost:5000' : PRODUCTION_API);
};

const api = axios.create({
    baseURL: getBaseURL(),
    withCredentials: true,
    timeout: 30000, // the server can take a while to start after a quiet period
    headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
    },
});

// A 401 means the server no longer knows this browser, whatever the signedIn cookie says.
// The exception is the login form, where it means the password was wrong.
api.interceptors.response.use(
    (response) => {
        renewLocalSession();
        return response;
    },
    (error) => {
        if (error.response?.status === 401 && error.config?.url !== '/auth/login') {
            window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
        }
        return Promise.reject(error);
    }
);

const baseApi = () => api;

export default baseApi;

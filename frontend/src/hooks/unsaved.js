import Cookies from 'js-cookie';
import baseApi from './baseApi';

// Results that couldn't be saved because the login had expired. They wait in this browser for the next
// login of the same user: [{ user, method, url, data, at }]
const STORED = 'unsavedResults';
const MOST = 50;

const ageOf = ({ at }) => Math.max(0, Math.round((Date.now() - at) / 1000));
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(STORED)) || [];
  } catch {
    return []; // blocked by the browser, or not ours
  }
};
const write = (requests) => {
  try {
    if (requests.length) localStorage.setItem(STORED, JSON.stringify(requests.slice(-MOST)));
    else localStorage.removeItem(STORED);
  } catch { /* then they are lost, as they would be without this */ }
};

/** What useSave can send now, or keep for later. */
export const savedLater = (method, url, data) => ({ user: Cookies.get('username'), method, url, data, at: Date.now() });
export const send = ({ method, url, data }) => baseApi().request({ method, url, data });

export const keepForLogin = (requests) => write([...read(), ...requests]);
export const hasUnsaved = () => read().length > 0;
export const forgetUnsaved = (user) => write(read().filter((request) => request.user !== user));

/** After a login: sends what this user typed before. Whatever can't be sent now waits for the next login. */
export const sendUnsaved = async (user) => {
  for (const request of read().filter((candidate) => candidate.user === user)) {
    try {
      // With the age, the server doesn't go back in a story that was continued elsewhere since
      await send(request.method === 'put' ? { ...request, data: { ...request.data, age: ageOf(request) } } : request);
    } catch (error) {
      console.error('Could not save an earlier result:', error);
      if (![400, 404].includes(error.response?.status)) return; // the server would refuse these again
    }
    const [, ...rest] = read().filter((candidate) => candidate.user === user);
    write([...read().filter((candidate) => candidate.user !== user), ...rest]);
  }
};

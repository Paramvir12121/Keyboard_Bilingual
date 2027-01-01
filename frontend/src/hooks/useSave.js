import { useRef, useState } from 'react';
import { keepForLogin, send } from './unsaved';

/**
 * Sends results to the server one after another, each only once. Goes on after the user has left the
 * page, so that a result isn't lost. SaveError shows what went wrong.
 *
 * `save` takes what savedLater returns, which also survives an expired login, or a function.
 */
const useSave = () => {
  const queue = useRef([]);
  const busy = useRef(false);
  const [state, setState] = useState({ error: null, saving: false });

  const run = async (retries = 3) => {
    if (busy.current || !queue.current.length) return;
    busy.current = true;
    setState((previous) => ({ ...previous, saving: true }));
    try {
      while (queue.current.length) {
        const [next] = queue.current;
        await (typeof next === 'function' ? next() : send(next));
        queue.current.shift();
      }
      setState({ error: null, saving: false });
    } catch (error) {
      console.error('Could not save:', error);
      const status = error.response?.status;
      if ([400, 404].includes(status)) queue.current.shift(); // the server would refuse it again
      if (status === 401) keepForLogin(queue.current.splice(0).filter((request) => typeof request !== 'function'));
      setState({ error, saving: false });
      // Only when nothing was sent, or it could be saved twice
      if (error.code === 'ERR_NETWORK') {
        if (!navigator.onLine) window.addEventListener('online', () => run(), { once: true });
        else if (retries > 0) setTimeout(() => run(retries - 1), 2000); // 'online' can come too early
      }
    } finally {
      busy.current = false;
    }
  };

  return {
    ...state,
    canRetry: queue.current.length > 0,
    isPending: () => queue.current.length > 0,
    retry: () => run(),
    save: (request) => {
      queue.current.push(request);
      run();
    },
  };
};

export default useSave;

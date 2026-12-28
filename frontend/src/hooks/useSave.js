import { useRef, useState } from 'react';

/**
 * Sends results to the server one after another, each only once. Goes on after the user has left the
 * page, so that a result isn't lost. SaveError shows what went wrong.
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
        await queue.current[0]();
        queue.current.shift();
      }
      setState({ error: null, saving: false });
    } catch (error) {
      console.error('Could not save:', error);
      if (error.response?.status === 400) queue.current.shift(); // the server would refuse it again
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

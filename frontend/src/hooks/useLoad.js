import { useEffect, useState } from 'react';

const LOADING = { data: null, error: null };

/**
 * Loads what a page shows, when it opens and again when something in `dependencies` changes.
 * `reload` is for the button of LoadError.
 */
const useLoad = (load, dependencies = []) => {
  const [state, setState] = useState(LOADING);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true; // false once the user has moved on
    setState(LOADING);
    load()
      .then((data) => isCurrent && setState({ data, error: null }))
      .catch((error) => {
        console.error('Could not load the page:', error);
        if (isCurrent) setState({ data: null, error });
      });
    return () => { isCurrent = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- load is new for every render: the caller says what it depends on
  }, [...dependencies, attempt]);

  return { ...state, reload: () => setAttempt((count) => count + 1) };
};

export default useLoad;

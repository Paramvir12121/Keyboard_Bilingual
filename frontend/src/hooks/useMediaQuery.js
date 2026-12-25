import { useCallback, useSyncExternalStore } from 'react';

/** Whether a CSS media query applies right now, also after turning a phone or resizing the window. */
const useMediaQuery = (query) => {
  const subscribe = useCallback((onChange) => {
    const list = window.matchMedia(query);
    list.addEventListener('change', onChange);
    return () => list.removeEventListener('change', onChange);
  }, [query]);

  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
};

export default useMediaQuery;

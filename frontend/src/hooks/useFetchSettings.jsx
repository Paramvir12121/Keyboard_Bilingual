// useFetchSettings.js

import { useState, useEffect } from 'react';
import baseApi from './baseApi';
import Cookies from 'js-cookie';

// fetchSettings and updateSettings return the settings, or throw if the request fails.
const useFetchSettings = (shouldFetchOnMount = true) => {
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState(null);

  const api = baseApi();

  const run = async (request) => {
    setError(null);
    try {
      const { data } = await request();
      Cookies.set('settings', JSON.stringify(data), { expires: 365 });
      setSettings(data);
      return data;
    } catch (err) {
      setError(err);
      throw err;
    }
  };

  const fetchSettings = () => run(() => api.get('/settings/all'));
  const updateSettings = (newSettings) => run(() => api.put('/settings/all', newSettings));

  useEffect(() => {
    if (shouldFetchOnMount) {
      fetchSettings().catch(() => {}); // callers read it from `error`
    }
  }, []); // Empty dependency array ensures useEffect runs only once on mount

  return { settings, error, updateSettings, fetchSettings };
};

export default useFetchSettings;

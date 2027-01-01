// useFetchSettings.js

import { useState, useEffect } from 'react';
import baseApi from './baseApi';
import { rememberSettings } from './settingsStore';
import { setLanguage } from '../i18n/language';

// The header and the page often ask at the same moment: one request answers both
let loading = null;

// fetchSettings and updateSettings return the settings, or throw if the request fails.
const useFetchSettings = (shouldFetchOnMount = true) => {
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState(null);

  const api = baseApi();

  const run = async (request) => {
    setError(null);
    try {
      const { data } = await request();
      setSettings(data);
      rememberSettings(data);
      if (data.language) await setLanguage(data.language); // an older version of the backend has none
      return data;
    } catch (err) {
      setError(err);
      throw err;
    }
  };

  const fetchSettings = () => run(() => {
    loading ??= api.get('/settings/all').finally(() => { loading = null; });
    return loading;
  });
  const updateSettings = (newSettings) => run(() => api.put('/settings/all', newSettings));

  useEffect(() => {
    if (shouldFetchOnMount) {
      fetchSettings().catch(() => {}); // callers read it from `error`
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only when it opens
  }, []); // Empty dependency array ensures useEffect runs only once on mount

  return { settings, error, updateSettings, fetchSettings };
};

export default useFetchSettings;

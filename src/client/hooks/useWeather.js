import { useCallback, useEffect, useState } from 'react';
import * as weatherApi from '../services/weatherApi.js';

/** status: 'loading' | 'ready' | 'error'. On error, `error` is the API error (it has a `code`). */
export function useWeather() {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, status: 'loading' }));
    try {
      const res = await weatherApi.get();
      setState({ status: 'ready', data: res.data, error: null });
    } catch (err) {
      setState({ status: 'error', data: null, error: err });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}

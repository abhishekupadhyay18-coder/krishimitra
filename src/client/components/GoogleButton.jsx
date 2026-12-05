import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../context/I18nContext.jsx';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

function loadGoogleScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve();
    const existing = document.querySelector(`script[src="${SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', resolve);
      existing.addEventListener('error', reject);
      return undefined;
    }
    const script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
    return undefined;
  });
}

/** Google Identity Services button. Sends the Google ID token to onCredential; the backend verifies it. */
export default function GoogleButton({ onCredential }) {
  const { t, language } = useI18n();
  const containerRef = useRef(null);
  const callbackRef = useRef(onCredential);
  const [status, setStatus] = useState(CLIENT_ID ? 'loading' : 'unconfigured');

  useEffect(() => {
    callbackRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!CLIENT_ID) return undefined;
    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        if (cancelled) return;
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (response) => callbackRef.current(response.credential),
        });
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // (Re)draw the button when it becomes ready or the language changes.
  useEffect(() => {
    if (status !== 'ready' || !containerRef.current) return;
    containerRef.current.innerHTML = '';
    window.google.accounts.id.renderButton(containerRef.current, {
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      width: 280,
      locale: language,
    });
  }, [status, language]);

  return (
    <div>
      <div ref={containerRef} className="flex justify-center" />
      {status === 'unconfigured' && <p className="text-center text-sm text-ink-soft">{t('google.notConfigured')}</p>}
      {status === 'error' && <p className="text-center text-sm text-danger-ink">{t('google.loadFailed')}</p>}
    </div>
  );
}

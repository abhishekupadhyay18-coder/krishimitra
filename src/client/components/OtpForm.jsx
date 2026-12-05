import { useEffect, useState } from 'react';
import { useI18n } from '../context/I18nContext.jsx';
import { btnPrimary, btnSecondary, errorBox, hintCls, inputCls, labelCls } from '../ui.js';

/**
 * Enter-the-code step shared by account recovery and family sign-in.
 * `challenge` is { challengeId, resendAfterSeconds }; the resend button unlocks after that many seconds.
 */
export default function OtpForm({ challenge, onVerify, onResend, busy, error }) {
  const { t } = useI18n();
  const [code, setCode] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(challenge.resendAfterSeconds);

  useEffect(() => {
    setSecondsLeft(challenge.resendAfterSeconds);
    const timer = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, [challenge]);

  const onSubmit = (e) => {
    e.preventDefault();
    if (!busy && /^\d{6}$/.test(code)) onVerify(code);
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {error && <p role="alert" className={errorBox}>{error}</p>}
      <div>
        <label htmlFor="otp-code" className={labelCls}>{t('recover.codeLabel')}</label>
        <input
          id="otp-code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          aria-describedby="otp-help"
          className={`${inputCls} text-center text-2xl tracking-[0.5em]`}
        />
        <p id="otp-help" className={hintCls}>{t('recover.otpHelp')}</p>
      </div>
      <button type="submit" disabled={busy || code.length !== 6} className={`${btnPrimary} !w-full`}>
        {busy ? t('recover.verifying') : t('recover.verify')}
      </button>
      <button type="button" onClick={onResend} disabled={busy || secondsLeft > 0} className={`${btnSecondary} !w-full`}>
        {secondsLeft > 0 ? t('recover.resendIn', { seconds: secondsLeft }) : t('recover.resend')}
      </button>
    </form>
  );
}

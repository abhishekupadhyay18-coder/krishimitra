import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout.jsx';
import Field from '../components/Field.jsx';
import PasswordField from '../components/PasswordField.jsx';
import OtpForm from '../components/OtpForm.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import * as recoveryApi from '../services/recoveryApi.js';
import { validateEmail, validatePassword } from '../utils/validation.js';
import { fieldErrors } from '../utils/errors.js';
import { normalizeIndianMobile } from '../../shared/phone.js';
import { MIN_PASSWORD_LENGTH } from '../../shared/password.js';
import { btnPrimaryBlock, btnSecondary, errorBox, focusRing, linkText, okBox } from '../ui.js';

/**
 * Forgot password OR forgot login ID. Steps: details -> OTP -> (login ID shown) set new password -> done.
 * Mode "email": the farmer knows the login email. Mode "details": the farmer gives name + mobile instead.
 * The OTP always goes to the mobile number registered on the account.
 */
export default function RecoverAccountPage() {
  const { t, tError } = useI18n();
  const navigate = useNavigate();
  const [step, setStep] = useState('details'); // details | otp | reset | done
  const [mode, setMode] = useState('email'); // email | details
  const [values, setValues] = useState({ email: '', name: '', mobile: '' });
  const [pw, setPw] = useState({ newPassword: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [otpError, setOtpError] = useState('');
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState(null);
  const [reset, setReset] = useState(null); // { resetToken, email }

  const fe = fieldErrors(errors, t);
  const payload = () => (mode === 'email' ? { email: values.email.trim() } : { name: values.name.trim(), mobile: normalizeIndianMobile(values.mobile) });

  const sendCode = async () => {
    const res = await recoveryApi.start(payload());
    setChallenge(res.data);
  };

  const onStart = async (e) => {
    e.preventDefault();
    if (busy) return;
    const next = {};
    if (mode === 'email') {
      const emailError = validateEmail(values.email);
      if (emailError) next.email = emailError;
    } else {
      if (values.name.trim().length < 2) next.name = 'v.name';
      if (!normalizeIndianMobile(values.mobile)) next.mobile = 'v.mobile';
    }
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      await sendCode();
      setOtpError('');
      setStep('otp');
    } catch (err) {
      setFormError(tError(err));
      setErrors(err.fields || {});
    } finally {
      setBusy(false);
    }
  };

  const onResend = async () => {
    setBusy(true);
    setOtpError('');
    try {
      await sendCode();
    } catch (err) {
      setOtpError(tError(err));
    } finally {
      setBusy(false);
    }
  };

  const onVerify = async (code) => {
    setBusy(true);
    setOtpError('');
    try {
      const res = await recoveryApi.verify(challenge.challengeId, code);
      setReset(res.data);
      setStep('reset');
    } catch (err) {
      setOtpError(tError(err));
    } finally {
      setBusy(false);
    }
  };

  const onReset = async (e) => {
    e.preventDefault();
    if (busy) return;
    const next = {};
    const rule = validatePassword(pw.newPassword);
    if (rule) next.newPassword = rule;
    else if (pw.newPassword !== pw.confirmPassword) next.confirmPassword = 'v.passwordMismatch';
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      await recoveryApi.reset(reset.resetToken, pw.newPassword);
      setStep('done');
    } catch (err) {
      setFormError(tError(err));
      setErrors(err.fields || {});
    } finally {
      setBusy(false);
    }
  };

  const modeButton = (id, label) => (
    <button
      type="button"
      role="radio"
      aria-checked={mode === id}
      onClick={() => {
        setMode(id);
        setErrors({});
        setFormError('');
      }}
      className={`min-h-[44px] flex-1 rounded-lg px-3 text-sm font-semibold ${focusRing} ${
        mode === id ? 'bg-brand text-brand-on' : 'border border-line-strong bg-surface text-ink hover:bg-surface-alt'
      }`}
    >
      {label}
    </button>
  );

  return (
    <AuthLayout title={t('recover.title')}>
      {step === 'details' && (
        <form onSubmit={onStart} noValidate className="space-y-4">
          <p className="text-sm text-ink-soft">{t('recover.intro')}</p>
          {formError && <p role="alert" className={errorBox}>{formError}</p>}
          <div role="radiogroup" aria-label={t('recover.modeLabel')} className="flex gap-2">
            {modeButton('email', t('recover.modeEmail'))}
            {modeButton('details', t('recover.modeDetails'))}
          </div>
          {mode === 'email' ? (
            <Field label={t('field.email')} name="email" type="email" autoComplete="email" value={values.email} onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))} error={fe.email} />
          ) : (
            <>
              <Field label={t('field.name')} name="name" autoComplete="name" value={values.name} onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))} error={fe.name} />
              <Field label={t('field.mobile')} name="mobile" type="tel" inputMode="numeric" autoComplete="tel-national" value={values.mobile} onChange={(e) => setValues((v) => ({ ...v, mobile: e.target.value }))} error={fe.mobile} />
            </>
          )}
          <button type="submit" disabled={busy} className={btnPrimaryBlock}>
            {busy ? t('recover.sending') : t('recover.send')}
          </button>
        </form>
      )}

      {step === 'otp' && challenge && (
        <div className="space-y-4">
          <p role="status" className={okBox}>{t('recover.sentGeneric')}</p>
          <OtpForm challenge={challenge} onVerify={onVerify} onResend={onResend} busy={busy} error={otpError} />
          <button type="button" onClick={() => setStep('details')} className={`${btnSecondary} !w-full`}>
            {t('recover.changeDetails')}
          </button>
        </div>
      )}

      {step === 'reset' && reset && (
        <form onSubmit={onReset} noValidate className="space-y-4">
          <div className="rounded-lg border border-ok-line bg-ok-soft p-3 text-ok-ink">
            <p className="font-semibold">{t('recover.foundTitle')}</p>
            <p className="text-sm">{t('recover.yourLoginId')}</p>
            <p className="break-all text-lg font-bold">{reset.email}</p>
          </div>
          <h2 className="text-lg font-semibold">{t('recover.setNew')}</h2>
          {formError && <p role="alert" className={errorBox}>{formError}</p>}
          <PasswordField label={t('recover.newPassword')} name="newPassword" autoComplete="new-password" hint={t('auth.passwordHint', { min: MIN_PASSWORD_LENGTH })} value={pw.newPassword} onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))} error={fe.newPassword} />
          <PasswordField label={t('recover.confirmPassword')} name="confirmPassword" autoComplete="new-password" value={pw.confirmPassword} onChange={(e) => setPw((p) => ({ ...p, confirmPassword: e.target.value }))} error={fe.confirmPassword} />
          <button type="submit" disabled={busy} className={btnPrimaryBlock}>
            {busy ? t('recover.resetting') : t('recover.resetButton')}
          </button>
          <button type="button" onClick={() => navigate('/login')} className={`${btnSecondary} !w-full`}>
            {t('recover.skipToLogin')}
          </button>
        </form>
      )}

      {step === 'done' && (
        <div className="space-y-4">
          <p role="status" className={okBox}>{t('recover.done')}</p>
          <button type="button" onClick={() => navigate('/login')} className={btnPrimaryBlock}>
            {t('recover.goLogin')}
          </button>
        </div>
      )}

      {step !== 'done' && (
        <p className="mt-5 text-center text-sm">
          <Link to="/login" className={linkText}>{t('recover.backToLogin')}</Link>
        </p>
      )}
    </AuthLayout>
  );
}

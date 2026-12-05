import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout.jsx';
import Field from '../components/Field.jsx';
import OtpForm from '../components/OtpForm.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import * as familyAccessApi from '../services/familyAccessApi.js';
import { fieldErrors } from '../utils/errors.js';
import { normalizeIndianMobile } from '../../shared/phone.js';
import { btnPrimaryBlock, btnSecondary, errorBox, linkText, okBox } from '../ui.js';

/** Family members sign in with a mobile OTP (no password, no account). */
export default function FamilyLoginPage() {
  const { t, tError } = useI18n();
  const navigate = useNavigate();
  const [step, setStep] = useState('mobile'); // mobile | otp
  const [mobile, setMobile] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [otpError, setOtpError] = useState('');
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState(null);

  const fe = fieldErrors(errors, t);

  const sendCode = async () => {
    const res = await familyAccessApi.startOtp(normalizeIndianMobile(mobile));
    setChallenge(res.data);
  };

  const onStart = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!normalizeIndianMobile(mobile)) {
      setErrors({ mobile: 'v.mobile' });
      return;
    }
    setErrors({});
    setFormError('');
    setBusy(true);
    try {
      await sendCode();
      setOtpError('');
      setStep('otp');
    } catch (err) {
      setFormError(tError(err));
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
      await familyAccessApi.verifyOtp(challenge.challengeId, code);
      navigate('/family/home', { replace: true });
    } catch (err) {
      setOtpError(tError(err));
      setBusy(false);
    }
  };

  return (
    <AuthLayout title={t('fam.loginTitle')}>
      {step === 'mobile' && (
        <form onSubmit={onStart} noValidate className="space-y-4">
          <p className="text-sm text-ink-soft">{t('fam.loginIntro')}</p>
          {formError && <p role="alert" className={errorBox}>{formError}</p>}
          <Field label={t('fam.mobile')} name="mobile" type="tel" inputMode="numeric" autoComplete="tel-national" value={mobile} onChange={(e) => setMobile(e.target.value)} error={fe.mobile} />
          <button type="submit" disabled={busy} className={btnPrimaryBlock}>
            {busy ? t('recover.sending') : t('recover.send')}
          </button>
        </form>
      )}

      {step === 'otp' && challenge && (
        <div className="space-y-4">
          <p role="status" className={okBox}>{t('fam.sentGeneric')}</p>
          <OtpForm challenge={challenge} onVerify={onVerify} onResend={onResend} busy={busy} error={otpError} />
          <button type="button" onClick={() => setStep('mobile')} className={`${btnSecondary} !w-full`}>
            {t('recover.changeDetails')}
          </button>
        </div>
      )}

      <p className="mt-5 text-center text-sm">
        <Link to="/login" className={linkText}>{t('fam.farmerLogin')}</Link>
      </p>
    </AuthLayout>
  );
}

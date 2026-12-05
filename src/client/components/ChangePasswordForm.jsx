import { useState } from 'react';
import PasswordField from './PasswordField.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import * as authApi from '../services/authApi.js';
import { validatePassword } from '../utils/validation.js';
import { fieldErrors } from '../utils/errors.js';
import { btnPrimary, errorBox, okBox } from '../ui.js';
import { MIN_PASSWORD_LENGTH } from '../../shared/password.js';

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' };

/** Signed-in password change. The server signs every OTHER device out and keeps this one signed in. */
export default function ChangePasswordForm() {
  const { t, tError } = useI18n();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const onChange = (e) => {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
    setDone(false);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const next = {};
    if (!values.currentPassword) next.currentPassword = 'v.passwordRequired';
    const rule = validatePassword(values.newPassword);
    if (rule) next.newPassword = rule;
    else if (values.newPassword !== values.confirmPassword) next.confirmPassword = 'v.passwordMismatch';
    setErrors(next);
    setFormError('');
    setDone(false);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      await authApi.changePassword(values.currentPassword, values.newPassword);
      setValues(EMPTY);
      setDone(true);
    } catch (err) {
      setFormError(tError(err));
      setErrors(err.fields || {});
    } finally {
      setBusy(false);
    }
  };

  const fe = fieldErrors(errors, t);

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4" aria-labelledby="change-password-title">
      <h3 id="change-password-title" className="font-semibold">{t('security.changePassword')}</h3>
      {formError && <p role="alert" className={errorBox}>{formError}</p>}
      {done && <p role="status" className={okBox}>{t('security.changed')}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <PasswordField label={t('security.currentPassword')} name="currentPassword" autoComplete="current-password" value={values.currentPassword} onChange={onChange} error={fe.currentPassword} />
        <div className="hidden sm:block" />
        <PasswordField label={t('security.newPassword')} name="newPassword" autoComplete="new-password" hint={t('auth.passwordHint', { min: MIN_PASSWORD_LENGTH })} value={values.newPassword} onChange={onChange} error={fe.newPassword} />
        <PasswordField label={t('security.confirmPassword')} name="confirmPassword" autoComplete="new-password" value={values.confirmPassword} onChange={onChange} error={fe.confirmPassword} />
      </div>
      <button type="submit" disabled={busy} className={btnPrimary}>
        {busy ? t('security.changing') : t('security.changeButton')}
      </button>
    </form>
  );
}

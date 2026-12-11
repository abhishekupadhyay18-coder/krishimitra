import { useState } from 'react';
import Field from './Field.jsx';
import PasswordField from './PasswordField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import * as accountApi from '../services/accountApi.js';
import { fieldErrors } from '../utils/errors.js';
import { btnDanger, errorBox, warnBox } from '../ui.js';

/** Permanent account deletion. Needs the password (or the typed email for accounts that have no password). */
export default function DeleteAccountForm() {
  const { user, logout } = useAuth();
  const { t, tError } = useI18n();
  const [values, setValues] = useState({ password: '', confirmEmail: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const fe = fieldErrors(errors, t);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!values.password && !values.confirmEmail.trim()) {
      setErrors({ password: 'v.passwordRequired' });
      return;
    }
    if (!window.confirm(t('account.deleteConfirm'))) return;

    setErrors({});
    setFormError('');
    setBusy(true);
    try {
      const body = {};
      if (values.password) body.password = values.password;
      if (values.confirmEmail.trim()) body.confirmEmail = values.confirmEmail.trim();
      await accountApi.deleteAccount(body);
      // Remove what this browser saved for the account, then leave (the server already ended the session).
      try {
        localStorage.removeItem(`km_ai_chat_${user.id}`);
        localStorage.removeItem(`km_notifications_${user.id}`);
      } catch {
        // storage unavailable: nothing to clear
      }
      await logout();
    } catch (err) {
      setFormError(tError(err));
      setErrors(err.fields || {});
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4" aria-labelledby="delete-account-title">
      <h3 id="delete-account-title" className="font-semibold text-danger-ink">{t('account.deleteTitle')}</h3>
      <p className={warnBox}>{t('account.deleteWarning')}</p>
      {formError && <p role="alert" className={errorBox}>{formError}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <PasswordField label={t('account.deletePassword')} name="deletePassword" autoComplete="current-password" value={values.password} onChange={(e) => setValues((v) => ({ ...v, password: e.target.value }))} error={fe.password} />
        {user?.authProvider === 'GOOGLE' && (
          <Field label={t('account.deleteEmail')} name="deleteEmail" type="email" autoComplete="off" value={values.confirmEmail} onChange={(e) => setValues((v) => ({ ...v, confirmEmail: e.target.value }))} error={fe.confirmEmail} />
        )}
      </div>
      <button type="submit" disabled={busy} className={btnDanger}>
        {busy ? t('account.deleting') : t('account.deleteButton')}
      </button>
    </form>
  );
}

import { useCallback, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout.jsx';
import Field from '../components/Field.jsx';
import PasswordField from '../components/PasswordField.jsx';
import GoogleButton from '../components/GoogleButton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { homeFor } from '../utils/routes.js';
import { validateEmail } from '../utils/validation.js';
import { fieldErrors } from '../utils/errors.js';
import { btnPrimaryBlock, errorBox, linkText } from '../ui.js';

export default function LoginPage({ portal = 'farmer' }) {
  const { user, login, loginWithGoogle } = useAuth();
  const { t, tError } = useI18n();
  const isAdmin = portal === 'admin';
  const [values, setValues] = useState({ email: '', password: '', rememberMe: false });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleGoogle = useCallback(
    async (credential) => {
      setFormError('');
      try {
        await loginWithGoogle(credential);
      } catch (err) {
        setFormError(tError(err));
      }
    },
    [loginWithGoogle, tError],
  );

  if (user) return <Navigate to={homeFor(user)} replace />;

  const fe = fieldErrors(errors, t);

  const onChange = (e) => {
    const { name, type, checked, value } = e.target;
    setValues((v) => ({ ...v, [name]: type === 'checkbox' ? checked : value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const next = {};
    const emailError = validateEmail(values.email);
    if (emailError) next.email = emailError;
    if (!values.password) next.password = 'v.passwordRequired';
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      await login({ email: values.email.trim(), password: values.password, rememberMe: values.rememberMe, portal });
    } catch (err) {
      setFormError(tError(err));
      setErrors(err.fields || {});
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title={isAdmin ? t('auth.adminTitle') : t('auth.login')}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <p role="alert" className={errorBox}>{formError}</p>}
        <Field label={t('auth.email')} name="email" type="email" autoComplete="email" value={values.email} onChange={onChange} error={fe.email} />
        <PasswordField label={t('auth.password')} name="password" autoComplete="current-password" value={values.password} onChange={onChange} error={fe.password} />
        <label className="flex min-h-[44px] items-center gap-3">
          <input type="checkbox" name="rememberMe" checked={values.rememberMe} onChange={onChange} className="h-5 w-5 accent-brand" />
          {t('auth.rememberMe')}
        </label>
        <button type="submit" disabled={submitting} className={btnPrimaryBlock}>
          {submitting ? t('auth.loggingIn') : t('auth.login')}
        </button>
        {!isAdmin && (
          <p className="text-center text-sm">
            <Link className={linkText} to="/forgot">{t('auth.forgot')}</Link>
          </p>
        )}
      </form>

      {!isAdmin && (
        <>
          <div className="my-4 flex items-center gap-3 text-sm text-ink-soft">
            <span className="h-px flex-1 bg-line" />
            {t('common.or')}
            <span className="h-px flex-1 bg-line" />
          </div>
          <GoogleButton onCredential={handleGoogle} />
        </>
      )}

      <div className="mt-5 space-y-2 text-center text-sm">
        {isAdmin ? (
          <p><Link className={linkText} to="/login">{t('auth.backToFarmer')}</Link></p>
        ) : (
          <>
            <p>{t('auth.newHere')} <Link className={linkText} to="/register">{t('auth.registerLink')}</Link></p>
            <p><Link className={linkText} to="/family">{t('auth.familyLink')}</Link></p>
            <p>{t('auth.areAdmin')} <Link className={linkText} to="/admin/login">{t('auth.adminLoginLink')}</Link></p>
          </>
        )}
      </div>
    </AuthLayout>
  );
}

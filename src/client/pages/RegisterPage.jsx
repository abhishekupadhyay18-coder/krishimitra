import { useCallback, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout.jsx';
import Field from '../components/Field.jsx';
import PasswordField from '../components/PasswordField.jsx';
import GoogleButton from '../components/GoogleButton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { homeFor } from '../utils/routes.js';
import { validateBasic, validateEmail, validatePassword } from '../utils/validation.js';
import { fieldErrors } from '../utils/errors.js';
import { INDIAN_STATES } from '../../shared/states.js';
import { MIN_PASSWORD_LENGTH } from '../../shared/password.js';
import { btnPrimaryBlock, errorBox, linkText } from '../ui.js';

const EMPTY = { name: '', mobile: '', email: '', state: '', district: '', landSize: '', password: '' };

export default function RegisterPage() {
  const { user, register, loginWithGoogle } = useAuth();
  const { t, tError } = useI18n();
  const [values, setValues] = useState(EMPTY);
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
  const onChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const next = validateBasic(values, { requireAll: true });
    const emailError = validateEmail(values.email);
    if (emailError) next.email = emailError;
    const passwordError = validatePassword(values.password);
    if (passwordError) next.password = passwordError;
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      await register({
        name: values.name.trim(),
        mobile: values.mobile.trim(),
        email: values.email.trim(),
        state: values.state,
        district: values.district.trim(),
        landSize: Number(values.landSize),
        password: values.password,
      });
    } catch (err) {
      setFormError(tError(err));
      setErrors(err.fields || {});
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title={t('auth.createAccount')}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <p role="alert" className={errorBox}>{formError}</p>}
        <Field label={t('field.name')} name="name" autoComplete="name" value={values.name} onChange={onChange} error={fe.name} />
        <Field label={t('field.mobile')} name="mobile" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} value={values.mobile} onChange={onChange} error={fe.mobile} />
        <Field label={t('field.email')} name="email" type="email" autoComplete="email" value={values.email} onChange={onChange} error={fe.email} />
        <Field label={t('field.state')} name="state" options={INDIAN_STATES} placeholder={t('field.selectState')} value={values.state} onChange={onChange} error={fe.state} />
        <Field label={t('field.district')} name="district" value={values.district} onChange={onChange} error={fe.district} />
        <Field label={t('field.landSize')} name="landSize" type="number" inputMode="decimal" min="0" step="any" value={values.landSize} onChange={onChange} error={fe.landSize} />
        <PasswordField label={t('field.password')} name="password" autoComplete="new-password" hint={t('auth.passwordHint', { min: MIN_PASSWORD_LENGTH })} value={values.password} onChange={onChange} error={fe.password} />
        <button type="submit" disabled={submitting} className={btnPrimaryBlock}>
          {submitting ? t('auth.creating') : t('auth.createAccount')}
        </button>
      </form>

      <div className="my-4 flex items-center gap-3 text-sm text-ink-soft">
        <span className="h-px flex-1 bg-line" />
        {t('common.or')}
        <span className="h-px flex-1 bg-line" />
      </div>
      <GoogleButton onCredential={handleGoogle} />

      <p className="mt-5 text-center text-sm">
        {t('auth.haveAccount')} <Link className={linkText} to="/login">{t('auth.login')}</Link>
      </p>
    </AuthLayout>
  );
}

import { useCallback, useEffect, useState } from 'react';
import AppShell from '../components/AppShell.jsx';
import Field from '../components/Field.jsx';
import StatusBanner from '../components/StatusBanner.jsx';
import ChangePasswordForm from '../components/ChangePasswordForm.jsx';
import DeleteAccountForm from '../components/DeleteAccountForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { THEMES, useTheme } from '../context/ThemeContext.jsx';
import * as approvalApi from '../services/approvalApi.js';
import * as profileApi from '../services/profileApi.js';
import { INDIAN_STATES } from '../../shared/states.js';
import { validateBasic } from '../utils/validation.js';
import { fieldErrors } from '../utils/errors.js';
import { btnPrimary, btnSecondary, card, errorBox, okBox } from '../ui.js';

const EXTRA_KEYS = ['village', 'farmName', 'farmLocation', 'soilType', 'irrigationSource', 'currentCrop', 'cropStage'];
const EXTRA_LABELS = {
  village: 'field.village',
  farmName: 'field.farmName',
  farmLocation: 'field.farmLocation',
  soilType: 'field.soilType',
  irrigationSource: 'field.irrigation',
  currentCrop: 'field.currentCrop',
  cropStage: 'field.cropStage',
};

function toForm(user, profile) {
  const form = {
    name: user.name ?? '',
    mobile: user.mobile ?? '',
    state: user.state ?? '',
    district: user.district ?? '',
    landSize: user.landSize == null ? '' : String(user.landSize),
  };
  for (const key of EXTRA_KEYS) form[key] = profile?.[key] ?? '';
  return form;
}

export default function ProfilePage() {
  const { user } = useAuth();
  const { t, tError, language, setLanguage, languages } = useI18n();
  const { preference, setTheme } = useTheme();
  const [status, setStatus] = useState(null);
  const [values, setValues] = useState(null);
  const [errors, setErrors] = useState({});
  const [loadError, setLoadError] = useState('');
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, p] = await Promise.all([approvalApi.getStatus(), profileApi.getProfile()]);
      setStatus(s.data);
      setValues(toForm(p.data.user, p.data.profile));
      setLoadError('');
    } catch (err) {
      setLoadError(tError(err, 'error.loadFailed'));
    }
  }, [tError]);

  useEffect(() => {
    load();
  }, [load]);

  const onChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  /** Saves the profile. Returns true on success. Empty basic fields are skipped (partial saves allowed). */
  const save = async () => {
    const next = validateBasic(values, { requireAll: false });
    setErrors(next);
    if (Object.keys(next).length) return false;

    const payload = { preferredLanguage: language };
    for (const key of ['name', 'mobile', 'state', 'district']) {
      if (values[key].trim()) payload[key] = values[key].trim();
    }
    if (values.landSize.trim()) payload.landSize = Number(values.landSize);
    for (const key of EXTRA_KEYS) payload[key] = values[key].trim();

    try {
      const res = await profileApi.updateProfile(payload);
      setValues(toForm(res.data.user, res.data.profile));
      return true;
    } catch (err) {
      setFormError(tError(err));
      setErrors(err.fields || {});
      return false;
    }
  };

  const run = async (action) => {
    if (busy) return;
    setBusy(true);
    setFormError('');
    setNotice('');
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };

  const onSave = (e) => {
    e.preventDefault();
    return run(async () => {
      if (await save()) {
        await load();
        setNotice(t('profile.saved'));
      }
    });
  };

  const onSubmitForApproval = () =>
    run(async () => {
      if (!(await save())) return;
      try {
        const res = await approvalApi.submit();
        setStatus(res.data);
        setNotice(t('profile.submitted'));
      } catch (err) {
        setFormError(tError(err));
      }
    });

  const title = t('nav.profile');

  if (loadError) {
    return (
      <AppShell title={title}>
        <p role="alert" className={errorBox}>{loadError}</p>
      </AppShell>
    );
  }
  if (!status || !values) {
    return (
      <AppShell title={title}>
        <p className="text-ink-soft">{t('common.loading')}</p>
      </AppShell>
    );
  }

  const fe = fieldErrors(errors, t);
  const state = status.applicationState;
  const stateLocked = state === 'PENDING' || state === 'APPROVED';
  const canSubmit = state === 'DRAFT' || state === 'REJECTED';
  const languageOptions = languages.map((l) => ({ value: l.code, label: l.nativeLabel }));
  const themeOptions = THEMES.map((value) => ({ value, label: t(`theme.${value}`) }));

  return (
    <AppShell title={title}>
      <div className="space-y-6">
        <StatusBanner state={state} reason={status.rejectionReason} />

        <form onSubmit={onSave} noValidate className="space-y-6">
          {formError && <p role="alert" className={errorBox}>{formError}</p>}
          {notice && <p role="status" className={okBox}>{notice}</p>}

          <section className={card} aria-labelledby="sec-personal">
            <h2 id="sec-personal" className="mb-1 text-lg font-semibold">{t('profile.personalLand')}</h2>
            {!status.profileComplete && <p className="mb-3 text-sm text-ink-soft">{t('profile.needBasics')}</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('field.name')} name="name" value={values.name} onChange={onChange} error={fe.name} />
              <Field label={t('field.mobile')} name="mobile" type="tel" inputMode="numeric" maxLength={10} value={values.mobile} onChange={onChange} error={fe.mobile} />
              <Field
                label={t('field.state')}
                name="state"
                options={INDIAN_STATES}
                placeholder={t('field.selectState')}
                value={values.state}
                onChange={onChange}
                error={fe.state}
                disabled={stateLocked}
                hint={stateLocked ? t('profile.stateLocked') : undefined}
              />
              <Field label={t('field.district')} name="district" value={values.district} onChange={onChange} error={fe.district} />
              <Field label={t('field.landSize')} name="landSize" type="number" inputMode="decimal" min="0" step="any" value={values.landSize} onChange={onChange} error={fe.landSize} />
            </div>
          </section>

          <section className={card} aria-labelledby="sec-farm">
            <h2 id="sec-farm" className="mb-3 text-lg font-semibold">{t('profile.farmCrop')}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {EXTRA_KEYS.map((key) => (
                <Field key={key} label={t(EXTRA_LABELS[key])} name={key} value={values[key]} onChange={onChange} error={fe[key]} />
              ))}
            </div>
          </section>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="submit" disabled={busy} className={btnSecondary}>
              {busy ? t('common.pleaseWait') : t('profile.save')}
            </button>
            {canSubmit && (
              <button type="button" disabled={busy} onClick={onSubmitForApproval} className={btnPrimary}>
                {state === 'REJECTED' ? t('profile.resubmit') : t('profile.submit')}
              </button>
            )}
          </div>
        </form>

        <section className={card} aria-labelledby="sec-prefs">
          <h2 id="sec-prefs" className="mb-1 text-lg font-semibold">{t('profile.preferences')}</h2>
          <p className="mb-3 text-sm text-ink-soft">{t('profile.prefsHelp')}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('common.language')} name="prefLanguage" options={languageOptions} allowEmpty={false} value={language} onChange={(e) => setLanguage(e.target.value)} />
            <Field label={t('common.theme')} name="prefTheme" options={themeOptions} allowEmpty={false} value={preference} onChange={(e) => setTheme(e.target.value)} />
          </div>
        </section>

        <section className={card} aria-labelledby="sec-security">
          <h2 id="sec-security" className="mb-3 text-lg font-semibold">{t('profile.security')}</h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-ink-soft">{t('profile.accountEmail')}</dt>
              <dd className="break-all font-medium">{user.email}</dd>
            </div>
            <div>
              <dt className="text-sm text-ink-soft">{t('profile.signInMethod')}</dt>
              <dd className="font-medium">{user.authProvider === 'GOOGLE' ? t('profile.signInGoogle') : t('profile.signInPassword')}</dd>
            </div>
          </dl>
          <div className="mt-4 border-t border-line pt-4">
            <ChangePasswordForm />
          </div>
          <div className="mt-6 border-t border-line pt-4">
            <DeleteAccountForm />
          </div>
        </section>
      </div>
    </AppShell>
  );
}

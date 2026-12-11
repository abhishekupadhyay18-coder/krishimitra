import { useCallback, useEffect, useState } from 'react';
import AppShell from '../components/AppShell.jsx';
import Field from '../components/Field.jsx';
import PasswordField from '../components/PasswordField.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useFormat } from '../hooks/useFormat.js';
import * as superAdminApi from '../services/superAdminApi.js';
import { INDIAN_STATES } from '../../shared/states.js';
import { MIN_PASSWORD_LENGTH } from '../../shared/password.js';
import { fieldErrors } from '../utils/errors.js';
import { validateEmail, validatePassword } from '../utils/validation.js';
import { btnPrimary, btnSecondary, btnSecondaryInline, card, errorBox, okBox } from '../ui.js';

function Stat({ label, value }) {
  return (
    <div className={card}>
      <p className="text-sm text-ink-soft">{label}</p>
      <p className="text-3xl font-bold">{value}</p>
    </div>
  );
}

export default function SuperAdminPage() {
  const { t, tError } = useI18n();
  const fmt = useFormat();
  const [overview, setOverview] = useState(null);
  const [admins, setAdmins] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({ name: '', email: '', state: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetting, setResetting] = useState(null); // { id, password, error }

  const load = useCallback(async () => {
    try {
      const [o, a] = await Promise.all([superAdminApi.overview(), superAdminApi.listAdmins()]);
      setOverview(o.data);
      setAdmins(a.data.items);
      setError('');
    } catch (err) {
      setError(tError(err, 'error.loadFailed'));
    }
  }, [tError]);

  useEffect(() => {
    load();
  }, [load]);

  const onCreate = async (e) => {
    e.preventDefault();
    if (busy) return;
    const next = {};
    if (form.name.trim().length < 2) next.name = 'v.name';
    if (validateEmail(form.email)) next.email = 'v.email';
    if (!INDIAN_STATES.includes(form.state)) next.state = 'v.state';
    const rule = validatePassword(form.password);
    if (rule) next.password = rule;
    setErrors(next);
    setFormError('');
    setNotice('');
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      await superAdminApi.createAdmin({ name: form.name.trim(), email: form.email.trim(), state: form.state, password: form.password });
      setForm({ name: '', email: '', state: '', password: '' });
      setNotice(t('super.created'));
      await load();
    } catch (err) {
      setFormError(tError(err));
      setErrors(err.fields || {});
    } finally {
      setBusy(false);
    }
  };

  const onReset = async (e) => {
    e.preventDefault();
    const rule = validatePassword(resetting.password);
    if (rule) {
      setResetting((r) => ({ ...r, error: t(rule, { min: MIN_PASSWORD_LENGTH }) }));
      return;
    }
    try {
      await superAdminApi.resetAdminPassword(resetting.id, resetting.password);
      setResetting(null);
      setNotice(t('super.passwordReset'));
    } catch (err) {
      setResetting((r) => ({ ...r, error: tError(err) }));
    }
  };

  const onRemove = async (admin) => {
    if (!window.confirm(t('super.removeConfirm', { name: admin.name }))) return;
    try {
      await superAdminApi.removeAdmin(admin.id);
      setNotice('');
      await load();
    } catch (err) {
      setError(tError(err));
    }
  };

  const fe = fieldErrors(errors, t);

  return (
    <AppShell title={t('super.title')} subtitle={t('super.subtitle')}>
      <div className="space-y-6">
        {error && <p role="alert" className={errorBox}>{error}</p>}
        {notice && <p role="status" className={okBox}>{notice}</p>}
        {!overview && !error && <p className="text-ink-soft">{t('common.loading')}</p>}

        {overview && (
          <section className="space-y-3" aria-labelledby="super-overview">
            <h2 id="super-overview" className="text-lg font-semibold">{t('super.overview')}</h2>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Stat label={t('admin.totalFarmers')} value={overview.totals.total} />
              <Stat label={t('super.waiting')} value={overview.totals.pending} />
              <Stat label={t('admin.approvedFarmers')} value={overview.totals.approved} />
              <Stat label={t('admin.rejectedApps')} value={overview.totals.rejected} />
            </div>
            {overview.states.length === 0 ? (
              <p className={card}>{t('super.noFarmers')}</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {overview.states.map((s) => (
                  <li key={s.state} className={card}>
                    <p className="font-semibold">{s.state}</p>
                    <p className="text-sm text-ink-soft">{t('super.stateAdminsCount', { count: s.stateAdmins })}</p>
                    <p className="mt-1 text-sm">
                      {t('admin.totalFarmers')}: {s.total} · {t('super.waiting')}: {s.pending} · {t('admin.approvedFarmers')}: {s.approved} · {t('admin.rejectedApps')}: {s.rejected}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <section className="space-y-3" aria-labelledby="super-admins">
          <h2 id="super-admins" className="text-lg font-semibold">{t('super.adminsTitle')}</h2>
          {admins && admins.length === 0 && <p className={card}>{t('super.noAdmins')}</p>}
          {admins && admins.length > 0 && (
            <ul className="space-y-3">
              {admins.map((a) => (
                <li key={a.id} className={card}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-semibold">{a.name} · {a.state}</p>
                      <p className="break-all text-sm text-ink-soft">{a.email} · {fmt.date(a.createdAt)}</p>
                    </div>
                    <div className="flex gap-3">
                      <button type="button" onClick={() => setResetting({ id: a.id, password: '', error: '' })} className={btnSecondaryInline}>{t('super.resetPassword')}</button>
                      <button type="button" onClick={() => onRemove(a)} className={btnSecondaryInline}>{t('super.remove')}</button>
                    </div>
                  </div>
                  {resetting?.id === a.id && (
                    <form onSubmit={onReset} noValidate className="mt-4 space-y-3 border-t border-line pt-4">
                      <PasswordField label={t('super.newPassword')} name={`reset-${a.id}`} autoComplete="new-password" hint={t('auth.passwordHint', { min: MIN_PASSWORD_LENGTH })} value={resetting.password} onChange={(e) => setResetting((r) => ({ ...r, password: e.target.value }))} error={resetting.error} />
                      <div className="flex flex-col gap-3 sm:flex-row">
                        <button type="submit" className={btnPrimary}>{t('super.resetPassword')}</button>
                        <button type="button" onClick={() => setResetting(null)} className={btnSecondary}>{t('common.cancel')}</button>
                      </div>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <form onSubmit={onCreate} noValidate className={`${card} space-y-4`} aria-labelledby="super-add">
          <h2 id="super-add" className="text-lg font-semibold">{t('super.addAdmin')}</h2>
          {formError && <p role="alert" className={errorBox}>{formError}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('field.name')} name="name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} error={fe.name} />
            <Field label={t('field.email')} name="email" type="email" autoComplete="off" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} error={fe.email} />
            <Field label={t('field.state')} name="state" options={INDIAN_STATES} placeholder={t('field.selectState')} value={form.state} onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))} error={fe.state} />
            <PasswordField label={t('field.password')} name="password" autoComplete="new-password" hint={t('auth.passwordHint', { min: MIN_PASSWORD_LENGTH })} value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} error={fe.password} />
          </div>
          <button type="submit" disabled={busy} className={btnPrimary}>{busy ? t('super.creating') : t('super.create')}</button>
        </form>
      </div>
    </AppShell>
  );
}

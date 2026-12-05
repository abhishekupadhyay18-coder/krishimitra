import { useCallback, useEffect, useState } from 'react';
import AppShell from '../components/AppShell.jsx';
import Field from '../components/Field.jsx';
import DemoBadge from '../components/DemoBadge.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import * as familyApi from '../services/familyApi.js';
import { FAMILY_PERMISSION_VALUES } from '../../shared/farmConstants.js';
import { fieldErrors } from '../utils/errors.js';
import { btnPrimary, btnSecondary, btnSecondaryInline, card, errorBox, labelCls } from '../ui.js';

const newForm = () => ({ mode: 'create', id: null, values: { name: '', relationship: '', mobileOrEmail: '', permissions: [] } });

export default function FamilyPage() {
  const { t, tError } = useI18n();
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await familyApi.list();
      setItems(res.data.items);
      setError('');
    } catch (err) {
      setError(tError(err, 'error.loadFailed'));
    }
  }, [tError]);

  useEffect(() => {
    load();
  }, [load]);

  const openAdd = () => {
    setErrors({});
    setFormError('');
    setForm(newForm());
  };

  const openEdit = (m) => {
    setErrors({});
    setFormError('');
    setForm({ mode: 'edit', id: m.id, values: { name: m.name, relationship: m.relationship, mobileOrEmail: m.mobileOrEmail, permissions: m.permissions } });
  };

  const onChangeForm = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, values: { ...f.values, [name]: value } }));
  };

  const togglePermission = (value) => {
    setForm((f) => {
      const has = f.values.permissions.includes(value);
      const permissions = has ? f.values.permissions.filter((p) => p !== value) : [...f.values.permissions, value];
      return { ...f, values: { ...f.values, permissions } };
    });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const v = form.values;
    const next = {};
    if (v.name.trim().length < 2) next.name = 'v.familyName';
    if (v.relationship.trim().length < 2) next.relationship = 'v.relationship';
    if (!v.mobileOrEmail.trim()) next.mobileOrEmail = 'v.contact';
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const body = { name: v.name.trim(), relationship: v.relationship.trim(), mobileOrEmail: v.mobileOrEmail.trim(), permissions: v.permissions };
      if (form.mode === 'create') await familyApi.create(body);
      else await familyApi.update(form.id, body);
      setForm(null);
      await load();
    } catch (err) {
      setFormError(tError(err));
      setErrors(err.fields || {});
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (m) => {
    if (!window.confirm(t('family.removeConfirm', { name: m.name }))) return;
    try {
      await familyApi.remove(m.id);
      await load();
    } catch (err) {
      setError(tError(err));
    }
  };

  const fe = fieldErrors(errors, t);

  return (
    <AppShell title={t('nav.family')}>
      <div className="space-y-6">
        {error && <p role="alert" className={errorBox}>{error}</p>}
        <p className="text-sm text-ink-soft">{t('family.note')}</p>

        <button type="button" onClick={openAdd} className={btnPrimary}>{t('family.add')}</button>

        {form && (
          <form onSubmit={onSubmit} noValidate className={`${card} space-y-4`}>
            <h2 className="text-lg font-semibold">{form.mode === 'create' ? t('family.add') : t('family.edit')}</h2>
            {formError && <p role="alert" className={errorBox}>{formError}</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('family.name')} name="name" value={form.values.name} onChange={onChangeForm} error={fe.name} />
              <Field label={t('family.relationship')} name="relationship" value={form.values.relationship} onChange={onChangeForm} error={fe.relationship} />
              <Field label={t('family.contact')} name="mobileOrEmail" hint={t('family.signInHint')} value={form.values.mobileOrEmail} onChange={onChangeForm} error={fe.mobileOrEmail} />
            </div>
            <fieldset>
              <legend className={labelCls}>{t('family.permissions')}</legend>
              <div className="grid gap-1 sm:grid-cols-2">
                {FAMILY_PERMISSION_VALUES.map((value) => (
                  <label key={value} className="flex min-h-[44px] items-center gap-3">
                    <input type="checkbox" checked={form.values.permissions.includes(value)} onChange={() => togglePermission(value)} className="h-5 w-5 accent-brand" />
                    {t(`permission.${value}`)}
                  </label>
                ))}
              </div>
              {fe.permissions && <p role="alert" className="mt-1 text-sm font-medium text-danger-ink">{fe.permissions}</p>}
            </fieldset>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button type="submit" disabled={busy} className={btnPrimary}>{busy ? t('common.saving') : t('common.save')}</button>
              <button type="button" disabled={busy} onClick={() => setForm(null)} className={btnSecondary}>{t('common.cancel')}</button>
            </div>
          </form>
        )}

        {!items && !error && <p className="text-ink-soft">{t('common.loading')}</p>}
        {items && items.length === 0 && <p className={card}>{t('common.noData')}</p>}
        {items && items.length > 0 && (
          <section className={card}>
            <ul className="divide-y divide-line">
              {items.map((m) => (
                <li key={m.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-semibold">{m.name} · {m.relationship} {m.isDemo && <DemoBadge />}</p>
                    <p className="break-all text-sm text-ink-soft">{m.mobileOrEmail}</p>
                    <p className={`text-sm font-medium ${m.canSignIn ? 'text-ok-ink' : 'text-warn-ink'}`}>
                      {m.canSignIn ? t('family.canSignIn') : t('family.cannotSignIn')}
                    </p>
                    <p className="text-sm text-ink-soft">
                      {t('family.permissionsLine', {
                        list: m.permissions.length ? m.permissions.map((p) => t(`permission.${p}`, undefined, p)).join(', ') : t('family.none'),
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => openEdit(m)} className={btnSecondaryInline}>{t('common.edit')}</button>
                    <button type="button" onClick={() => onDelete(m)} className={btnSecondaryInline}>{t('common.remove')}</button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </AppShell>
  );
}

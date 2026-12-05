import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AppShell from '../components/AppShell.jsx';
import Field from '../components/Field.jsx';
import DemoBadge from '../components/DemoBadge.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useFormat } from '../hooks/useFormat.js';
import * as workApi from '../services/workApi.js';
import { WORK_TYPES } from '../../shared/farmConstants.js';
import { todayStr } from '../utils/format.js';
import { fieldErrors } from '../utils/errors.js';
import { btnPrimary, btnSecondary, btnSecondaryInline, card, errorBox } from '../ui.js';

const newForm = () => ({ mode: 'create', id: null, values: { date: todayStr(), workType: '', description: '', notes: '' } });

export default function WorkHistoryPage() {
  const [params] = useSearchParams();
  const { t, tError } = useI18n();
  const fmt = useFormat();
  const [filters, setFilters] = useState({ from: '', to: '', workType: '' });
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState(() => (params.get('add') === '1' ? newForm() : null));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await workApi.list(filters);
      setItems(res.data.items);
      setError('');
    } catch (err) {
      setError(tError(err, 'error.loadFailed'));
    }
  }, [filters, tError]);

  useEffect(() => {
    load();
  }, [load]);

  const openAdd = () => {
    setErrors({});
    setFormError('');
    setForm(newForm());
  };

  const openEdit = (item) => {
    setErrors({});
    setFormError('');
    setForm({ mode: 'edit', id: item.id, values: { date: item.date, workType: item.workType, description: item.description, notes: item.notes ?? '' } });
  };

  const onChangeForm = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, values: { ...f.values, [name]: value } }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const v = form.values;
    const next = {};
    if (!v.date) next.date = 'v.date';
    if (!v.workType) next.workType = 'v.workType';
    if (v.description.trim().length < 2) next.description = 'v.description';
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const body = { date: v.date, workType: v.workType, description: v.description.trim(), notes: v.notes.trim() };
      if (form.mode === 'create') await workApi.create(body);
      else await workApi.update(form.id, body);
      setForm(null);
      await load();
    } catch (err) {
      setFormError(tError(err));
      setErrors(err.fields || {});
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (item) => {
    if (!window.confirm(t('common.confirmDelete'))) return;
    try {
      await workApi.remove(item.id);
      await load();
    } catch (err) {
      setError(tError(err));
    }
  };

  const fe = fieldErrors(errors, t);
  const filtered = Boolean(filters.from || filters.to || filters.workType);
  const setFilter = (name) => (e) => setFilters((f) => ({ ...f, [name]: e.target.value }));
  const typeOptions = WORK_TYPES.map((value) => ({ value, label: t(`workType.${value}`, undefined, value) }));

  return (
    <AppShell title={t('nav.work')}>
      <div className="space-y-6">
        {error && <p role="alert" className={errorBox}>{error}</p>}

        <button type="button" onClick={openAdd} className={btnPrimary}>{t('work.add')}</button>

        {form && (
          <form onSubmit={onSubmit} noValidate className={`${card} space-y-4`}>
            <h2 className="text-lg font-semibold">{form.mode === 'create' ? t('work.add') : t('work.edit')}</h2>
            {formError && <p role="alert" className={errorBox}>{formError}</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('pl.date')} name="date" type="date" value={form.values.date} onChange={onChangeForm} error={fe.date} />
              <Field label={t('work.type')} name="workType" options={typeOptions} placeholder={t('work.selectType')} value={form.values.workType} onChange={onChangeForm} error={fe.workType} />
              <Field label={t('work.description')} name="description" maxLength={500} value={form.values.description} onChange={onChangeForm} error={fe.description} />
              <Field label={`${t('work.notes')} (${t('common.optional')})`} name="notes" maxLength={1000} value={form.values.notes} onChange={onChangeForm} error={fe.notes} />
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button type="submit" disabled={busy} className={btnPrimary}>{busy ? t('common.saving') : t('common.save')}</button>
              <button type="button" disabled={busy} onClick={() => setForm(null)} className={btnSecondary}>{t('common.cancel')}</button>
            </div>
          </form>
        )}

        <section className={`${card} space-y-3`} aria-labelledby="work-filters">
          <h2 id="work-filters" className="text-lg font-semibold">{t('work.filters')}</h2>
          <div className="grid gap-4 sm:grid-cols-4 sm:items-end">
            <Field label={t('pl.from')} name="from" type="date" value={filters.from} onChange={setFilter('from')} />
            <Field label={t('pl.to')} name="to" type="date" value={filters.to} onChange={setFilter('to')} />
            <Field label={t('work.type')} name="filterWorkType" options={typeOptions} placeholder={t('work.allTypes')} value={filters.workType} onChange={setFilter('workType')} />
            {filtered && (
              <button type="button" onClick={() => setFilters({ from: '', to: '', workType: '' })} className={btnSecondary}>{t('common.clearFilters')}</button>
            )}
          </div>
        </section>

        {!items && !error && <p className="text-ink-soft">{t('common.loading')}</p>}
        {items && items.length === 0 && <p className={card}>{filtered ? t('work.noMatch') : t('common.noData')}</p>}
        {items && items.length > 0 && (
          <section className={card}>
            <ul className="divide-y divide-line">
              {items.map((item) => (
                <li key={item.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {fmt.date(item.date)} · {t(`workType.${item.workType}`, undefined, item.workType)} {item.isDemo && <DemoBadge />}
                    </p>
                    <p className="break-words">{item.description}</p>
                    {item.notes && <p className="break-words text-sm text-ink-soft">{t('work.notesLine', { notes: item.notes })}</p>}
                    {item.addedBy && <p className="text-sm text-ink-soft">{t('work.addedBy', { name: item.addedBy })}</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => openEdit(item)} className={btnSecondaryInline}>{t('common.edit')}</button>
                    <button type="button" onClick={() => onDelete(item)} className={btnSecondaryInline}>{t('common.delete')}</button>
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

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AppShell from '../components/AppShell.jsx';
import Field from '../components/Field.jsx';
import DemoBadge from '../components/DemoBadge.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useFormat } from '../hooks/useFormat.js';
import * as expenseApi from '../services/expenseApi.js';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../../shared/farmConstants.js';
import { todayStr } from '../utils/format.js';
import { fieldErrors } from '../utils/errors.js';
import { btnPrimary, btnSecondary, btnSecondaryInline, card, errorBox } from '../ui.js';

const newForm = (type) => ({
  mode: 'create',
  id: null,
  values: { type, category: '', amount: '', date: todayStr(), description: '' },
});

export default function ProfitLossPage() {
  const [params] = useSearchParams();
  const { t, tError } = useI18n();
  const fmt = useFormat();
  const [filters, setFilters] = useState({ from: '', to: '' });
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState(() => {
    const add = params.get('add');
    if (add === 'income') return newForm('INCOME');
    if (add === 'expense') return newForm('EXPENSE');
    return null;
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await expenseApi.list(filters);
      setData(res.data);
      setError('');
    } catch (err) {
      setError(tError(err, 'error.loadFailed'));
    }
  }, [filters, tError]);

  useEffect(() => {
    load();
  }, [load]);

  const openAdd = (type) => {
    setErrors({});
    setFormError('');
    setForm(newForm(type));
  };

  const openEdit = (item) => {
    setErrors({});
    setFormError('');
    setForm({
      mode: 'edit',
      id: item.id,
      values: { type: item.type, category: item.category, amount: String(item.amount), date: item.date, description: item.description ?? '' },
    });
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
    if (!v.category) next.category = 'v.category';
    if (!(Number(v.amount) > 0)) next.amount = 'v.amount';
    if (!v.date) next.date = 'v.date';
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const body = { category: v.category, amount: Number(v.amount), date: v.date, description: v.description.trim() };
      if (form.mode === 'create') await expenseApi.create({ type: v.type, ...body });
      else await expenseApi.update(form.id, body);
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
      await expenseApi.remove(item.id);
      await load();
    } catch (err) {
      setError(tError(err));
    }
  };

  const fe = fieldErrors(errors, t);
  const filtered = Boolean(filters.from || filters.to);
  const isIncome = form?.values.type === 'INCOME';
  const categoryOptions = (isIncome ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((value) => ({
    value,
    label: t(`category.${value}`, undefined, value),
  }));

  return (
    <AppShell title={t('nav.profitLoss')}>
      <div className="space-y-6">
        {error && <p role="alert" className={errorBox}>{error}</p>}

        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={() => openAdd('INCOME')} className={btnPrimary}>{t('pl.addIncome')}</button>
          <button type="button" onClick={() => openAdd('EXPENSE')} className={btnSecondary}>{t('pl.addExpense')}</button>
        </div>

        {form && (
          <form onSubmit={onSubmit} noValidate className={`${card} space-y-4`}>
            <h2 className="text-lg font-semibold">
              {form.mode === 'create'
                ? isIncome ? t('pl.addIncome') : t('pl.addExpense')
                : isIncome ? t('pl.editIncome') : t('pl.editExpense')}
            </h2>
            {formError && <p role="alert" className={errorBox}>{formError}</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('pl.category')} name="category" options={categoryOptions} placeholder={t('pl.selectCategory')} value={form.values.category} onChange={onChangeForm} error={fe.category} />
              <Field label={t('pl.amount')} name="amount" type="number" inputMode="decimal" min="0" step="0.01" value={form.values.amount} onChange={onChangeForm} error={fe.amount} />
              <Field label={t('pl.date')} name="date" type="date" value={form.values.date} onChange={onChangeForm} error={fe.date} />
              <Field label={`${t('pl.description')} (${t('common.optional')})`} name="description" maxLength={300} value={form.values.description} onChange={onChangeForm} error={fe.description} />
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button type="submit" disabled={busy} className={btnPrimary}>{busy ? t('common.saving') : t('common.save')}</button>
              <button type="button" disabled={busy} onClick={() => setForm(null)} className={btnSecondary}>{t('common.cancel')}</button>
            </div>
          </form>
        )}

        <section className={`${card} space-y-3`} aria-labelledby="pl-filter">
          <h2 id="pl-filter" className="text-lg font-semibold">{t('pl.filterTitle')}</h2>
          <div className="grid gap-4 sm:grid-cols-3 sm:items-end">
            <Field label={t('pl.from')} name="from" type="date" value={filters.from} onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))} />
            <Field label={t('pl.to')} name="to" type="date" value={filters.to} onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))} />
            {filtered && (
              <button type="button" onClick={() => setFilters({ from: '', to: '' })} className={btnSecondary}>{t('pl.clearFilter')}</button>
            )}
          </div>
        </section>

        {!data && !error && <p className="text-ink-soft">{t('common.loading')}</p>}

        {data && data.summary.entryCount === 0 && (
          <p className={card}>{filtered ? t('pl.noPeriod') : t('dash.noFinance')}</p>
        )}

        {data && data.summary.entryCount > 0 && (
          <>
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label={t('pl.summary')}>
              <div className={card}>
                <p className="text-sm text-ink-soft">{t('pl.income')}</p>
                <p className="text-2xl font-bold text-ok-ink">{fmt.money(data.summary.income)}</p>
              </div>
              <div className={card}>
                <p className="text-sm text-ink-soft">{t('pl.expenses')}</p>
                <p className="text-2xl font-bold text-danger-ink">{fmt.money(data.summary.expenses)}</p>
              </div>
              <div className={card}>
                <p className="text-sm text-ink-soft">{data.summary.net >= 0 ? t('pl.netProfit') : t('pl.netLoss')}</p>
                <p className={`text-2xl font-bold ${data.summary.net >= 0 ? 'text-ok-ink' : 'text-danger-ink'}`}>
                  {fmt.money(Math.abs(data.summary.net))}
                </p>
              </div>
            </section>

            <section className={card} aria-labelledby="pl-entries">
              <h2 id="pl-entries" className="mb-3 text-lg font-semibold">{t('pl.entries')}</h2>
              <ul className="divide-y divide-line">
                {data.items.map((item) => (
                  <li key={item.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-semibold">
                        {item.type === 'INCOME' ? t('pl.typeIncome') : t('pl.typeExpense')} · {t(`category.${item.category}`, undefined, item.category)}{' '}
                        {item.isDemo && <DemoBadge />}
                      </p>
                      <p className="break-words text-sm text-ink-soft">{fmt.date(item.date)}{item.description ? ` · ${item.description}` : ''}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <p className={`text-lg font-bold ${item.type === 'INCOME' ? 'text-ok-ink' : 'text-danger-ink'}`}>
                        {item.type === 'INCOME' ? '+' : '−'}{fmt.money(item.amount)}
                      </p>
                      <button type="button" onClick={() => openEdit(item)} className={btnSecondaryInline}>{t('common.edit')}</button>
                      <button type="button" onClick={() => onDelete(item)} className={btnSecondaryInline}>{t('common.delete')}</button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}

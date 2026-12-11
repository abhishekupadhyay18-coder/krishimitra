import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import FamilyShell from '../components/FamilyShell.jsx';
import Field from '../components/Field.jsx';
import ChatPanel from '../components/ai/ChatPanel.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useFormat } from '../hooks/useFormat.js';
import * as familyAccessApi from '../services/familyAccessApi.js';
import { WORK_TYPES } from '../../shared/farmConstants.js';
import { todayStr } from '../utils/format.js';
import { fieldErrors } from '../utils/errors.js';
import { btnPrimary, card, errorBox, okBox } from '../ui.js';

const can = (farm, permission) => farm.permissions.includes(permission);

function Section({ title, children }) {
  return (
    <section className={card}>
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** Loads one piece of farm data. A refused request (no permission) shows a plain message instead. */
function useFarmData(load, deps) {
  const { tError } = useI18n();
  const [state, setState] = useState({ status: 'loading', data: null, error: '' });
  useEffect(() => {
    let active = true;
    setState({ status: 'loading', data: null, error: '' });
    load()
      .then((res) => active && setState({ status: 'ready', data: res.data, error: '' }))
      .catch((err) => active && setState({ status: 'error', data: null, error: tError(err, 'error.loadFailed') }));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

function Status({ state, children }) {
  const { t } = useI18n();
  if (state.status === 'loading') return <p className="text-ink-soft">{t('common.loading')}</p>;
  if (state.status === 'error') return <p role="alert" className={errorBox}>{state.error}</p>;
  return children(state.data);
}

function Item({ label, value, empty }) {
  return (
    <div>
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className="font-medium">{value || empty}</dd>
    </div>
  );
}

function Overview({ farm }) {
  const { t } = useI18n();
  const state = useFarmData(() => familyAccessApi.overview(farm.farmerId), [farm.farmerId]);
  const empty = t('common.noData');
  return (
    <Section title={t('fam.overview')}>
      <Status state={state}>
        {(d) => (
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Item label={t('field.name')} value={d.farmerName} empty={empty} />
            <Item label={t('field.state')} value={d.state} empty={empty} />
            <Item label={t('field.district')} value={d.district} empty={empty} />
            <Item label={t('dash.landSize')} value={d.landSize == null ? '' : t('dash.acres', { value: d.landSize })} empty={empty} />
            <Item label={t('field.village')} value={d.profile?.village} empty={empty} />
            <Item label={t('field.currentCrop')} value={d.profile?.currentCrop} empty={empty} />
            <Item label={t('field.soilType')} value={d.profile?.soilType} empty={empty} />
            <Item label={t('field.irrigation')} value={d.profile?.irrigationSource} empty={empty} />
            <Item label={t('field.cropStage')} value={d.profile?.cropStage} empty={empty} />
          </dl>
        )}
      </Status>
    </Section>
  );
}

function Expenses({ farm }) {
  const { t } = useI18n();
  const fmt = useFormat();
  const state = useFarmData(() => familyAccessApi.expenses(farm.farmerId, {}), [farm.farmerId]);
  return (
    <Section title={t('fam.expenses')}>
      <Status state={state}>
        {(d) =>
          d.summary.entryCount === 0 ? (
            <p>{t('dash.noFinance')}</p>
          ) : (
            <div className="space-y-4">
              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div><dt className="text-sm text-ink-soft">{t('pl.income')}</dt><dd className="text-xl font-bold text-ok-ink">{fmt.money(d.summary.income)}</dd></div>
                <div><dt className="text-sm text-ink-soft">{t('pl.expenses')}</dt><dd className="text-xl font-bold text-danger-ink">{fmt.money(d.summary.expenses)}</dd></div>
                <div><dt className="text-sm text-ink-soft">{d.summary.net >= 0 ? t('pl.netProfit') : t('pl.netLoss')}</dt><dd className="text-xl font-bold">{fmt.money(Math.abs(d.summary.net))}</dd></div>
              </dl>
              <ul className="divide-y divide-line">
                {d.items.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="min-w-0 break-words">
                      {fmt.date(item.date)} · {item.type === 'INCOME' ? t('pl.typeIncome') : t('pl.typeExpense')} · {t(`category.${item.category}`, undefined, item.category)}
                    </span>
                    <span className="font-semibold">{item.type === 'INCOME' ? '+' : '−'}{fmt.money(item.amount)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )
        }
      </Status>
    </Section>
  );
}

function Work({ farm }) {
  const { t, tError } = useI18n();
  const fmt = useFormat();
  const canList = can(farm, 'VIEW_FARM');
  const canAdd = can(farm, 'ADD_WORK');
  const [version, setVersion] = useState(0);
  const list = useFarmData(
    () => (canList ? familyAccessApi.workList(farm.farmerId, {}) : Promise.resolve({ data: { items: [] } })),
    [farm.farmerId, version, canList],
  );
  const [values, setValues] = useState({ date: todayStr(), workType: '', description: '', notes: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [added, setAdded] = useState(false);
  const [busy, setBusy] = useState(false);
  const fe = fieldErrors(errors, t);
  const typeOptions = WORK_TYPES.map((value) => ({ value, label: t(`workType.${value}`, undefined, value) }));
  const setField = (name) => (e) => setValues((v) => ({ ...v, [name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const next = {};
    if (!values.date) next.date = 'v.date';
    if (!values.workType) next.workType = 'v.workType';
    if (values.description.trim().length < 2) next.description = 'v.description';
    setErrors(next);
    setFormError('');
    setAdded(false);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await familyAccessApi.addWork(farm.farmerId, { date: values.date, workType: values.workType, description: values.description.trim(), notes: values.notes.trim() });
      setValues({ date: todayStr(), workType: '', description: '', notes: '' });
      setAdded(true);
      setVersion((v) => v + 1);
    } catch (err) {
      setFormError(tError(err));
      setErrors(err.fields || {});
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section title={t('fam.work')}>
      <div className="space-y-4">
        {canAdd && (
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <h3 className="font-semibold">{t('fam.addWork')}</h3>
            {formError && <p role="alert" className={errorBox}>{formError}</p>}
            {added && <p role="status" className={okBox}>{t('fam.workAdded')}</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('pl.date')} name="date" type="date" value={values.date} onChange={setField('date')} error={fe.date} />
              <Field label={t('work.type')} name="workType" options={typeOptions} placeholder={t('work.selectType')} value={values.workType} onChange={setField('workType')} error={fe.workType} />
              <Field label={t('work.description')} name="description" maxLength={500} value={values.description} onChange={setField('description')} error={fe.description} />
              <Field label={`${t('work.notes')} (${t('common.optional')})`} name="notes" maxLength={1000} value={values.notes} onChange={setField('notes')} error={fe.notes} />
            </div>
            <button type="submit" disabled={busy} className={btnPrimary}>{busy ? t('common.saving') : t('common.save')}</button>
          </form>
        )}
        {!canList ? (
          canAdd && <p className="text-sm text-ink-soft">{t('fam.noWorkList')}</p>
        ) : (
          <Status state={list}>
            {(d) =>
              d.items.length === 0 ? (
                <p>{t('common.noData')}</p>
              ) : (
                <ul className="divide-y divide-line">
                  {d.items.map((item) => (
                    <li key={item.id} className="py-2">
                      <p className="font-semibold">{fmt.date(item.date)} · {t(`workType.${item.workType}`, undefined, item.workType)}</p>
                      <p className="break-words">{item.description}</p>
                      {item.addedBy && <p className="text-sm text-ink-soft">{t('work.addedBy', { name: item.addedBy })}</p>}
                    </li>
                  ))}
                </ul>
              )
            }
          </Status>
        )}
      </div>
    </Section>
  );
}

export default function FamilyHomePage() {
  const { t, tError } = useI18n();
  const navigate = useNavigate();
  const [me, setMe] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState('');

  useEffect(() => {
    let active = true;
    familyAccessApi
      .me()
      .then((res) => {
        if (!active) return;
        setMe(res.data);
        setSelected(res.data.farms[0]?.farmerId ?? '');
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 401) navigate('/family', { replace: true });
        else setError(tError(err, 'error.loadFailed'));
      });
    return () => {
      active = false;
    };
  }, [navigate, tError]);

  const logout = useCallback(async () => {
    try {
      await familyAccessApi.logout();
    } finally {
      navigate('/family', { replace: true });
    }
  }, [navigate]);

  const title = t('fam.homeTitle');
  if (error) return <FamilyShell title={title} onLogout={logout}><p role="alert" className={errorBox}>{error}</p></FamilyShell>;
  if (!me) return <FamilyShell title={title}><p className="text-ink-soft">{t('common.loading')}</p></FamilyShell>;

  const farm = me.farms.find((f) => f.farmerId === selected);
  const farmOptions = me.farms.map((f) => ({ value: f.farmerId, label: t('fam.farmOption', { farmer: f.farmerName, relationship: f.relationship }) }));

  return (
    <FamilyShell title={title} mobile={me.mobile} onLogout={logout}>
      {!farm ? (
        <p className={card}>{t('fam.noFarms')}</p>
      ) : (
        <div className="space-y-6">
          {me.farms.length > 1 && (
            <Field label={t('fam.chooseFarm')} name="farm" options={farmOptions} allowEmpty={false} value={selected} onChange={(e) => setSelected(e.target.value)} />
          )}
          <Section title={t('fam.yourAccess')}>
            {farm.permissions.length === 0 ? (
              <p>{t('fam.noAccess')}</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {farm.permissions.map((p) => (
                  <li key={p} className="rounded-full bg-brand-soft px-3 py-1 text-sm font-medium text-brand-soft-ink">{t(`permission.${p}`, undefined, p)}</li>
                ))}
              </ul>
            )}
          </Section>
          {can(farm, 'VIEW_FARM') && <Overview key={`o-${farm.farmerId}`} farm={farm} />}
          {can(farm, 'VIEW_EXPENSES') && <Expenses key={`e-${farm.farmerId}`} farm={farm} />}
          {(can(farm, 'VIEW_FARM') || can(farm, 'ADD_WORK')) && <Work key={`w-${farm.farmerId}`} farm={farm} />}
          {can(farm, 'VIEW_AI') && (
            <Section title={t('fam.ai')}>
              <ChatPanel
                key={`a-${farm.farmerId}`}
                scopeId={`family-${me.mobile}-${farm.farmerId}`}
                sendChat={(messages, language) => familyAccessApi.chat(farm.farmerId, messages, language)}
              />
            </Section>
          )}
        </div>
      )}
    </FamilyShell>
  );
}

import { useI18n } from '../context/I18nContext.jsx';

const STYLE = {
  DRAFT: { icon: '📝', cls: 'border-line-strong bg-surface text-ink', extra: false },
  PENDING: { icon: '🟠', cls: 'border-warn-line bg-warn-soft text-warn-ink', extra: true },
  REJECTED: { icon: '🔴', cls: 'border-danger-line bg-danger-soft text-danger-ink', extra: false },
  APPROVED: { icon: '✅', cls: 'border-ok-line bg-ok-soft text-ok-ink', extra: false },
};

/** Shows the farmer's approval state. `state` is DRAFT, PENDING, REJECTED or APPROVED. */
export default function StatusBanner({ state, reason }) {
  const { t } = useI18n();
  const s = STYLE[state];
  if (!s) return null;
  const key = state.toLowerCase();
  return (
    <section role="status" className={`rounded-xl border-2 p-4 sm:p-5 ${s.cls}`}>
      <h2 className="text-lg font-bold">
        <span aria-hidden="true">{s.icon}</span> {t(`status.${key}.title`)}
      </h2>
      <p className="mt-1">{t(`status.${key}.body`)}</p>
      {s.extra && <p className="mt-1 font-semibold">{t('status.pending.extra')}</p>}
      {state === 'REJECTED' && reason && <p className="mt-2">{t('status.rejected.reason', { reason })}</p>}
    </section>
  );
}

import { useI18n } from '../context/I18nContext.jsx';

export default function DemoBadge() {
  const { t } = useI18n();
  return <span className="rounded bg-warn-soft px-2 py-0.5 text-xs font-semibold text-warn-ink">{t('common.demoData')}</span>;
}

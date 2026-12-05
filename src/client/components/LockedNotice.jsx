import { Lock } from 'lucide-react';
import { useI18n } from '../context/I18nContext.jsx';

export default function LockedNotice({ compact = false }) {
  const { t } = useI18n();
  return (
    <div className={`flex items-start gap-3 rounded-xl border border-line-strong bg-surface-alt text-ink ${compact ? 'p-3' : 'p-4 sm:p-5'}`}>
      <Lock size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div>
        <p className="font-semibold">{t('locked.title')}</p>
        {!compact && <p className="text-sm text-ink-soft">{t('locked.body')}</p>}
      </div>
    </div>
  );
}

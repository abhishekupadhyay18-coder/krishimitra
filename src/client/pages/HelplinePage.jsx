import { ExternalLink, Phone } from 'lucide-react';
import AppShell from '../components/AppShell.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { HELPLINES } from '../../shared/helplines.js';
import { card, linkBtn } from '../ui.js';

export default function HelplinePage() {
  const { t } = useI18n();
  return (
    <AppShell title={t('nav.helpline')}>
      <div className="space-y-4">
        {HELPLINES.map((h) => (
          <section key={h.id} className={card}>
            <h2 className="text-lg font-semibold">{h.name}</h2>
            <p className="mt-1">{t(`helpline.${h.id}.desc`, undefined, h.description)}</p>
            <p className="mt-1 text-sm text-ink-soft">{t('helpline.source', { source: t(`helpline.${h.id}.source`, undefined, h.source) })}</p>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              {h.phones.map((p) => (
                <a key={p} href={`tel:${p.replace(/[^\d+]/g, '')}`} className={linkBtn}>
                  <Phone size={18} aria-hidden="true" />
                  {t('helpline.call', { number: p })}
                </a>
              ))}
              {h.website && (
                <a href={h.website} target="_blank" rel="noopener noreferrer" className={linkBtn}>
                  <ExternalLink size={18} aria-hidden="true" />
                  {t('helpline.visit')}
                </a>
              )}
            </div>
          </section>
        ))}
        <p className="text-sm text-ink-soft">{t('helpline.stateNote')}</p>
      </div>
    </AppShell>
  );
}

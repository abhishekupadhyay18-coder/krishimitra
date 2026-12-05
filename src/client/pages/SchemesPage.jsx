import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import AppShell from '../components/AppShell.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import * as schemesApi from '../services/schemesApi.js';
import { card, errorBox, linkBtn } from '../ui.js';

const hostOf = (url) => {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
};

export default function SchemesPage() {
  const { t, tError } = useI18n();
  const [categories, setCategories] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    schemesApi
      .list()
      .then((res) => {
        if (active) setCategories(res.data.categories);
      })
      .catch((err) => {
        if (active) setError(tError(err, 'error.loadFailed'));
      });
    return () => {
      active = false;
    };
  }, [tError]);

  return (
    <AppShell title={t('nav.schemes')}>
      <div className="space-y-6">
        <p className="text-sm text-ink-soft">{t('schemes.note')}</p>
        {error && <p role="alert" className={errorBox}>{error}</p>}
        {!categories && !error && <p className="text-ink-soft">{t('common.loading')}</p>}
        {categories?.map((cat) => (
          <section key={cat.id} aria-labelledby={`cat-${cat.id}`} className="space-y-3">
            <h2 id={`cat-${cat.id}`} className="text-lg font-semibold">{t(`schemeCategory.${cat.id}`, undefined, cat.title)}</h2>
            {cat.schemes.map((s) => (
              <div key={s.id} className={card}>
                <h3 className="font-semibold">{s.name}</h3>
                <p className="mt-1">{t(`scheme.${s.id}.desc`, undefined, s.description)}</p>
                <p className="mt-1 text-sm text-ink-soft">{t('schemes.officialSource', { host: hostOf(s.url) })}</p>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className={`${linkBtn} mt-3`}>
                  <ExternalLink size={18} aria-hidden="true" />
                  {t('schemes.visit')}
                </a>
              </div>
            ))}
          </section>
        ))}
      </div>
    </AppShell>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppShell from '../components/AppShell.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useFormat } from '../hooks/useFormat.js';
import * as adminApi from '../services/adminApi.js';
import { card, errorBox, linkBtnPrimary } from '../ui.js';

function Stat({ label, value }) {
  return (
    <div className={card}>
      <p className="text-sm text-ink-soft">{label}</p>
      <p className="text-3xl font-bold">{value}</p>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { t, tError } = useI18n();
  const fmt = useFormat();
  const [stats, setStats] = useState(null);
  const [farmers, setFarmers] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([adminApi.getStats(), adminApi.getPending()])
      .then(([s, p]) => {
        if (!active) return;
        setStats(s.data);
        setFarmers(p.data.farmers);
      })
      .catch((err) => {
        if (active) setError(tError(err, 'error.loadFailed'));
      });
    return () => {
      active = false;
    };
  }, [tError]);

  const title = stats ? t('admin.title', { state: stats.state }) : t('admin.titleFallback');

  return (
    <AppShell title={title} subtitle={t('admin.subtitle')}>
      {error && <p role="alert" className={errorBox}>{error}</p>}
      {!error && !stats && <p className="text-ink-soft">{t('common.loading')}</p>}
      {stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label={t('admin.totalFarmers')} value={stats.total} />
            <Stat label={t('admin.pendingApps')} value={stats.pending} />
            <Stat label={t('admin.approvedFarmers')} value={stats.approved} />
            <Stat label={t('admin.rejectedApps')} value={stats.rejected} />
          </div>

          <section className="space-y-3" aria-labelledby="pending-title">
            <h2 id="pending-title" className="text-lg font-semibold">{t('admin.pendingList')}</h2>
            {farmers.length === 0 ? (
              <p className={card}>{t('admin.noPending')}</p>
            ) : (
              farmers.map((f) => (
                <article key={f.id} className={card}>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <h3 className="text-lg font-semibold">{f.name}</h3>
                      <p className="break-all text-sm text-ink-soft">{f.email} · {f.mobile}</p>
                      <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div>
                          <dt className="text-sm text-ink-soft">{t('field.state')}</dt>
                          <dd className="font-medium">{f.state}</dd>
                        </div>
                        <div>
                          <dt className="text-sm text-ink-soft">{t('field.district')}</dt>
                          <dd className="font-medium">{f.district}</dd>
                        </div>
                        <div>
                          <dt className="text-sm text-ink-soft">{t('admin.landAcres')}</dt>
                          <dd className="font-medium">{f.landSize}</dd>
                        </div>
                        <div>
                          <dt className="text-sm text-ink-soft">{t('admin.submitted')}</dt>
                          <dd className="font-medium">{f.submittedAt ? fmt.date(f.submittedAt) : '—'}</dd>
                        </div>
                      </dl>
                      <p className="mt-2 text-sm font-semibold">{t('admin.status')}: {t(`approval.${f.status}`)}</p>
                    </div>
                    <Link to={`/admin/farmers/${f.id}`} className={linkBtnPrimary}>{t('admin.review')}</Link>
                  </div>
                </article>
              ))
            )}
          </section>
        </div>
      )}
    </AppShell>
  );
}

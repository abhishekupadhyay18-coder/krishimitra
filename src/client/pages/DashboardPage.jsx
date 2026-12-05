import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppShell from '../components/AppShell.jsx';
import StatusBanner from '../components/StatusBanner.jsx';
import LockedNotice from '../components/LockedNotice.jsx';
import WeatherCard from '../components/WeatherCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';
import { useFormat } from '../hooks/useFormat.js';
import * as approvalApi from '../services/approvalApi.js';
import * as profileApi from '../services/profileApi.js';
import * as expenseApi from '../services/expenseApi.js';
import * as workApi from '../services/workApi.js';
import { card, errorBox, linkBtn, linkBtnPrimary, linkText } from '../ui.js';

function Item({ label, value, empty }) {
  return (
    <div>
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className="font-medium">{value || empty}</dd>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className={card}>
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function greetingKey() {
  const h = new Date().getHours();
  if (h < 12) return 'dash.greeting.morning';
  if (h < 17) return 'dash.greeting.afternoon';
  return 'dash.greeting.evening';
}

export default function DashboardPage() {
  const { user, refresh } = useAuth();
  const { t, tError } = useI18n();
  const fmt = useFormat();
  const { addNotification } = useNotifications();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [s, p] = await Promise.all([approvalApi.getStatus(), profileApi.getProfile()]);
        let finance = null;
        let recentWork = null;
        if (s.data.approvalStatus === 'APPROVED') {
          const [f, w] = await Promise.all([expenseApi.list({}), workApi.list({ limit: 5 })]);
          finance = f.data.summary;
          recentWork = w.data.items;
        }
        if (active) setData({ status: s.data, user: p.data.user, profile: p.data.profile, finance, recentWork });
      } catch (err) {
        if (active) setError(tError(err, 'error.loadFailed'));
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [tError]);

  // Keep the session user in sync when the admin approved/rejected while this farmer was logged in.
  useEffect(() => {
    if (data && user && data.status.approvalStatus !== user.approvalStatus) refresh();
  }, [data, user, refresh]);

  useEffect(() => {
    if (!data) return;
    const s = data.status;
    if (s.applicationState === 'APPROVED') {
      addNotification({ dedupeKey: 'approval-approved', titleKey: 'notif.approved.title', bodyKey: 'notif.approved.body' });
    } else if (s.applicationState === 'REJECTED') {
      addNotification({
        dedupeKey: `approval-rejected-${s.reviewedAt}`,
        titleKey: 'notif.rejected.title',
        bodyKey: s.rejectionReason ? 'notif.rejected.body' : 'notif.rejected.bodyNoReason',
        params: { reason: s.rejectionReason ?? '' },
      });
    } else if (s.applicationState === 'PENDING') {
      addNotification({ dedupeKey: `approval-pending-${s.submittedAt}`, titleKey: 'notif.pending.title', bodyKey: 'notif.pending.body' });
    }
  }, [data, addNotification]);

  const firstName = (user?.name || '').split(' ')[0];
  const title = t(greetingKey(), { name: firstName });

  if (error) {
    return (
      <AppShell title={t('nav.dashboard')}>
        <p role="alert" className={errorBox}>{error}</p>
      </AppShell>
    );
  }
  if (!data) {
    return (
      <AppShell title={t('nav.dashboard')}>
        <p className="text-ink-soft">{t('common.loading')}</p>
      </AppShell>
    );
  }

  const approved = data.status.approvalStatus === 'APPROVED';
  const net = data.finance?.net ?? 0;
  const empty = t('common.noData');

  return (
    <AppShell title={`${title} 👋`}>
      <div className="space-y-6">
        <StatusBanner state={data.status.applicationState} reason={data.status.rejectionReason} />
        {data.status.applicationState !== 'APPROVED' && (
          <p>
            <Link to="/app/profile" className={linkText}>
              {data.status.applicationState === 'PENDING' ? t('dash.viewProfile') : t('dash.goProfile')}
            </Link>
          </p>
        )}

        <Section title={t('dash.farmOverview')}>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Item label={t('dash.landSize')} value={data.user.landSize == null ? '' : t('dash.acres', { value: data.user.landSize })} empty={empty} />
            <Item label={t('field.state')} value={data.user.state} empty={empty} />
            <Item label={t('field.district')} value={data.user.district} empty={empty} />
            <Item label={t('field.currentCrop')} value={data.profile?.currentCrop} empty={empty} />
          </dl>
        </Section>

        {approved ? (
          <WeatherCard />
        ) : (
          <Section title={t('weather.title')}>
            <LockedNotice compact />
          </Section>
        )}

        <Section title={t('dash.pnl')}>
          {!approved ? (
            <LockedNotice compact />
          ) : data.finance.entryCount === 0 ? (
            <p>{t('dash.noFinance')}</p>
          ) : (
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Item label={t('pl.income')} value={fmt.money(data.finance.income)} />
              <Item label={t('pl.expenses')} value={fmt.money(data.finance.expenses)} />
              <Item label={net >= 0 ? t('pl.netProfit') : t('pl.netLoss')} value={fmt.money(Math.abs(net))} />
            </dl>
          )}
        </Section>

        <Section title={t('dash.recentWork')}>
          {!approved ? (
            <LockedNotice compact />
          ) : data.recentWork.length === 0 ? (
            <p>{empty}</p>
          ) : (
            <ul className="space-y-2">
              {data.recentWork.map((w) => (
                <li key={w.id}>
                  <span className="font-semibold">{fmt.date(w.date)}</span> — {t(`workType.${w.workType}`, undefined, w.workType)}: {w.description}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title={t('dash.aiTitle')}>
          {!approved ? (
            <LockedNotice compact />
          ) : (
            <>
              <p className="mb-3">{t('dash.aiPrompt')}</p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link to="/app/ai" className={linkBtnPrimary}>{t('dash.askAi')}</Link>
                <Link to="/app/ai?tab=scan" className={linkBtn}>{t('dash.scanCrop')}</Link>
              </div>
            </>
          )}
        </Section>

        <Section title={t('dash.quickActions')}>
          {!approved ? (
            <LockedNotice compact />
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link to="/app/work?add=1" className={linkBtn}>{t('dash.addWork')}</Link>
              <Link to="/app/profit-loss?add=expense" className={linkBtn}>{t('dash.addExpense')}</Link>
              <Link to="/app/weather" className={linkBtn}>{t('weather.view')}</Link>
            </div>
          )}
        </Section>
      </div>
    </AppShell>
  );
}

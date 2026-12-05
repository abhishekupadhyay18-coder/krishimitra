import { useEffect, useState } from 'react';
import AppShell from './AppShell.jsx';
import LockedNotice from './LockedNotice.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';

/** UI convenience only. The backend returns 403 NOT_APPROVED for unapproved farmers regardless. */
export default function ApprovedOnly({ title, children }) {
  const { user, refresh } = useAuth();
  const { t } = useI18n();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let active = true;
    refresh().finally(() => {
      if (active) setChecked(true);
    });
    return () => {
      active = false;
    };
  }, [refresh]);

  if (user?.approvalStatus === 'APPROVED') return children;
  return (
    <AppShell title={title}>
      {checked ? <LockedNotice /> : <p className="text-ink-soft">{t('common.loading')}</p>}
    </AppShell>
  );
}

import { useCallback, useId, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { useI18n } from '../context/I18nContext.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';
import { useFormat } from '../hooks/useFormat.js';
import { useDismiss } from '../hooks/useDismiss.js';
import { focusRing, iconBtn, panel } from '../ui.js';

export default function NotificationBell() {
  const { t } = useI18n();
  const fmt = useFormat();
  const { items, unreadCount, markAllRead, clearAll } = useNotifications();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const buttonRef = useRef(null);
  const panelId = useId();

  const close = useCallback((reason) => {
    setOpen(false);
    if (reason === 'escape') buttonRef.current?.focus();
  }, []);
  useDismiss(open, close, wrapRef);

  const textLink = `font-semibold text-link underline underline-offset-2 rounded-sm ${focusRing}`;

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={unreadCount ? t('notif.unread', { count: unreadCount }) : t('notif.title')}
        className={`${iconBtn} relative`}
      >
        <Bell size={20} aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-danger px-1 text-xs font-bold text-danger-on"
          >
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          id={panelId}
          role="region"
          aria-label={t('notif.title')}
          className={`fixed inset-x-3 top-[4.25rem] z-40 max-h-[70vh] overflow-y-auto p-3 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 ${panel}`}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="font-semibold">{t('notif.title')}</h2>
            {items.length > 0 && (
              <div className="flex gap-3 text-sm">
                <button type="button" onClick={markAllRead} className={textLink}>{t('notif.markAllRead')}</button>
                <button type="button" onClick={clearAll} className={textLink}>{t('notif.clear')}</button>
              </div>
            )}
          </div>
          {items.length === 0 ? (
            <p className="py-4 text-center text-sm text-ink-soft">{t('notif.empty')}</p>
          ) : (
            <ul className="space-y-2">
              {items.map((n) => (
                <li
                  key={n.id}
                  className={`rounded-lg border p-2 text-sm ${n.read ? 'border-line' : 'border-ok-line bg-ok-soft text-ok-ink'}`}
                >
                  <p className="text-xs font-semibold uppercase tracking-wide opacity-80">{t(`notif.cat.${n.category}`)}</p>
                  <p className="font-semibold">{n.titleKey ? t(n.titleKey, n.params) : n.title}</p>
                  {(n.bodyKey || n.body) && <p>{n.bodyKey ? t(n.bodyKey, n.params) : n.body}</p>}
                  <p className="mt-1 text-xs opacity-80">{fmt.dateTime(n.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

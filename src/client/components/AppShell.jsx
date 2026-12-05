import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Bot, ClipboardList, CloudSun, Landmark, LayoutDashboard, Lock, Menu, PhoneCall, User, Users, Wallet, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import NotificationBell from './NotificationBell.jsx';
import LanguageSelector from './LanguageSelector.jsx';
import ThemeSelector from './ThemeSelector.jsx';
import UserMenu from './UserMenu.jsx';
import { focusRing, iconBtn } from '../ui.js';

// The farmer sidebar contains ONLY these nine items.
const NAV = [
  { to: '/app', labelKey: 'nav.dashboard', icon: LayoutDashboard, end: true, needsApproval: false },
  { to: '/app/ai', labelKey: 'nav.ai', icon: Bot, needsApproval: true },
  { to: '/app/weather', labelKey: 'nav.weather', icon: CloudSun, needsApproval: true },
  { to: '/app/schemes', labelKey: 'nav.schemes', icon: Landmark, needsApproval: true },
  { to: '/app/profit-loss', labelKey: 'nav.profitLoss', icon: Wallet, needsApproval: true },
  { to: '/app/work', labelKey: 'nav.work', icon: ClipboardList, needsApproval: true },
  { to: '/app/family', labelKey: 'nav.family', icon: Users, needsApproval: true },
  { to: '/app/profile', labelKey: 'nav.profile', icon: User, needsApproval: false },
  { to: '/app/helpline', labelKey: 'nav.helpline', icon: PhoneCall, needsApproval: true },
];

function NavList({ approved, onNavigate }) {
  const { t } = useI18n();
  return (
    <ul className="space-y-1">
      {NAV.map(({ to, labelKey, icon: Icon, end, needsApproval }) => {
        const locked = needsApproval && !approved;
        return (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 font-medium ${focusRing} ${
                  isActive ? 'bg-brand-soft text-brand-soft-ink' : 'text-ink hover:bg-surface-alt'
                }`
              }
            >
              <Icon size={20} aria-hidden="true" />
              <span className="flex-1">{t(labelKey)}</span>
              {locked && (
                <>
                  <Lock size={16} aria-hidden="true" />
                  <span className="sr-only">{t('locked.title')}</span>
                </>
              )}
            </NavLink>
          </li>
        );
      })}
    </ul>
  );
}

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Slide-in navigation for phones: closes on Escape, backdrop tap or link tap, and keeps Tab inside. */
function MobileDrawer({ open, onClose, label, closeLabel, children }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.querySelector(FOCUSABLE)?.focus();

    const onKey = (e) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const items = panelRef.current.querySelectorAll(FOCUSABLE);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        id="mobile-nav"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col overflow-y-auto bg-surface p-3 text-ink shadow-xl"
      >
        <div className="mb-3 flex items-center justify-between">
          <p className="text-lg font-bold text-link">KrishiMitra</p>
          <button type="button" onClick={onClose} aria-label={closeLabel} className={iconBtn}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <nav aria-label={label}>{children}</nav>
      </div>
    </div>
  );
}

/**
 * Page frame: header (notifications, language, theme, account menu), sidebar (md and up),
 * slide-in menu (phones) and the main content area.
 */
export default function AppShell({ title, subtitle, children }) {
  const { user } = useAuth();
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const isFarmer = user?.role === 'FARMER';
  const approved = user?.approvalStatus === 'APPROVED';

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    menuButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    document.title = title ? `${title} · KrishiMitra` : 'KrishiMitra';
  }, [title]);

  const headerSubtitle = subtitle ?? (isFarmer ? t('common.farmerAccount') : null);

  return (
    <div className="min-h-dvh bg-page text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:font-semibold focus:text-brand-on"
      >
        {t('common.skipToContent')}
      </a>

      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="flex h-16 items-center justify-between gap-2 px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            {isFarmer && (
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label={t('common.menuOpen')}
                aria-expanded={menuOpen}
                aria-controls="mobile-nav"
                className={`${iconBtn} md:hidden`}
              >
                <Menu size={20} aria-hidden="true" />
              </button>
            )}
            <div className="min-w-0">
              <p className="truncate text-lg font-bold text-link">KrishiMitra</p>
              {headerSubtitle && <p className="hidden truncate text-sm text-ink-soft sm:block">{headerSubtitle}</p>}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {isFarmer && <NotificationBell />}
            <div className="hidden items-center gap-1 sm:gap-2 min-[480px]:flex">
              <LanguageSelector />
              <ThemeSelector />
            </div>
            <UserMenu />
          </div>
        </div>
      </header>

      {isFarmer && (
        <MobileDrawer open={menuOpen} onClose={closeMenu} label={t('common.mainNav')} closeLabel={t('common.menuClose')}>
          <NavList approved={approved} onNavigate={closeMenu} />
        </MobileDrawer>
      )}

      <div className="mx-auto flex max-w-6xl">
        {isFarmer && (
          <aside className="hidden w-60 shrink-0 border-r border-line bg-surface p-3 md:block">
            <nav aria-label={t('common.mainNav')}>
              <NavList approved={approved} />
            </nav>
          </aside>
        )}
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 px-3 py-6 focus:outline-none sm:px-4">
          {title && <h1 className="mb-4 text-2xl font-bold">{title}</h1>}
          {children}
        </main>
      </div>
    </div>
  );
}

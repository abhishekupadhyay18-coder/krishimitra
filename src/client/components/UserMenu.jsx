import { useCallback, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { THEMES, useTheme } from '../context/ThemeContext.jsx';
import { useDismiss } from '../hooks/useDismiss.js';
import OptionList from './OptionList.jsx';
import { focusRing, panel } from '../ui.js';

const itemCls = `flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 text-left font-medium text-ink hover:bg-surface-alt ${focusRing}`;

/** Avatar + account menu. On very narrow screens it also holds the language and theme choices. */
export default function UserMenu() {
  const { user, logout } = useAuth();
  const { t, language, setLanguage, languages } = useI18n();
  const { preference, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const buttonRef = useRef(null);
  const panelId = useId();

  const close = useCallback((reason) => {
    setOpen(false);
    if (reason === 'escape') buttonRef.current?.focus();
  }, []);
  useDismiss(open, close, wrapRef);

  const initial = (user?.name || '?').trim().charAt(0).toUpperCase();
  const isFarmer = user?.role === 'FARMER';
  const languageOptions = languages.map((l) => ({ value: l.code, label: l.nativeLabel }));
  const themeOptions = THEMES.map((value) => ({ value, label: t(`theme.${value}`) }));

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={`${t('user.menu')}: ${user?.name ?? ''}`}
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-lg font-bold text-brand-on hover:bg-brand-hover ${focusRing}`}
      >
        <span aria-hidden="true">{initial}</span>
      </button>

      {open && (
        <div id={panelId} className={`absolute right-0 top-full z-40 mt-2 w-64 max-w-[calc(100vw-1rem)] ${panel}`}>
          <div className="px-3 py-2">
            <p className="truncate font-semibold">{user?.name}</p>
            <p className="truncate text-sm text-ink-soft">{user?.email}</p>
          </div>

          {isFarmer && (
            <Link to="/app/profile" onClick={() => close('select')} className={itemCls}>
              <User size={18} aria-hidden="true" />
              {t('nav.profile')}
            </Link>
          )}

          <div className="mt-1 space-y-2 border-t border-line pt-2 min-[480px]:hidden">
            <p className="px-3 text-xs font-semibold uppercase tracking-wide text-ink-soft">{t('common.language')}</p>
            <OptionList label={t('common.language')} value={language} options={languageOptions} onChange={setLanguage} />
            <p className="px-3 text-xs font-semibold uppercase tracking-wide text-ink-soft">{t('common.theme')}</p>
            <OptionList label={t('common.theme')} value={preference} options={themeOptions} onChange={setTheme} />
          </div>

          <div className="mt-1 border-t border-line pt-1">
            <button type="button" onClick={() => logout()} className={itemCls}>
              <LogOut size={18} aria-hidden="true" />
              {t('user.logout')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
